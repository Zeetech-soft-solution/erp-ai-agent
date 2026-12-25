import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import type { Session } from "../../../core/types";
import { MODEL_OBJECTS } from "../model.generated";
import { ModelRule, toRuleSets } from "../rules";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { compile } = require("../../../../tools/semantic/compile");
const ROOT = path.resolve(__dirname, "../../../..");

describe("the generated files", () => {
  it("are what the YAML gives (else: npm run semantic:build)", () => {
    const { problems, files } = compile(ROOT);
    expect(problems).toEqual([]);
    for (const [file, text] of Object.entries(files)) expect(fs.readFileSync(path.join(ROOT, file), "utf8").replace(/\r\n/g, "\n")).toBe(text);
  });

  it("hold the sample documents", () => {
    expect(MODEL_OBJECTS.map((o) => o.entityKey)).toEqual(["customer", "sales_order", "sales_invoice", "item"]);
  });
});

describe("the build", () => {
  let root: string;
  const write = (file: string, text: string) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  };
  const edit = (file: string, from: string, to: string) => {
    const text = fs.readFileSync(path.join(root, file), "utf8");
    expect(text).toContain(from);
    write(file, text.replace(from, to));
  };

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "semantic-"));
    for (const dir of ["semantic", "agent"]) fs.cpSync(path.join(ROOT, dir), path.join(root, dir), { recursive: true });
  });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it("refuses a link to a document that is not in the model", () => {
    edit("semantic/model/objects/selling/sales_order.yaml", "links_to: customer", "links_to: supplier");
    expect(compile(root).problems.join()).toMatch(/customer links to "supplier"/);
  });

  it("refuses a field the ERP binding does not have", () => {
    edit("semantic/model/objects/stock/item.yaml", "uom,", "uom, colour,");
    expect(compile(root).problems).toEqual(["semantic/erpnext: item.colour is not bound"]);
  });

  it("refuses a key that is not in the schema, and lists every problem at once", () => {
    edit("semantic/model/objects/stock/item.yaml", "domain: stock", "domain: stock\ncolour: red");
    edit("semantic/erpnext/roles/stock_user.yaml", "item.list", "item.delete");
    expect(compile(root).problems).toHaveLength(2);
  });

  it("adds the company's own document and its own field on a sample one", () => {
    write("semantic/company/manifest.yaml", 'version: "0.1"\nname: my_company\nobjects: [ stock/machine, crm/customer ]\nbindings: [ stock/machine, crm/customer ]\n');
    write("semantic/company/objects/stock/machine.yaml", "name: machine\ndomain: stock\nfields: [ id, item: { links_to: item } ]\n");
    write("semantic/company/bindings/stock/machine.yaml", "object: machine\nnative: Machine\nfields: { id: name, item: item_code }\n");
    write("semantic/company/objects/crm/customer.yaml", "name: customer\ndomain: crm\nfields: [ rating ]\n");
    write("semantic/company/bindings/crm/customer.yaml", "object: customer\nnative: Customer\nfields: { rating: custom_rating }\n");
    const { problems, files } = compile(root);
    expect(problems).toEqual([]);
    expect(files["src/config/semantic/model.generated.ts"]).toContain('"entityKey": "machine"');
    expect(files["src/erpnext/bindings.generated.ts"]).toContain('"rating": "custom_rating"');
  });
});

describe("the examples in the documents", () => {
  it("build: the rules of semantic/README.md, the agent of agent/README.md and the process of docs/ARCHITECTURE.md", () => {
    const example = (file: string, start: string) =>
      fs.readFileSync(path.join(ROOT, file), "utf8").replace(/\r\n/g, "\n").split("```yaml\n").find((b) => b.startsWith(start))!.split("```")[0];
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "semantic-"));
    for (const dir of ["semantic", "agent"]) fs.cpSync(path.join(ROOT, dir), path.join(root, dir), { recursive: true });
    const change = (file: string, from: string, to: string) => {
      const full = path.join(root, file);
      const text = fs.readFileSync(full, "utf8");
      expect(text).toContain(from);
      fs.writeFileSync(full, text.replace(from, to));
    };
    change("semantic/model/objects/selling/sales_order.yaml", "rules: []", example("semantic/README.md", "rules:\n  - id"));
    change("semantic/model/manifest.yaml", "processes: []", "processes: [ order_release ]");
    fs.mkdirSync(path.join(root, "semantic/model/processes"), { recursive: true });
    fs.writeFileSync(path.join(root, "semantic/model/processes/order_release.yaml"), example("../docs/ARCHITECTURE.md", "name: order_release"));
    fs.writeFileSync(path.join(root, "agent/agents/orders.yaml"), example("agent/README.md", "name: orders"));
    change("semantic/erpnext/roles/sales_user.yaml", "tools:", "tools:\n  - agent.orders\n  - order_release.hold");
    const built = compile(root);
    expect(built.problems).toEqual([]);
    expect(built.files["src/config/semantic/model.generated.ts"]).toContain("Open sales orders and invoices of a customer.");
    fs.rmSync(root, { recursive: true, force: true });
  });
});

describe("rules written in the YAML", () => {
  const session = (...roles: string[]): Session => ({ sub: "testuser@example.com", erpnext_roles: roles, allowed_tools: ["*"], credential: { mode: "api_key" } });
  const check = (rule: Partial<ModelRule>, args: any, s = session()) =>
    toRuleSets([{ entityKey: "sales_order", id: "r", action: "create", kind: "required", message: "No.", ...rule }])[0].rules[0].check(args, s);

  it("required: refuses an empty field, on an update only when the update sets it", () => {
    expect(check({ fields: ["customer"] }, {})).toEqual({ ruleId: "r", message: "No.", blocking: true });
    expect(check({ fields: ["customer"] }, { customer: "Acme" })).toBeNull();
    expect(check({ action: "update", fields: ["customer"] }, { id: "1", fields: { status: "Closed" } })).toBeNull();
    expect(check({ action: "update", fields: ["customer"] }, { id: "1", fields: { customer: "" } })).not.toBeNull();
  });

  it("role: only for the values named, and only a warning when it is not blocking", () => {
    const rule: Partial<ModelRule> = { action: "update", kind: "role", roles: ["Sales Manager"], when: { field: "status", in: ["Closed"] }, blocking: false };
    expect(check(rule, { fields: { status: "Closed" } })).toEqual({ ruleId: "r", message: "No.", blocking: false });
    expect(check(rule, { fields: { status: "Closed" } }, session("Sales Manager"))).toBeNull();
    expect(check(rule, { fields: { status: "Draft" } })).toBeNull();
  });
});
