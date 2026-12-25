import { DOCUMENT_LINK_MAP } from "../documentLinkMap";
import { ErpNextConnector } from "../erpnextConnector";

// Own dedicated mock, same reasoning as erpnextConnector.aggregate.test.ts's
// own separate mock block: this file's own real interest (the batched
// backfillDocumentLinks lookup) shouldn't have to be threaded through
// every other test file that imports erpnextConnector.ts.
jest.mock("../client", () => ({
  __esModule: true,
  default: {},
  getDocList: jest.fn(),
  getDoc: jest.fn(),
  createDoc: jest.fn(),
  updateDoc: jest.fn(),
  callMethod: jest.fn(),
}));

jest.mock("../../core/settingsService", () => ({
  settingsService: { get: jest.fn() },
}));

const { getDocList, getDoc } = require("../client");
const { settingsService } = require("../../core/settingsService");

describe("ErpNextConnector — DOCUMENT_LINK_MAP backfill", () => {
  const connector = new ErpNextConnector();
  const credential = { mode: "api_key", apiKey: "k", apiSecret: "s" } as any;

  beforeEach(() => {
    jest.clearAllMocks();
    settingsService.get.mockResolvedValue(25);
  });

  it("list(): backfills source_sales_order via ONE dotted-field query against the PARENT doctype (Sales Invoice), not the child doctype", async () => {
    // Both the primary fetch AND the backfill query target the SAME
    // doctype ("Sales Invoice") now — distinguished by whether `fields`
    // contains a dotted child-field reference, not by doctype name.
    getDocList.mockImplementation((doctype: string, params: any) => {
      const fields: string[] = JSON.parse(params.fields ?? "[]");
      if (!fields.some((f) => f.includes("."))) {
        return Promise.resolve([
          { name: "ACC-SINV-2026-00001", customer: "Acme", status: "Paid" },
          { name: "ACC-SINV-2026-00002", customer: "Globex", status: "Paid" },
        ]);
      }
      return Promise.resolve([
        { name: "ACC-SINV-2026-00001", sales_order: "SAL-ORD-2026-00001" },
        { name: "ACC-SINV-2026-00002", sales_order: "SAL-ORD-2026-00002" },
      ]);
    });

    const rows = await connector.list("sales_invoice", credential);

    expect(getDocList).toHaveBeenCalledTimes(2);
    expect(getDocList).toHaveBeenNthCalledWith(
      2,
      "Sales Invoice", // the PARENT doctype, never "Sales Invoice Item"
      expect.objectContaining({
        fields: JSON.stringify(["name", "items.sales_order"]),
        filters: JSON.stringify([["name", "in", ["ACC-SINV-2026-00001", "ACC-SINV-2026-00002"]]]),
        limit_page_length: 0,
      }),
      expect.anything()
    );
    expect(rows[0].source_sales_order).toBe("SAL-ORD-2026-00001");
    expect(rows[1].source_sales_order).toBe("SAL-ORD-2026-00002");
  });

  it("get(): backfills the same field for a single record", async () => {
    getDocList.mockResolvedValue([{ name: "ACC-SINV-2026-00001", sales_order: "SAL-ORD-2026-00001" }]);
    getDoc.mockResolvedValue({ name: "ACC-SINV-2026-00001", customer: "Acme", status: "Paid" });

    const row = await connector.get("sales_invoice", credential, "ACC-SINV-2026-00001");
    expect(row.source_sales_order).toBe("SAL-ORD-2026-00001");
  });

  it("each link field of one document gets its own dotted-field query", async () => {
    DOCUMENT_LINK_MAP.sales_invoice.push({ canonicalField: "source_other", parentChildField: "items", nativeLinkField: "other_link", targetEntity: "customer" });
    getDocList.mockImplementation((doctype: string, params: any) => {
      const dotted = JSON.parse(params.fields ?? "[]").find((f: string) => f.includes("."));
      if (!dotted) return Promise.resolve([{ name: "SINV-1", customer: "Acme", status: "Paid" }]);
      const field = dotted.split(".")[1];
      return Promise.resolve([{ name: "SINV-1", [field]: `${field}-value` }]);
    });
    const rows = await connector.list("sales_invoice", credential);
    DOCUMENT_LINK_MAP.sales_invoice.pop();
    expect(getDocList).toHaveBeenCalledTimes(3);
    expect(rows[0].source_sales_order).toBe("sales_order-value");
    expect(rows[0].source_other).toBe("other_link-value");
  });

  it("first non-empty value wins when the join returns multiple rows for one parent (the real one-row-per-line-item wrinkle)", async () => {
    getDocList.mockImplementation((doctype: string, params: any) => {
      if (!JSON.parse(params.fields ?? "[]").some((f: string) => f.includes("."))) {
        return Promise.resolve([{ name: "ACC-SINV-2026-00001", customer: "Acme", status: "Paid" }]);
      }
      // Real shape confirmed live: one row per line item, same order repeated.
      return Promise.resolve([
        { name: "ACC-SINV-2026-00001", sales_order: "SAL-ORD-2026-00001" },
        { name: "ACC-SINV-2026-00001", sales_order: "SAL-ORD-2026-00001" },
        { name: "ACC-SINV-2026-00001", sales_order: "SAL-ORD-2026-00001" },
      ]);
    });
    const rows = await connector.list("sales_invoice", credential);
    expect(rows[0].source_sales_order).toBe("SAL-ORD-2026-00001");
  });

  it("degrades gracefully (no crash, field just stays absent) if the dotted-field lookup itself fails", async () => {
    getDocList.mockImplementation((doctype: string, params: any) => {
      if (!JSON.parse(params.fields ?? "[]").some((f: string) => f.includes("."))) {
        return Promise.resolve([{ name: "ACC-SINV-2026-00001", customer: "Acme", status: "Paid" }]);
      }
      return Promise.reject(new Error("simulated failure"));
    });
    const rows = await connector.list("sales_invoice", credential);
    expect(rows).toHaveLength(1);
    expect(rows[0].source_sales_order).toBeUndefined();
  });

  it("does nothing extra for an entity with no DOCUMENT_LINK_MAP entry (e.g. customer) — no wasted call", async () => {
    getDocList.mockResolvedValue([{ name: "Acme", customer_name: "Acme" }]);
    await connector.list("customer", credential);
    expect(getDocList).toHaveBeenCalledTimes(1); // only the primary fetch
  });

  it("skips the backfill entirely for an empty result set — no pointless call with an empty id list", async () => {
    getDocList.mockResolvedValue([]);
    await connector.list("sales_invoice", credential);
    expect(getDocList).toHaveBeenCalledTimes(1); // only the (empty) primary fetch
  });
});
