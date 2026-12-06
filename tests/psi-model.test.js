const assert=require('node:assert/strict'),fs=require('node:fs');
const M=require('../modules/psi/psi-model.js'),X=require('../modules/shared/vendor/xlsx.full.min.js');
const wb=X.read(fs.readFileSync('templates/psi/sources/financial/Financial_202610.xlsb'),{type:'buffer'});
const info=M.financial(X.utils.sheet_to_json(wb.Sheets.October,{header:1,defval:null}),'2026-10',new Map(),'financial.xlsb');
assert.equal(info.summary.pvRows,662);assert.equal(info.summary.keptRows,541);assert.equal(info.summary.skuCount,325);
assert.ok(Math.abs(info.summary.totalMW-316.531078)<1e-8);
assert.deepEqual(info.summary.excluded,{'0':8,'In-Transit':18,'W73-法国':86,'PV20-香港':9});
assert.ok(!info.catalog.some(r=>r[0]==='FR'&&r[1]==='W73'));
assert.ok(info.rows.every(r=>typeof r[4]==='number'));assert.equal(info.summary.unmatchedSkuCount,325);
const excludedW73=M.financial([['CLASS','Destination Org','物料','MW'],['PV','W73-法国','IGNORED',9],['PV','W72-荷兰','KEPT',1]],'2026-10',new Map(),'test');
assert.equal(excludedW73.summary.excluded['W73-法国'],1);assert.equal(excludedW73.summary.keptRows,1);assert.equal(excludedW73.summary.totalMW,1);
const id=['NL','STORE-VHD-Bot','TCL','test','SKU1',450];
const data={financial:[[M.monthEnd('2026-10'),'NL','W72','SKU1',100,'test'],[M.monthEnd('2026-12'),'NL','W72','SKU1',50,'test']],
movements:[['IN',1,M.serial('2026-11-01'),'NL','W72','SKU1','入库',20,'已确认'],['TI',1,M.serial('2026-11-10'),'NL','W72','SKU1','调入',7,'已确认'],['TO',1,M.serial('2026-11-10'),'NL','W72','SKU1','调出',2,'已确认'],['OUT',1,M.serial('2026-11-30'),'NL','W72','SKU1','出库',30,'已确认'],['PENDING',1,M.serial('2026-11-20'),'NL','W72','SKU1','出库',999,'未确认']],
purchase:[['PO',1,M.serial('2026-12-01'),'NL','W72','SKU1',100,30,null,'有效']],
sales:[['SO',1,M.serial('2026-12-01'),'NL','W72','SKU1',80,30,null,'有效'],['JAN',1,M.serial('2027-01-01'),'NL','W72','SKU1',200,0,null,'有效']],
forecast:[[M.serial('2026-12-01'),'NL','W72','SKU1',100,.5,1.2]],
coverage:{movements:true,purchase:true,sales:true,forecast:true}};
let spec=M.spec([id],{month:'2026-11'}),result=M.calculate(spec,data),values=result.byCountry.get(M.key('NL','W72','SKU1')).values;
assert.equal(spec.countries.find(c=>c.region==='NL').rows[0][1],'STORE-VHD-Bot');
assert.equal(M.spec([id,['NL','W72','TCL','test','SKU1',450]],{month:'2026-11'}).countries.find(c=>c.region==='NL').rows.length,1);
assert.deepEqual(values[0].slice(0,5),[100,20,5,30,95]);
assert.deepEqual(values[1],[95,70,0,110,55,50,5]);assert.equal(values[2][0],50);assert.equal(values[2][4],-150);
data.financial.push([M.monthEnd('2026-11'),'NL','W72','SKU1',90,'Nov finance']);
result=M.calculate(spec,data);values=result.byCountry.get(M.key('NL','W72','SKU1')).values;
assert.equal(values[1][0],90);assert.equal(values[1][4],50);
data.financial.pop();result=M.calculate(spec,data);values=result.byCountry.get(M.key('NL','W72','SKU1')).values;
const history=[{month:'2026-11',identity:id,values:values[0]}];
const next={...data,financial:data.financial.filter(r=>r[0]!==M.monthEnd('2026-11')),movements:[['NEWIN',1,M.serial('2026-12-01'),'NL','W72','SKU1','入库',7,'已确认'],['NEWOUT',1,M.serial('2026-12-31'),'NL','W72','SKU1','出库',10,'已确认']],previousName:'Nov PSI'};
spec=M.spec([id],{month:'2026-12'},history);result=M.calculate(spec,next);values=result.byCountry.get(M.key('NL','W72','SKU1')).values;
assert.equal(spec.months.length,13);assert.equal(spec.reportIndex,1);assert.deepEqual(values[0],history[0].values);
assert.deepEqual(values[1].slice(0,5),[95,7,0,10,92]);assert.match(result.baselineStatus[0].source,/待财务/);
next.financial.push([M.monthEnd('2026-11'),'NL','W72','SKU1',90,'Nov finance']);result=M.calculate(spec,next);
assert.equal(result.byCountry.get(M.key('NL','W72','SKU1')).values[1][4],87);
assert.equal(result.carry.length,0);assert.deepEqual(result.byCountry.get(M.key('NL','W72','SKU1')).values[0].slice(0,5),history[0].values.slice(0,5));
assert.deepEqual(result.byCountry.get(M.key('NL','W72','SKU1')).values[0].slice(5),[90,5]);
next.financial.pop();result=M.calculate(M.spec([id],{month:'2026-12',allowCarry:false},history),next);
assert.equal(result.byCountry.get(M.key('NL','W72','SKU1')).values[1][0],0);
result=M.calculate(M.spec([id],{month:'2026-11'}),{financial:data.financial,coverage:{}});
assert.equal(result.byCountry.get(M.key('NL','W72','SKU1')).values[0][1],'待出入库数据');
const noDecember={...data,coverage:{...data.coverage,movements:false}};
result=M.calculate(M.spec([id],{month:'2026-12'},history),noDecember);
assert.equal(result.byCountry.get(M.key('NL','W72','SKU1')).values[1][1],'待出入库数据');
assert.deepEqual(M.IDENTITY,['Region','Stock location','Brand','Model','SKU NO.','Bins']);
assert.deepEqual(M.METRICS,['期初库存','Supply','Transfer','orders','计算月底库存','财务月底库存','差异']);
assert.match(M.formulas(6,0,0)[4],/G6\+H6\+I6-J6/);
assert.doesNotMatch(M.formulas(6,0,0)[0],/'财务库存'!\$C/);assert.match(M.formulas(6,0,0)[0],/,0\)\)\)$/);
assert.doesNotMatch(M.formulas(6,0,0)[1],/'出入库单据'!\$E/);
assert.match(M.formulas(6,1,0)[0],/K6/);assert.match(M.formulas(6,1,0)[0],/COUNTIFS\('财务库存'/);assert.match(M.formulas(6,1,0)[0],/SUMIFS\('财务库存'/);
assert.ok(M.formulas(6,0,0).every(f=>!f.includes('#REF!')));
assert.throws(()=>M.options({month:'2026-13'}));assert.throws(()=>M.financial([['CLASS','Destination Org','物料','MW'],['PV','Unknown','SKU',1]],'2026-10',new Map(),'x'));
console.log('PSI checks passed: real financial exclusions and MW controls, compact columns, monthly rollover, financial priority, missing inputs.');
