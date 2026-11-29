const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
global.ExcelJS = require('./exceljs.cjs');
global.XLSX = require('./xlsx.cjs');
const root = path.resolve(__dirname, '../..');
vm.runInThisContext(fs.readFileSync(path.join(root, 'modules/stock/stock-analysis-js.js'), 'utf8').replace('export async function buildStockOutputJs', 'async function buildStockOutputJs'));
(async () => {
  const sourcePath = 'C:/Users/nan2.shao/Downloads/EUPV_ODP_MASTER (37).xlsx';
  const source = XLSX.read(fs.readFileSync(sourcePath), { type:'array', cellDates:false });
  const extracted = {cnStockRows:extractCnStockRows(source)};
  const reference = XLSX.read(fs.readFileSync('C:/Users/nan2.shao/Downloads/Stock_Available_20261123.xlsx'));
  for (const category of ['PV', 'ESS']) {
    const name = `${category} Stock in CN`;
    const oldColumns = CN_STOCK_COLUMNS[category].filter(h=>h !== 'ALLOCATION Planning');
    const refHeaders = XLSX.utils.sheet_to_json(reference.Sheets[name], {header:1})[0].slice(0, oldColumns.length).map(h => h.trim());
    assert.deepEqual(oldColumns, refHeaders);
  }
  const read = (name) => fs.readFileSync(path.join(root, 'templates', name));
  const output = await buildStockOutputJs({stockTemplateBytes:read('stock_template.xlsx'), inventoryBytes:read('inventory.xlsx'),
    dailySupplyBytes:read('daily_supply_plan.xlsx'), odpBytes:fs.readFileSync(sourcePath),
    startDate:'2026-11-29', endDate:'2027-03-29'});
  fs.writeFileSync(path.join(__dirname, 'js-stock.xlsx'), Buffer.from(output.outputBytes));
  fs.writeFileSync(path.join(__dirname, 'js-stock-week-month.xlsx'), Buffer.from(output.weekMonthOutputBytes));
  const saved = new ExcelJS.Workbook();
  await saved.xlsx.load(output.outputBytes);
  const weekly = new ExcelJS.Workbook();
  await weekly.xlsx.load(output.weekMonthOutputBytes);
  for (const category of ['PV', 'ESS']) {
    const name = `${category} Stock in CN`;
    const rows = extracted.cnStockRows[category];
    for (const wb of [saved, weekly]) {
      const ws = wb.getWorksheet(name);
      assert.equal(ws.rowCount, rows.length + 1);
      assert.deepEqual(ws.getRow(1).values.slice(1), CN_STOCK_COLUMNS[category]);
      for (let r=0;r<rows.length;r++) assert.deepEqual(Array.from({length:CN_STOCK_COLUMNS[category].length}, (_,c)=>ws.getRow(r+2).getCell(c+1).value??null), rows[r].map(v=>v??null));
    }
    console.log(category, rows.length, 'rows; daily and week/month exports match');
  }
  fs.writeFileSync(path.join(__dirname, 'js-rows.json'), JSON.stringify(extracted.cnStockRows));
})().catch(e=>{ console.error(e);process.exitCode=1; });
