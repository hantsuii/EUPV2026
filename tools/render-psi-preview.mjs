import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const runtime=createRequire('C:/Users/nan2.shao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json');
const {Workbook}=await import(pathToFileURL(runtime.resolve('@oai/artifact-tool')).href);
const require=createRequire(import.meta.url),ExcelJS=require('../modules/shared/vendor/exceljs.min.js'),root=path.resolve(import.meta.dirname,'..');
const source=new ExcelJS.Workbook();await source.xlsx.load(new Uint8Array(await fs.readFile(path.join(root,'outputs/psi-management-v2/PSI_202611_财务基准.xlsx'))).buffer);
const preview=Workbook.create();const names=source.worksheets.map(s=>s.name);
for(const name of names){
 const original=source.getWorksheet(name),sheet=preview.worksheets.add(name),cols=name.startsWith('PSI ')?13:Math.min(original.columnCount,10);sheet.showGridLines=false;
 for(let c=1;c<=cols;c++)sheet.getCell(1,c-1).format.columnWidth=original.getColumn(c).width||18;
 for(let r=2;r<=10;r++){
  sheet.getRangeByIndexes(r-1,0,1,cols).format.rowHeight=original.getRow(r).height||22;
  for(let c=1;c<=cols;c++){
   const originalCell=original.getRow(r).getCell(c),cell=sheet.getCell(r-1,c-1);let value=originalCell.value;if(value&&typeof value==='object'&&'formula'in value)value=value.result??null;
   cell.values=[[value??null]];
   cell.format={font:{name:originalCell.font?.name||'Arial',size:originalCell.font?.size||10,bold:Boolean(originalCell.font?.bold),color:originalCell.font?.color?.argb?'#'+originalCell.font.color.argb.slice(-6):'#000000'},fill:originalCell.fill?.fgColor?.argb?'#'+originalCell.fill.fgColor.argb.slice(-6):'#FFFFFF',numberFormat:originalCell.numFmt||'General',wrapText:Boolean(originalCell.alignment?.wrapText),verticalAlignment:'center',horizontalAlignment:originalCell.alignment?.horizontal||'left'};
  }
 }
 const png=await preview.render({sheetName:name,range:'A2:'+String.fromCharCode(64+cols)+'10',format:'png',scale:1});await fs.writeFile(path.join(root,'outputs/psi-management-v2/preview-'+name+'.png'),new Uint8Array(await png.arrayBuffer()));
 console.log('Verified view',name);
}
