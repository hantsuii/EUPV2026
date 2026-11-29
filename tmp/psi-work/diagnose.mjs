import {chromium} from 'playwright';
const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage();
await page.goto('http://127.0.0.1:8766/modules/psi/psi-management.html');
await page.waitForFunction(()=>window.PSIApp);
console.log(await page.evaluate(async()=>{try{
 const catalog=await(await fetch('./reference-catalog.json')).json();
 const r=await PSIApp.buildWorkbook({month:'2026-11',unit:'件',baselineMode:'opening',demandMode:'add',countryMode:'location',rowMode:'blank'},catalog);return {bytes:r.bytes.length};
}catch(e){return e.stack;}}));await browser.close();
