const assert=require('node:assert/strict');
const model=require('../modules/psi/psi-model.js');
const catalog=require('../modules/psi/reference-catalog.json');
const options={month:'2026-11',unit:'件',baselineMode:'opening',demandMode:'add',countryMode:'location',rowMode:'reference'};
const spec=model.spec(catalog,options);
assert.equal(spec.baseline,model.excelDate(new Date('2026-10-31T00:00:00Z')));
assert.equal(spec.months[2],model.excelDate(new Date('2027-01-01T00:00:00Z')));
assert.deepEqual(spec.countries.map(c=>c.suffix),['France','NL','Italy','UK','ES']);
for(const c of spec.countries){
 const populated=c.rows.filter(r=>r[6]);
 assert.equal(new Set(populated.map(r=>JSON.stringify([r[0],r[2],r[6]]))).size,populated.length);
 assert.ok(populated.every(r=>r[0]===c.suffix));
}
assert.ok(spec.countries.find(c=>c.suffix==='France').rows.every(r=>!r[6]));
assert.ok(spec.countries.find(c=>c.suffix==='Italy').rows.every(r=>!r[6]));
const current=model.formulas(6,0),future=model.formulas(6,1),last=model.formulas(15,11);
assert.equal(current.length,12);assert.equal(future.length,12);assert.equal(last.length,12);
assert.match(future[0],/R6/); // Dec opens from Nov's calculated closing.
assert.match(future[8],/SUM\(AA6:AB6\)/); // Full order quantity plus calculated forecast.
assert.match(future[7],/销售预测.*\$J\$6/);
assert.match(current[1],/已确认/);assert.match(current[2],/调入/);assert.match(current[2],/调出/);
assert.match(current[1],/"<"&EDATE/);assert.equal(current[3],'=IF($G6="","",0)');
assert.ok(!current[9].includes('MAX'));assert.ok(!future[9].includes('MAX'));
assert.match(current[11],/R6-S6/);
const all=[...current,...future,...last];assert.ok(all.every(f=>!f.includes('#REF!')));
assert.throws(()=>model.spec(catalog,{...options,demandMode:''}));
assert.throws(()=>model.spec(catalog,{...options,month:'2026-13'}));
assert.throws(()=>model.spec(catalog,{...options,baselineMode:'snapshot',baselineDate:'2026-10-31'}));
assert.throws(()=>model.spec(catalog,{...options,baselineMode:'snapshot',baselineDate:'2026-11-31'}));
const snapshot=model.spec(catalog,{...options,baselineMode:'snapshot',baselineDate:'2026-11-15'});
assert.equal(snapshot.baseline,model.excelDate(new Date('2026-11-15T00:00:00Z')));
assert.match(model.forecastFormula(6),/F6\*IF\(H6="",1,H6\)\*IF\(I6="",1,I6\)/);
assert.match(model.sourceRemainingFormula(6),/MAX\(0,H6-I6\)/);
assert.ok(!JSON.stringify(catalog).includes('shipment'));
console.log('PSI model checks passed; physical rows:',spec.countries.map(c=>[c.suffix,c.rows.filter(r=>r[6]).length]));
