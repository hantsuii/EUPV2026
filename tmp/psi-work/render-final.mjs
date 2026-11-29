import fs from 'node:fs/promises';
import path from 'node:path';
import {Workbook} from '@oai/artifact-tool';
const root=path.resolve(import.meta.dirname,'../..'),out=path.join(root,'outputs/psi-management');
// Formula behavior is checked in native Excel. Render its cached values with exact saved cell styles,
// avoiding a second full-workbook calculation by the preview engine.
const snapshots=JSON.parse(await fs.readFile(path.join(import.meta.dirname,'final-preview.json'),'utf8'));
const wb=Workbook.create();
for(const snapshot of snapshots){
 const name=snapshot.name,suffix=name.split('-').at(-1),sheet=wb.worksheets.add(name);
 sheet.showGridLines=false;sheet.getRange('A2:T10').values=snapshot.values;
 for(let c=0;c<20;c++)sheet.getRange(`${String.fromCharCode(65+c)}2`).format.columnWidth=snapshot.widths[c];
 for(let r=0;r<9;r++){
  sheet.getRange(`A${r+2}:T${r+2}`).format.rowHeight=snapshot.heights[r];
  for(let c=0;c<20;c++)sheet.getCell(r+1,c).format=snapshot.styles[r][c];
 }
 const preview=await wb.render({sheetName:name,range:'A2:T10',scale:1,format:'png'});
 await fs.writeFile(path.join(out,'final-'+suffix+'.png'),new Uint8Array(await preview.arrayBuffer()));
 console.log('Rendered',name);
}
