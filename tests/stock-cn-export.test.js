const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../modules/stock/stock-analysis-js.js"), "utf8")
  .replace(/export (async )?function /g, (_, asyncPart) => (asyncPart || "") + "function ");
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
    assert.equal(data.cnStockRows[category][0][CN_STOCK_COLUMNS[category].indexOf("ALLOCATION Planning")], "Non-EU");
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

  assert.equal(removeInvalidXmlCharacters("Model\u0000\u000B\u001F–é"), "Model–é");
  const skuHeaders = ["SKU No", "Product Model", "Category", "Brand", "Billable Watts(W)", "Family", "Size", "Connector", "Cable Length"];
  const skuRows = [skuHeaders, ["GF0700000496", "SPR-E19-240", "PV", "SunPower", 240, "MAX", "RES", "MC4", "1200mm"]];
  const skuSheet = { name: "SKU", columnCount: skuHeaders.length, rowCount: skuRows.length,
    getCell: (r, c) => ({ value: skuRows[r - 1][c - 1] }) };
  const skuResult = buildSkuLookup({ worksheets: [skuSheet], getWorksheet: () => skuSheet });
  assert.deepEqual(JSON.parse(JSON.stringify(skuResult.lookup.get("GF0700000496"))), {
    Category: "PV", Brand: "SunPower", Family: "MAX", Size: "RES", Model: "SPR-E19-240",
    Connector: "MC4", CableLength: "1200mm", Bin: 240, MOQ: 0, MappingSource: "SKU",
  });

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
            const row = {values, cellCount:cells.length, eachCell(fn){cells.forEach(fn);}, getCell(c){if(!cells[c-1]) cells[c-1]={value:null};return cells[c-1];}};
            rows.push(row);return row;
          }, getRow(r){return rows[r-1];}, getCell(r,c){const cell=rows[r-1].getCell(c);cell.address='A'+r;return cell;},
          getColumn(c){if(!columns[c-1])columns[c-1]={width:14};return columns[c-1];}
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
  const summarySheet = fakeWorkbook().addWorksheet('ESS+HP Stock');
  summarySheet.addRow(['WH','Model','Available QTY']);
  summarySheet.getRow(1).values = [undefined,'WH','Model','Available QTY'];
  [['NL','Alpha',5],['FR','Alpha',2],['NL','Alpha',3],['UK','Beta',1]].forEach(r=>summarySheet.addRow(r));
  appendEssModelSummary(summarySheet);
  assert.equal(summarySheet.getRow(8).values[1],'Model');
  const summaryValues=[];
  for(let r=9;r<=summarySheet.rowCount;r++) summaryValues.push([2,3,4].map(c=>summarySheet.getRow(r).getCell(c).value));
  assert.deepEqual(summaryValues,[['Alpha','FR',2],[null,'NL',8],['Alpha Total',null,10],['Beta','UK',1],['Beta Total',null,1],['Grand Total',null,11]]);
`, context);
console.log("CN filtering, brand MW sorting and worksheet ordering tests passed");
