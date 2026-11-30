import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire('C:/Users/nan2.shao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json'),{chromium}=require('playwright');
const root=path.resolve(import.meta.dirname,'..'),modules=JSON.parse((await fs.readFile(path.join(root,'modules.json'),'utf8')).replace(/^\uFEFF/,'')).modules;
const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage();let total=0;
try{
 for(const entry of modules){
  const file=path.resolve(root,entry.url),html=await fs.readFile(file,'utf8');
  for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)){
   const ref=m[1];if(/^(?:https?:|data:|mailto:|#)/.test(ref))continue;const target=path.resolve(path.dirname(file),ref.split('?')[0].split('#')[0]);
   if(!target.startsWith(root+path.sep))continue;await fs.access(target);total++;
  }
  const errors=[];const listener=e=>errors.push(e.message);page.on('pageerror',listener);
  await page.goto('http://127.0.0.1:8766/'+entry.url.replace(/^\.\//,''),{waitUntil:'load',timeout:60000});
  await page.waitForTimeout(300);page.off('pageerror',listener);assert.deepEqual(errors,[],entry.name+' startup errors');
  console.log('Opened',entry.name);
 }
 await page.goto('http://127.0.0.1:8766/index.html');await page.locator('#module-grid a').first().waitFor();assert.equal(await page.locator('#module-grid a').count(),modules.length);
 console.log('Portal smoke passed:',modules.length,'modules,',total,'local references; no missing files or startup errors.');
}finally{await browser.close();}
