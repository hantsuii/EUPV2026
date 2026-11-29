import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {FileBlob, SpreadsheetFile} from '@oai/artifact-tool';
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(fileURLToPath(new URL('./js-stock.xlsx', import.meta.url))));
for (const [sheetName, range, filename] of [['PV Stock in CN', 'A1:V6', 'pv.png'], ['ESS Stock in CN', 'A1:O6', 'ess.png'], ['TCL MW','A1:K14','tcl.png'], ['SunPower MW','A1:K14','sunpower.png'], ['ESS+HP Stock','A1:J8','ess-stock.png']]) {
  const preview = await workbook.render({sheetName, range, format:'png', scale:1});
  await fs.writeFile(new URL(filename, import.meta.url), new Uint8Array(await preview.arrayBuffer()));
}
