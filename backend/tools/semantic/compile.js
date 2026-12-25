#!/usr/bin/env node
/**
 * Builds what the agent runs on from the YAML (semantic/README.md, agent/README.md):
 *
 *   semantic/model/     the business in our own names       -> src/config/semantic/model.generated.ts
 *   semantic/company/   this company's own additions           (merged into the model and the bindings)
 *   agent/              prompt blocks and specialist agents
 *   semantic/erpnext/   how ERPNext stores each document    -> src/erpnext/bindings.generated.ts
 *
 * Every file is checked against its schema first, then every name one file uses is looked up in the others.
 * Any problem stops the build, with all problems listed. YAML is read only here, never while the agent runs.
 *
 *   npm run semantic:build     write the generated files
 *   npm run semantic:check     fail when the generated files are not what the YAML gives
 */
const fs = require("fs");
const path = require("path");
const YAML = require("yaml");
const Ajv = require("ajv");

function compile(root) {
  const problems = [];
  const ajv = new Ajv({ allErrors: true });
  const checks = new Map();

  function check(schema, value, file) {
    if (!checks.has(schema)) checks.set(schema, ajv.compile(JSON.parse(fs.readFileSync(path.join(root, schema), "utf8"))));
    const validate = checks.get(schema);
    if (!validate(value)) for (const e of validate.errors) problems.push(`${file}${e.instancePath}: ${e.message}`);
  }
  function read(file, schema) {
    const full = path.join(root, file);
    if (!fs.existsSync(full)) {
      problems.push(`${file}: file is missing`);
      return {};
    }
    let value;
    try {
      value = YAML.parse(fs.readFileSync(full, "utf8")) || {};
    } catch (e) {
      problems.push(`${file}: ${e.message}`);
      return {};
    }
    check(schema, value, file);
    return value;
  }
  const S = (name) => `semantic/schema/${name}.schema.json`;
  const yamlIn = (dir) =>
    fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".yaml")).sort() : [];
  const sameName = (value, file) => {
    if (value.name !== path.basename(file, ".yaml")) problems.push(`${file}: name is "${value.name}"`);
  };

  // ---- the model
  const manifest = read("semantic/model/manifest.yaml", S("model-manifest"));
  const company = read("semantic/company/manifest.yaml", S("company-manifest"));
  const objects = new Map();
  const prompts = {};
  const keywords = {};

  for (const d of manifest.domains || []) {
    const file = `semantic/model/domains/${d.name}.yaml`;
    const domain = read(file, S("domain"));
    sameName(domain, file);
    prompts[d.name] = domain.prompt || "";
    keywords[d.name] = domain.keywords || [];
    for (const o of d.objects || []) {
      const at = `semantic/model/objects/${d.name}/${o}.yaml`;
      const object = read(at, S("object"));
      sameName(object, at);
      if (object.domain !== d.name) problems.push(`${at}: domain is "${object.domain}"`);
      objects.set(o, { ...object, file: at });
    }
  }
  for (const c of manifest.capabilities || []) {
    const file = `semantic/model/capabilities/${c}.yaml`;
    const capability = read(file, S("domain"));
    sameName(capability, file);
    keywords[c] = capability.keywords || [];
  }

  // The company layer only adds: a document of its own, or more fields for one that is there.
  for (const o of company.objects || []) {
    const at = `semantic/company/objects/${o}.yaml`;
    const own = read(at, S("object"));
    const base = objects.get(own.name);
    if (!base) {
      if (!(own.domain in prompts)) problems.push(`${at}: domain "${own.domain}" is not in the model`);
      objects.set(own.name, { ...own, file: at });
      continue;
    }
    objects.set(own.name, {
      ...base,
      fields: [...(base.fields || []), ...(own.fields || [])],
      ai_context: {
        instructions: [base.ai_context?.instructions, own.ai_context?.instructions].filter(Boolean).join(" ") || undefined,
        synonyms: [...(base.ai_context?.synonyms || []), ...(own.ai_context?.synonyms || [])],
      },
      rules: [...(base.rules || []), ...(own.rules || [])],
    });
  }

  const synonyms = {};
  const rules = [];
  const configs = [...objects.values()].map((o) => {
    const fields = [];
    const links = {};
    const values = {};
    const notes = [];
    for (const f of o.fields || []) {
      const id = typeof f === "string" ? f : Object.keys(f)[0];
      const def = typeof f === "string" ? {} : f[id];
      if (fields.includes(id)) problems.push(`${o.file}: field "${id}" is there twice`);
      fields.push(id);
      if (def.links_to) {
        links[id] = def.links_to;
        if (!objects.has(def.links_to)) problems.push(`${o.file}: ${id} links to "${def.links_to}", which is not in the model`);
      }
      if (def.values) values[id] = def.values;
      if (def.description) notes.push(`${id}: ${def.description}`);
    }
    for (const c of o.actions?.create || []) if (!fields.includes(c)) problems.push(`${o.file}: create takes "${c}", which is not a field`);
    for (const s of o.ai_context?.synonyms || []) {
      if (objects.has(s)) problems.push(`${o.file}: synonym "${s}" is a document's own name`);
      else if (synonyms[s] && synonyms[s] !== o.name) problems.push(`${o.file}: synonym "${s}" already means "${synonyms[s]}"`);
      else synonyms[s] = o.name;
    }
    for (const r of o.rules || []) {
      for (const f of [...(r.fields || []), ...(r.when ? [r.when.field] : [])])
        if (!fields.includes(f) && f !== o.lines?.field) problems.push(`${o.file}: rule ${r.id} uses "${f}", which is not a field`);
      if (r.kind === "required" && !r.fields?.length) problems.push(`${o.file}: rule ${r.id} names no fields`);
      if (r.kind === "role" && !r.roles?.length) problems.push(`${o.file}: rule ${r.id} names no roles`);
      rules.push({ entityKey: o.name, ...r });
    }
    const description = [o.description, o.ai_context?.instructions, ...notes].filter(Boolean).join(" ");
    return {
      entityKey: o.name,
      module: o.domain,
      toolPrefix: o.name,
      canonicalFields: fields,
      ...(o.actions?.create ? { createFields: o.actions.create } : {}),
      operations: o.actions?.operations || ["list", "get"],
      ...(description ? { description } : {}),
      ...(Object.keys(values).length ? { fieldValues: values } : {}),
      ...(Object.keys(links).length ? { linkFields: links } : {}),
      ...(o.lines ? { lineItems: { canonicalField: o.lines.field, itemFields: o.lines.fields } } : {}),
      ...(o.require_filters ? { requireFilters: true } : {}),
      ...(o.next ? { autoflow: { display: o.next.by_status } } : {}),
    };
  });

  const groups = read("semantic/model/menu.yaml", S("menu")).groups || {};
  for (const [g, list] of Object.entries(groups))
    for (const o of list) if (!objects.has(o)) problems.push(`semantic/model/menu.yaml: group ${g} names "${o}", which is not in the model`);

  const processes = (manifest.processes || []).map((p) => {
    const file = `semantic/model/processes/${p}.yaml`;
    const process = read(file, S("process"));
    sameName(process, file);
    const states = configs.find((c) => c.entityKey === process.object)?.fieldValues?.[process.status_field];
    if (!objects.has(process.object)) problems.push(`${file}: object "${process.object}" is not in the model`);
    else if (!states) problems.push(`${file}: "${process.status_field}" has no values on ${process.object}`);
    else
      for (const t of process.transitions || [])
        for (const s of [...t.from, t.to]) if (!states.includes(s)) problems.push(`${file}: "${s}" is not a ${process.status_field} of ${process.object}`);
    return {
      key: process.name,
      entityKey: process.object,
      statusField: process.status_field,
      ...(process.description ? { description: process.description } : {}),
      transitions: (process.transitions || []).map(({ roles, ...t }) => ({ ...t, ...(roles ? { allowedRoles: roles } : {}) })),
    };
  });

  // ---- the agent's own texts
  const blocks = {};
  for (const f of yamlIn("agent/prompts")) {
    const file = `agent/prompts/${f}`;
    const block = read(file, "agent/schema/prompt.schema.json");
    sameName(block, file);
    blocks[block.name] = block.text || "";
  }
  const agents = yamlIn("agent/agents").map((f) => {
    const file = `agent/agents/${f}`;
    const a = read(file, "agent/schema/agent.schema.json");
    sameName(a, file);
    if (a.groups !== "*") for (const g of a.groups || []) if (!groups[g]) problems.push(`${file}: group "${g}" is not in semantic/model/menu.yaml`);
    // These tools read across all documents, so an agent kept to some groups cannot have them.
    if (a.groups !== "*") for (const box of a.toolboxes || []) if (box !== "knowledge") problems.push(`${file}: toolbox "${box}" reads every document, so groups must be "*"`);
    return { name: a.name, title: a.title, purpose: a.purpose, groups: a.groups, toolboxes: a.toolboxes, canWrite: a.can_write, stepBudget: a.step_budget, instructions: a.instructions };
  });

  // ---- the ERP's bindings
  const ERP = "semantic/erpnext"; // another system: its own folder (docs/CONNECTORS.md)
  const erp = read(`${ERP}/manifest.yaml`, S("bindings-manifest"));
  const bindings = {};
  const links = {};
  const files = [
    ...(erp.objects || []).map((o) => `${ERP}/objects/${o}.yaml`),
    ...(company.bindings || []).map((o) => `semantic/company/bindings/${o}.yaml`),
  ];
  for (const file of files) {
    const b = read(file, S("binding"));
    const object = configs.find((c) => c.entityKey === b.object);
    if (!object) {
      problems.push(`${file}: object "${b.object}" is not in the model`);
      continue;
    }
    const known = bindings[b.object] || { doctype: b.native, fieldMap: {} };
    if (known.doctype !== b.native) problems.push(`${file}: "${b.object}" is already "${known.doctype}"`);
    Object.assign(known.fieldMap, b.fields);
    for (const [field, line] of Object.entries(b.lines || {})) {
      if (object.lineItems?.canonicalField !== field) problems.push(`${file}: "${b.object}" has no lines "${field}" in the model`);
      known.childTables = { ...known.childTables, [field]: { nativeField: line.table, fieldMap: line.fields } };
    }
    bindings[b.object] = known;
    for (const [field, from] of Object.entries(b.from_lines || {}))
      (links[b.object] ||= []).push({ canonicalField: field, parentChildField: from.table, nativeLinkField: from.field, targetEntity: from.links_to });
  }
  for (const c of configs) {
    const b = bindings[c.entityKey];
    if (!b) {
      problems.push(`${ERP}: "${c.entityKey}" has no binding`);
      continue;
    }
    const fromLines = (links[c.entityKey] || []).map((l) => l.canonicalField);
    for (const f of c.canonicalFields) if (!b.fieldMap[f] && !fromLines.includes(f)) problems.push(`${ERP}: ${c.entityKey}.${f} is not bound`);
    for (const f of c.lineItems?.itemFields || [])
      if (!b.childTables?.[c.lineItems.canonicalField]?.fieldMap[f]) problems.push(`${ERP}: ${c.entityKey}.${c.lineItems.canonicalField}.${f} is not bound`);
  }

  const reports = {};
  const reportConfigs = [];
  for (const m of erp.reports || []) {
    const file = `${ERP}/reports/${m}.yaml`;
    const list = read(file, S("reports"));
    if (list.module !== m) problems.push(`${file}: module is "${list.module}"`);
    for (const r of list.reports || []) {
      reports[r.key] = { reportName: r.native, filterFieldMap: r.filters, ...(r.default_filters ? { defaultFilters: r.default_filters } : {}) };
      reportConfigs.push({ reportKey: r.key, module: m, ...(r.description ? { description: r.description } : {}), filterFields: Object.keys(r.filters || {}) });
    }
  }

  const documentTools = new Set(configs.flatMap((c) => c.operations.map((op) => `${c.toolPrefix}.${op}`)));
  const reportTools = new Set(reportConfigs.map((r) => `${r.module}.report.${r.reportKey}`));
  const agentTools = new Set(["agents.parallel", ...agents.map((a) => `agent.${a.name}`)]);
  const processTools = new Set(processes.flatMap((p) => p.transitions.map((t) => `${p.key}.${t.action}`)));
  const known = (t) => [documentTools, reportTools, agentTools, processTools].some((set) => set.has(t));
  const roles = {};
  for (const f of yamlIn(`${ERP}/roles`)) {
    const file = `${ERP}/roles/${f}`;
    const r = read(file, S("role"));
    for (const t of r.tools || []) if (t !== "*" && !known(t)) problems.push(`${file}: "${t}" is not a tool of the model`);
    roles[r.role] = r.tools || [];
  }

  if (problems.length) return { problems, files: {} };

  const head = "// Generated by tools/semantic/compile.js from the YAML. Do not edit: change the YAML, then npm run semantic:build.\n";
  const constant = (name, type, value) => `export const ${name}: ${type} = ${JSON.stringify(value, null, 2)};\n`;
  return {
    problems,
    files: {
      "src/config/semantic/model.generated.ts": [
        head + 'import type { AgentDefinition } from "../../agentKit/types";\nimport type { EntityConfig, WorkflowDefinition } from "../../core/types";\nimport type { ModelRule } from "./rules";\n',
        constant("MODEL_OBJECTS", "EntityConfig[]", configs),
        constant("MODEL_SYNONYMS", "Record<string, string>", synonyms),
        constant("MODEL_PROMPTS", "Record<string, string>", prompts),
        constant("MODEL_KEYWORDS", "Record<string, string[]>", keywords),
        constant("MODEL_GROUPS", "Record<string, string[]>", groups),
        constant("MODEL_PROCESSES", "WorkflowDefinition[]", processes),
        constant("MODEL_RULES", "ModelRule[]", rules),
        constant("PROMPT_BLOCKS", "Record<string, string>", blocks),
        constant("AGENT_DEFINITIONS", "AgentDefinition[]", agents),
      ].join("\n"),
      "src/erpnext/bindings.generated.ts": [
        head + 'import type { ReportConfig } from "../core/types";\nimport type { DocumentLinkMapping, ErpNextEntityMapping, ErpNextReportMapping } from "./types";\n',
        constant("ERPNEXT_BINDINGS", "Record<string, ErpNextEntityMapping>", bindings),
        constant("ERPNEXT_DOCUMENT_LINKS", "Record<string, DocumentLinkMapping[]>", links),
        constant("ERPNEXT_REPORTS", "Record<string, ErpNextReportMapping>", reports),
        constant("ERPNEXT_REPORT_CONFIGS", "ReportConfig[]", reportConfigs),
        constant("ERPNEXT_ROLE_TOOLS", "Record<string, string[]>", roles),
        constant("ERPNEXT_COMMON_TOOLS", "string[]", erp.common_tools || []),
      ].join("\n"),
    },
  };
}

module.exports = { compile };

if (require.main === module) {
  const root = path.resolve(__dirname, "../..");
  const { problems, files } = compile(root);
  if (problems.length) {
    console.error(`semantic model refused:\n- ${problems.join("\n- ")}`);
    process.exit(1);
  }
  const checkOnly = process.argv.includes("--check");
  let stale = false;
  for (const [file, text] of Object.entries(files)) {
    const full = path.join(root, file);
    const now = fs.existsSync(full) ? fs.readFileSync(full, "utf8").replace(/\r\n/g, "\n") : "";
    if (now === text) continue;
    if (checkOnly) {
      stale = true;
      console.error(`${file} is not what the YAML gives: run npm run semantic:build`);
      continue;
    }
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, text);
    console.log(`written ${file}`);
  }
  if (stale) process.exit(1);
}
