import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {FileBlob, SpreadsheetFile} from '@oai/artifact-tool';
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(fileURLToPath(new URL('./js-stock.xlsx', import.meta.url))));
for (const [sheetName, range, filename] of [['PV Stock in CN', 'A1:V6', 'pv.png'], ['ESS Stock in CN', 'A1:O6', 'ess.png'], ['TCL MW','A1:K14','tcl.png'], ['SunPower MW','A1:K14','sunpower.png'], ['ESS+HP Stock','A1:J8','ess-stock.png']]) {
  const preview = await workbook.render({sheetName, range, format:'png', scale:1});
  await fs.writeFile(new URL(filename, import.meta.url), new Uint8Array(await preview.arrayBuffer()));
}
const values = workbook.worksheets.getItem('ESS+HP Stock').getUsedRange().values;
const start = values.findIndex(row=>row[1]==='Model'&&row[2]==='WH'&&row[3]==='Available QTY')+1;
if(start>0) {
  for(const [range,name] of [[`B${start}:D${Math.min(start+20,values.length)}`,'ess-summary.png'],[`B${Math.max(start,values.length-8)}:D${values.length}`,'ess-summary-total.png']]) {
    const png = await workbook.render({sheetName:'ESS+HP Stock',range,format:'png',scale:1.5});
    await fs.writeFile(new URL(name,import.meta.url),new Uint8Array(await png.arrayBuffer()));
  }
}
