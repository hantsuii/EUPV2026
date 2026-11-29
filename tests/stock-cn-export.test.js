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
    "ALLOCATION Planning": "Non-EU", "PORT DESTINATION": "PIRAEUS", "QUANTITY": 10,
    "ETA Update": new Date(2027, 1, 3), "ETA On S/O": new Date(2027, 0, 4),
    "SPTN-PVHK New Ark PO#": "legacy value ignored when POPV exists" };
  const rows = [makeRow(base), makeRow({ ...base, "TCL REFERENCE": "FALLBACK", "ETA Update": "n/a" }),
    makeRow({ ...base, "TCL REFERENCE": "BLANK", "ETA Update": null, "ETA On S/O": null }),
    makeRow({ ...base, "POPV": "POPV123" }), makeRow({ ...base, "New Ark PO Type": "  oFfShOrE  " }),
    makeRow({ ...base, "TCL REFERENCE": null, "New Ark SKU": null }),
    makeRow({ ...base, "QUANTITY": 0 }), makeRow({ ...base, "QUANTITY": " 0 " }),
    makeRow({ ...base, "QUANTITY": -2, "TCL REFERENCE": "NEGATIVE" })];
  const ws = { columnCount: headers.length, rowCount: rows.length + 1,
    getCell: (r, c) => ({ value: r === 1 ? headers[c - 1] : rows[r - 2][c - 1] }) };
  const data = extractOdpTransitData({ getWorksheet: () => ws }, "2026-11-29", "2026-12-01");
  data.cnStockRows = extractCnStockRows({ getWorksheet: () => ws });
  for (const category of ["PV", "ESS"]) {
    assert.equal(data.cnStockRows[category].length, 4);
    const monthIndex = CN_STOCK_COLUMNS[category].findIndex((h) => /arriv.*month/i.test(h));
    assert.deepEqual(data.cnStockRows[category].map((r) => r[monthIndex]), ["Feb", "Jan", null, "Feb"]);
    assert.equal(data.cnStockRows[category].every((r) => r[CN_STOCK_COLUMNS[category].indexOf("QUANTITY")] !== 0), true);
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

  function fakeWorkbook() {
    const sheets = [];
    return { worksheets:sheets, getWorksheet:(name)=>sheets.find(s=>s.name===name),
      addWorksheet(name) {
        const rows = [], columns = [];
        const sheet = {name, id:sheets.length+1, columns,
          get rowCount(){return rows.length;},
          addRow(values) {
            const cells = values.map((value)=>({value}));
            while(columns.length<cells.length) columns.push({});
            const row = {values, cellCount:cells.length, eachCell(fn){cells.forEach(fn);}, getCell(c){return cells[c-1];}};
            rows.push(row);return row;
          }, getRow(r){return rows[r-1];}, getCell(r,c){const cell=rows[r-1].getCell(c);cell.address='A'+r;return cell;}
        };sheets.push(sheet);return sheet;
      }
    };
  }
  const brandWorkbook = fakeWorkbook(), groups = new Map();
  for (const brand of ['TCL','SunPower']) {
    const specs = [ ['NL','A','Alpha',600,10,90], ['NL','Z','Zulu',500,10,0], ['FR','A','France',450,40,0] ];
    specs.forEach(([WH,Family,Model,Bin,StockMW,transit],n)=>groups.set(brand+n,
      {WH,Family,Model,Bin,Brand:brand,Connector:'C',CableLength:'1200mm',StockMW,Daily:new Map([['d',transit]]),Monthly:new Map([['2027-01',transit]])}));
    const sheet = writeBrandMwWorksheet(brandWorkbook,groups,['2027-01'],brand,brand+' MW');
    assert.equal(sheet.getRow(2).values.includes('Bin'),false);
    assert.equal(sheet.getRow(4).values[0],'NL Total');
    assert.equal(sheet.getRow(4).values.at(-1),110);
    assert.equal(sheet.getRow(5).values[2],'Zulu');
    assert.equal(sheet.getRow(6).values[2],'Alpha');
    assert.equal(sheet.getRow(7).values[0],'FR Total');
  }
  const orderedWorkbook = fakeWorkbook();
  ['NL_PV','Conso','TCL MW','SunPower MW','FR_PV'].forEach(name=>orderedWorkbook.addWorksheet(name));
  orderAndHideOutputWorksheets(orderedWorkbook);
  const orderedNames = orderedWorkbook.worksheets.sort((a,b)=>a.orderNo-b.orderNo).map(s=>s.name);
  assert.equal(orderedNames.indexOf('Conso')+1,orderedNames.indexOf('NL_PV'));
`, context);
console.log("CN filtering, brand MW sorting and worksheet ordering tests passed");
