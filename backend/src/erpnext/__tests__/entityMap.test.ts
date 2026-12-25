import { ENTITY_ALIASES, ENTITY_CONFIGS } from "../../config/entities.config";
import { ERPNEXT_ENTITY_MAP, entityKeyForDoctype, nativeFields, toNativeData, toNativeFilters, toCanonicalRow } from "../entityMap";

describe("ERPNEXT_ENTITY_MAP assembly", () => {
  it("has one mapping for every document of the model, and only its synonyms beside them", () => {
    const documents = ENTITY_CONFIGS.map((c) => c.entityKey);
    for (const d of documents) expect(ERPNEXT_ENTITY_MAP[d]).toBeDefined();
    const others = Object.keys(ERPNEXT_ENTITY_MAP).filter((k) => !documents.includes(k) && !(k in ENTITY_ALIASES));
    expect(others).toEqual(["todo"]); // read by the notification sync only
  });

  it("every mapping has a doctype and a non-empty fieldMap", () => {
    for (const [entityKey, mapping] of Object.entries(ERPNEXT_ENTITY_MAP)) {
      expect(mapping.doctype).toBeTruthy();
      expect(Object.keys(mapping.fieldMap).length).toBeGreaterThan(0);
      // sanity: fieldMap always includes an "id" canonical key mapped to
      // ERPNext's "name" — every doctype's real primary key — since
      // every *.get/*.list caller relies on this to identify a row.
      expect(mapping.fieldMap.id).toBe("name");
      void entityKey;
    }
  });
});

describe("entityKeyForDoctype", () => {
  it("reverse-resolves a known doctype back to its canonical entityKey", () => {
    expect(entityKeyForDoctype("Sales Order")).toBe("sales_order");
    expect(entityKeyForDoctype("Item")).toBe("item");
  });

  it("returns undefined for a doctype with no mapping", () => {
    expect(entityKeyForDoctype("Not A Real Doctype")).toBeUndefined();
  });
});

describe("nativeFields", () => {
  it("returns the ERPNext-native field names for a known entity", () => {
    const fields = nativeFields("customer");
    expect(fields).toEqual(expect.arrayContaining(["name", "customer_name", "customer_group", "mobile_no"]));
  });

  it("throws for an unknown entityKey rather than returning an empty list", () => {
    expect(() => nativeFields("not_a_real_entity")).toThrow(/No ERPNext entity mapping/);
  });
});

describe("universal canonical `date`", () => {
  it("every mapped entity resolves a native `date` column — so 'the latest X' works on any doctype", () => {
    const missing = Object.entries(ERPNEXT_ENTITY_MAP)
      .filter(([, mapping]) => !mapping.fieldMap.date)
      .map(([entityKey]) => entityKey);
    expect(missing).toEqual([]);
  });

  it("a transactional entity keeps its real business date, not `creation`", () => {
    expect(ERPNEXT_ENTITY_MAP.sales_order.fieldMap.date).toBe("transaction_date");
    expect(ERPNEXT_ENTITY_MAP.sales_invoice.fieldMap.date).toBe("posting_date");
  });

  it("a pure master with no business date falls back to Frappe's `creation` timestamp", () => {
    expect(ERPNEXT_ENTITY_MAP.item.fieldMap.date).toBe("creation");
    expect(ERPNEXT_ENTITY_MAP.customer.fieldMap.date).toBe("creation");
  });

  it("nativeFields de-dupes when the date alias points at an already-mapped column", () => {
    const mapping = { doctype: "Test", fieldMap: { id: "name", date: "posting_date", posted: "posting_date" } };
    ERPNEXT_ENTITY_MAP.test_document = mapping;
    expect(nativeFields("test_document")).toEqual(["name", "posting_date"]);
    delete ERPNEXT_ENTITY_MAP.test_document;
  });

  it("a natural-language alias entityKey ('invoice') resolves to the real target's mapping", () => {
    expect(ERPNEXT_ENTITY_MAP.invoice).toBe(ERPNEXT_ENTITY_MAP.sales_invoice);
    expect(toNativeFilters("invoice", { status: "Overdue" })).toEqual({ status: "Overdue" });
    expect(nativeFields("invoice")).toEqual(nativeFields("sales_invoice"));
  });

  it("a real doctype never reverse-resolves to one of its aliases", () => {
    expect(entityKeyForDoctype("Sales Invoice")).toBe("sales_invoice");
    expect(entityKeyForDoctype("Customer")).toBe("customer");
  });

  it("filtering by canonical `date` now translates on every entity instead of throwing", () => {
    expect(toNativeFilters("sales_order", { date: { op: "relative", value: "last_week" } })).toEqual({
      transaction_date: { op: "relative", value: "last_week" },
    });
    expect(toNativeFilters("item", { date: { op: "relative", value: "this_month" } })).toEqual({
      creation: { op: "relative", value: "this_month" },
    });
  });
});

describe("toNativeData", () => {
  it("translates canonical field names to native ones", () => {
    expect(toNativeData("sales_order", { customer: "Acme Corp", status: "Open" })).toEqual({
      customer: "Acme Corp",
      status: "Open",
    });
  });

  it("drops a canonical field with no native mapping and warns, rather than passing it through", () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const out = toNativeData("sales_order", { customer: "Acme Corp", made_up_field: "x" });
    expect(out).toEqual({ customer: "Acme Corp" });
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("made_up_field"));
    warnSpy.mockRestore();
  });

  it("translates a child-table array field's rows through the child fieldMap", () => {
    const out = toNativeData("sales_order", {
      items: [{ item_code: "ITEM-1", qty: 2, rate: 100 }],
    });
    expect(out.items).toEqual([{ item_code: "ITEM-1", qty: 2, rate: 100 }]);
  });

  it("throws for an unknown entityKey", () => {
    expect(() => toNativeData("not_a_real_entity", {})).toThrow(/No ERPNext entity mapping/);
  });
});

// Confirmed live 2026-08-11: "how many new leads this month" filtered on
// {"created_date":{...}} (a plausible-but-wrong field name — the real
// one is "created"). toNativeData's silent drop-and-warn meant the date
// condition never reached ERPNext at all; the query fell back to an
// unfiltered default-sorted list with no error, and July-dated rows
// leaked into a "this month" answer. toNativeFilters exists specifically
// so a filter (as opposed to a create/update body field) fails loudly
// instead of silently vanishing.
describe("toNativeFilters", () => {
  it("translates canonical filter field names to native ones, same as toNativeData for the happy path", () => {
    expect(toNativeFilters("sales_order", { customer: "Acme Corp", status: "Open" })).toEqual({
      customer: "Acme Corp",
      status: "Open",
    });
  });

  it("throws (does NOT silently drop) a filter field with no native mapping", () => {
    expect(() => toNativeFilters("customer", { created_date: { op: "relative", value: "this_month" } })).toThrow(
      /"created_date" is not a real filter field for "customer"/
    );
  });

  it("succeeds with the real field name for the exact live failing case", () => {
    expect(toNativeFilters("customer", { date: { op: "relative", value: "this_month" } })).toEqual({
      creation: { op: "relative", value: "this_month" },
    });
  });

  it("throws for an unknown entityKey", () => {
    expect(() => toNativeFilters("not_a_real_entity", {})).toThrow(/No ERPNext entity mapping/);
  });
});

describe("toCanonicalRow", () => {
  it("translates a native ERPNext row back to canonical field names", () => {
    const row = toCanonicalRow("sales_order", { name: "SO-001", customer: "Acme Corp", status: "Open", grand_total: 5000 });
    expect(row).toMatchObject({ id: "SO-001", customer: "Acme Corp", status: "Open", total: 5000 });
  });

  it("round-trips a document's line items back into canonical shape", () => {
    const nativeRow = {
      name: "SO-002",
      customer: "Acme Corp",
      items: [{ item_code: "ITEM-1", qty: 4, uom: "Nos", rate: 250, warehouse: "Main Warehouse" }],
    };
    const row = toCanonicalRow("sales_order", nativeRow);
    expect(row.items).toEqual([{ item_code: "ITEM-1", qty: 4, uom: "Nos", rate: 250, warehouse: "Main Warehouse" }]);
  });

  it("omits a child-table canonical key entirely when the native row has no such array (list() results)", () => {
    const row = toCanonicalRow("sales_order", { name: "SO-003", customer: "Acme Corp" });
    expect(row.items).toBeUndefined();
  });

  it("throws for an unknown entityKey", () => {
    expect(() => toCanonicalRow("not_a_real_entity", {})).toThrow(/No ERPNext entity mapping/);
  });
});
