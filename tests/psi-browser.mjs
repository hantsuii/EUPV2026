import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const runtime=createRequire('C:/Users/nan2.shao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json');
const {chromium}=runtime('playwright');
const root=path.resolve(import.meta.dirname,'..'),scratch=path.resolve(root,'../.artifact-work/psi-v2'),out=path.join(root,'outputs/psi-management-v2');await fs.mkdir(scratch,{recursive:true});await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1440,height:1050},acceptDownloads:true});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('Page error:',e.message);});page.on('console',m=>{if(m.type()==='error')console.log('Console error:',m.text());});
try{
 await page.goto('http://127.0.0.1:8766/modules/psi/psi-management.html');await page.waitForFunction(()=>!document.getElementById('generateBtn').disabled||document.getElementById('status').classList.contains('error'));
 if(await page.locator('#generateBtn').isDisabled())throw new Error(await page.locator('#status').innerText());
 await page.locator('#month').fill('2026-11');await page.locator('#financeMonth').fill('2026-10');
 await page.waitForFunction(()=>document.getElementById('financialSummary').textContent.includes('534.379213'));
 console.log(await page.locator('#financialSummary').innerText());
 const [download]=await Promise.all([page.waitForEvent('download',{timeout:60000}),page.locator('#generateBtn').click()]);await download.saveAs(path.join(out,'PSI_202611_财务基准.xlsx'));
 if((await page.locator('#status').innerText()).includes('失败'))throw new Error(await page.locator('#status').innerText());
 await page.screenshot({path:path.join(out,'module-desktop.png'),fullPage:true});
 const fixtures=await page.evaluate(async()=>{
  const M=PSIModel,identity=['NL','W72','TCL','Test model','TEST-SKU',450];
  const data={financial:[[M.monthEnd('2026-10'),'NL','W72','TEST-SKU',100,'finance'],[M.monthEnd('2026-12'),'NL','W72','TEST-SKU',50,'finance']],movements:[['IN',1,M.serial('2026-11-01'),'NL','W72','TEST-SKU','入库',20,'已确认'],['TI',1,M.serial('2026-11-10'),'NL','W72','TEST-SKU','调入',7,'已确认'],['TO',1,M.serial('2026-11-12'),'NL','W72','TEST-SKU','调出',2,'已确认'],['OUT',1,M.serial('2026-11-30'),'NL','W72','TEST-SKU','出库',30,'已确认']],purchase:[['PO',1,M.serial('2026-12-01'),'NL','W72','TEST-SKU',100,30,null,'有效']],sales:[['SO',1,M.serial('2026-12-01'),'NL','W72','TEST-SKU',80,30,null,'有效'],['JAN',1,M.serial('2027-01-01'),'NL','W72','TEST-SKU',200,0,null,'有效']],forecast:[[M.serial('2026-12-01'),'NL','W72','TEST-SKU',100,.5,1.2]],coverage:{movements:true,purchase:true,sales:true,forecast:true}};
  const nov=await PSIApp.buildWorkbook({month:'2026-11'},data,[identity]);const old=PSIApp.previous(XLSX.read(nov.bytes,{type:'array',cellDates:false}),'2026-12','November.xlsx');
  const next={...old.sources,movements:[['DECIN',1,M.serial('2026-12-01'),'NL','W72','TEST-SKU','入库',7,'已确认'],['DECOUT',1,M.serial('2026-12-31'),'NL','W72','TEST-SKU','出库',10,'已确认']]};
  const dec=await PSIApp.buildWorkbook({month:'2026-12'},next,old.catalog,old.history);
  const values=dec.result.byCountry.get(M.key('NL','W72','TEST-SKU')).values;
  if(values[0][4]!==95||values[1][4]!==92||dec.spec.months.length!==13)throw new Error('Month continuation failed '+JSON.stringify({values:values.slice(0,2),history:old.history,coverage:next.coverage,months:dec.spec.months.slice(0,2)}));
  const incoming=new ExcelJS.Workbook(),s=incoming.addWorksheet('出入库单据');s.getRow(5).values=M.SOURCES['出入库单据'];s.addRow(next.movements[0]);s.addRow(next.movements[1]);
  // Native folder handles are replaced with a deterministic in-memory directory to verify writes.
  const files=new Map();const directory=prefix=>({getDirectoryHandle:async name=>directory(prefix+name+'/'),getFileHandle:async(name,{create}={})=>{const p=prefix+name;if(!create&&!files.has(p))throw Object.assign(new Error('missing'),{name:'NotFoundError'});return {createWritable:async()=>({write:async data=>files.set(p,data.length),close:async()=>{}})};}});
  const a=await PSIApp.writeFile(directory(''),['history','PSI_202612.xlsx'],dec.bytes,true);const b=await PSIApp.writeFile(directory(''),['history','PSI_202612.xlsx'],dec.bytes,true);
  return {nov:Array.from(nov.bytes),dec:Array.from(dec.bytes),incoming:Array.from(await incoming.xlsx.writeBuffer()),folder:[a,b],baseline:dec.result.baselineStatus[0].source};
 });
 await fs.writeFile(path.join(scratch,'November.xlsx'),new Uint8Array(fixtures.nov));await fs.writeFile(path.join(scratch,'December.xlsx'),new Uint8Array(fixtures.dec));await fs.writeFile(path.join(scratch,'December-movements.xlsx'),new Uint8Array(fixtures.incoming));
 assert.deepEqual(fixtures.folder,['PSI_202612.xlsx','PSI_202612_v2.xlsx']);assert.match(fixtures.baseline,/待财务/);
 await page.locator('#month').fill('2026-12');await page.locator('#file-previous').setInputFiles(path.join(scratch,'November.xlsx'));await page.locator('#file-movements').setInputFiles(path.join(scratch,'December-movements.xlsx'));
 const [continued]=await Promise.all([page.waitForEvent('download',{timeout:60000}),page.locator('#generateBtn').click()]);await continued.saveAs(path.join(scratch,'December-ui.xlsx'));
 const message=await page.locator('#status').innerText();assert.match(message,/保留 1 个历史月份/);assert.match(message,/待财务确认/);console.log(message);
 await page.getByRole('button',{name:'EN',exact:true}).click();assert.equal(await page.title(),'PSI Management');await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(out,'module-mobile.png'),fullPage:true});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);console.log('Browser passed: real XLSB, shared SKU mapping, downloaded PSI, history preservation, December-only input, provisional opening, safe folder versions, bilingual and mobile.');
}finally{await browser.close();}
