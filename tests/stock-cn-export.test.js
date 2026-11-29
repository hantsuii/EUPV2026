const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../modules/stock/stock-analysis-js.js"), "utf8")
  .replace("export async function buildStockOutputJs", "async function buildStockOutputJs");
const context = vm.createContext({ assert, Date, console });
vm.runInContext(source + `
  const headers = [...new Set([...CN_STOCK_COLUMNS.PV, ...CN_STOCK_COLUMNS.ESS,
    "POPV", "SPTN-PVHK New Ark PO#", "ALLOCATION Planning", "New Ark WH", "ETA for New Ark update"])];
  const makeRow = (values) => headers.map((header) => values[header] ?? null);
  const base = { "TCL REFERENCE": "KEEP", "New Ark SKU": "SKU1", "New Ark PO Type": "Internal",
    "ALLOCATION Planning": "Non-EU", "PORT DESTINATION": "PIRAEUS", "QUANTITY": 0,
    "ETA Update": new Date(2027, 1, 3), "ETA On S/O": new Date(2027, 0, 4),
    "SPTN-PVHK New Ark PO#": "legacy value ignored when POPV exists" };
  const rows = [makeRow(base), makeRow({ ...base, "TCL REFERENCE": "FALLBACK", "ETA Update": "n/a" }),
    makeRow({ ...base, "TCL REFERENCE": "BLANK", "ETA Update": null, "ETA On S/O": null }),
    makeRow({ ...base, "POPV": "POPV123" }), makeRow({ ...base, "New Ark PO Type": "  oFfShOrE  " }),
    makeRow({ ...base, "TCL REFERENCE": null, "New Ark SKU": null })];
  const ws = { columnCount: headers.length, rowCount: rows.length + 1,
    getCell: (r, c) => ({ value: r === 1 ? headers[c - 1] : rows[r - 2][c - 1] }) };
  const data = extractOdpTransitData({ getWorksheet: () => ws }, "2026-11-29", "2026-12-01");
  data.cnStockRows = extractCnStockRows({ getWorksheet: () => ws });
  for (const category of ["PV", "ESS"]) {
    assert.equal(data.cnStockRows[category].length, 3);
    const monthIndex = CN_STOCK_COLUMNS[category].findIndex((h) => /arriv.*month/i.test(h));
    assert.deepEqual(data.cnStockRows[category].map((r) => r[monthIndex]), ["Feb", "Jan", null]);
    assert.equal(data.cnStockRows[category][0][CN_STOCK_COLUMNS[category].indexOf("QUANTITY")], 0);
  }
  assert.equal(data.qty.size, 0);
  const legacyHeaders = headers.filter((h) => h !== "POPV");
  const legacyIdx = buildHeaderIndex(legacyHeaders);
  const legacyRow = legacyHeaders.map((h) => ({ ...base, "SPTN-PVHK New Ark PO#": null })[h] ?? null);
  const legacyWs = { columnCount: legacyHeaders.length, rowCount: 2,
    getCell: (r, c) => ({ value: r === 1 ? legacyHeaders[c - 1] : legacyRow[c - 1] }) };
  assert.equal(extractCnStockRows({ getWorksheet: () => legacyWs }).PV.length, 1);
  legacyRow[legacyIdx["sptn-pvhk new ark po#"]] = "POPV123";
  assert.equal(extractCnStockRows({ getWorksheet: () => legacyWs }).PV.length, 0);
`, context);
console.log("CN stock export tests passed");
