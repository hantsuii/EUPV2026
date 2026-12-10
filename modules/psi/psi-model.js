(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PSIModel=factory();})(globalThis,function(){
'use strict';
const VERSION=2,START_ROW=6,CAPACITY=3000;
const IDENTITY=['Region','Stock location','Brand','Model','SKU NO.','Bins'];
const METRICS=['期初库存','Supply','Transfer','orders','计算月底库存','财务月底库存','差异'];
const SOURCES={
'财务库存':['库存日期','Region','Stock location','SKU','数量(MW)','来源'],
'出入库单据':['单据号','行号','确认日期','Region','Stock location','SKU','类型','数量(MW)','状态'],
'采购单详情':['PO号','行号','预计入库日期','Region','Stock location','SKU','采购数量(MW)','累计已入库(MW)','未入库(MW)','状态'],
'销售订单':['SO号','行号','计划出库日期','Region','Stock location','SKU','订单数量(MW)','累计已出库(MW)','未出库(MW)','状态'],
'销售预测':['预测月份','Region','Stock location','SKU','销售填报预测(MW)','实现概率','修正系数','算法预测(MW)'],
'期初承接':['基准日期','Region','Stock location','SKU','计算库存(MW)','来源文件','状态']};
const TYPES={financial:'财务库存',movements:'出入库单据',purchase:'采购单详情',sales:'销售订单',forecast:'销售预测'};
const COUNTRIES={FR:'France',NL:'NL',IT:'Italy',UK:'UK',ES:'ES',DE:'DE'};
const text=v=>v==null?'':String(v).trim(),normalized=v=>text(v).replace(/\s+/g,'').toLowerCase();
function country(v){v=text(v);for(const [pattern,code] of [[/法国|france|^fr$/i,'FR'],[/荷兰|netherlands?|^nl$/i,'NL'],[/意大利|italy|^it$/i,'IT'],[/英国|united\s*kingdom|^uk$/i,'UK'],[/西班牙|spain|^es$/i,'ES'],[/德国|germany|^de$/i,'DE']])if(pattern.test(v))return code;return '';}
function col(n){let s='';for(;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;}
function serial(v){if(v instanceof Date)return Math.round((Date.UTC(v.getUTCFullYear(),v.getUTCMonth(),v.getUTCDate())-Date.UTC(1899,11,30))/86400000);if(typeof v==='number')return v;const m=text(v).match(/^(\d{4})[-/](\d{1,2})(?:[-/](\d{1,2}))?/);if(!m)throw new Error('无效日期：'+v);return serial(new Date(Date.UTC(+m[1],+m[2]-1,+(m[3]||1))));}
const monthOf=v=>new Date((serial(v)-25569)*86400000).toISOString().slice(0,7);
function addMonth(month,n){const [y,m]=month.split('-').map(Number);return new Date(Date.UTC(y,m-1+n,1)).toISOString().slice(0,7);}
function monthEnd(month){const [y,m]=month.split('-').map(Number);return serial(new Date(Date.UTC(y,m,0)));}
function monthRange(start,end){const result=[];for(let month=start;month<=end;month=addMonth(month,1)){result.push(month);if(result.length>1200)throw new Error('月份范围无效');}return result;}
const key=(region,warehouse,sku)=>JSON.stringify([country(region)||text(region),text(sku).toUpperCase()]);
function number(v,label){if(typeof v!=='number'||!Number.isFinite(v))throw new Error(label+' 必须为数值');return v;}
function options(o){const valid=month=>/^\d{4}-(0[1-9]|1[0-2])$/.test(month)&&+month.slice(0,4)>=2000&&+month.slice(0,4)<=2100;if(!valid(o.month))throw new Error('请选择有效的开始月份');const endMonth=o.endMonth||addMonth(o.month,11);if(!valid(endMonth))throw new Error('请选择有效的结束月份');if(endMonth<o.month)throw new Error('结束月份不能早于开始月份');if(monthRange(o.month,endMonth).length>36)throw new Error('单次最多生成 36 个月');return {...o,endMonth,unit:'MW',allowCarry:o.allowCarry!==false};}
function financial(rows,month,lookup,source){
 const header=rows.findIndex(r=>r.some(v=>normalized(v)==='class')&&r.some(v=>normalized(v)==='destinationorg'));
 if(header<0)throw new Error('财务月份页缺少 CLASS / Destination Org');
 const h=rows[header],ix=name=>h.findIndex(v=>normalized(v)===normalized(name));
 const c=ix('CLASS'),dest=ix('Destination Org'),skuCol=ix('物料'),mw=ix('MW');
 if(skuCol<0||mw<0)throw new Error('财务月份页缺少 物料 / MW');
 const groups=new Map(),catalog=new Map(),excluded={},issues=[];let pvRows=0,keptRows=0,totalMW=0;
 for(let i=header+1;i<rows.length;i++){
  const r=rows[i];if(text(r[c]).toUpperCase()!=='PV')continue;pvRows++;
  const destination=text(r[dest]);
  if(!destination||destination==='0'||destination==='-'||/^in[- ]transit$/i.test(destination)||destination==='PV20-香港'||normalized(destination)===normalized('W73-法国')){const why=destination||'(空白)';excluded[why]=(excluded[why]||0)+1;continue;}
  const region=country(destination);if(!region)throw new Error('第 '+(i+1)+' 行 Destination Org 无法确定国家：'+destination);
  const warehouse=destination.match(/^W\d+/i)?.[0].toUpperCase()||destination,sku=text(r[skuCol]).toUpperCase();
  if(!sku)throw new Error('第 '+(i+1)+' 行 PV 缺 SKU');
  const quantity=number(r[mw],'第 '+(i+1)+' 行 MW');keptRows++;totalMW+=quantity;
  const k=key(region,warehouse,sku),mapped=lookup.get(sku);
  if(!groups.has(k))groups.set(k,[monthEnd(month),region,warehouse,sku,0,source]);groups.get(k)[4]+=quantity;
  catalog.set(k,[region,warehouse,mapped?.Brand||'',mapped?.Model||'未匹配',sku,mapped?.Bin||null]);
  if(!mapped||!mapped.Model||!mapped.Bin)issues.push({row:i+1,sku,destination,mw:quantity,reason:!mapped?'SKU 未匹配':'Model / Bin 缺失'});
 }
 if(!pvRows)throw new Error('所选月份页没有 CLASS=PV 的记录');
 return {rows:[...groups.values()],catalog:[...catalog.values()],summary:{month,pvRows,keptRows,excluded,totalMW,skuCount:new Set([...groups.values()].map(r=>r[3])).size,locationSkuCount:groups.size,unmatchedSkuCount:new Set(issues.map(r=>r.sku)).size},issues};
}
function sourceRemainingFormula(r){return '=IF(F'+r+'="","",IF(AND(ISNUMBER(G'+r+'),ISNUMBER(H'+r+')),MAX(0,G'+r+'-H'+r+'),"缺数量"))';}
function forecastFormula(r){return '=IF(D'+r+'="","",IF(AND(ISNUMBER(E'+r+'),OR(F'+r+'="",ISNUMBER(F'+r+')),OR(G'+r+'="",ISNUMBER(G'+r+'))),E'+r+'*IF(F'+r+'="",1,F'+r+')*IF(G'+r+'="",1,G'+r+'),"缺数量"))';}
const range=(sheet,c)=>"'"+sheet+"'!$"+c+"$6:$"+c+"$"+(CAPACITY+5);
function criteria(sheet,r,kind){const cs=kind==='financial'||kind==='forecast'||kind==='carry'?['B','D']:['D','F'];return range(sheet,cs[0])+',$A'+r+','+range(sheet,cs[1])+',$E'+r;}
function formulas(r,index,reportIndex,options={}){
 const base=7+index*7,c=Array.from({length:7},(_,i)=>col(base+i)),date=c[0]+'$4';
 const matched=when=>'COUNTIFS('+criteria('财务库存',r,'financial')+','+range('财务库存','A')+','+when+')';
 const fin=when=>'SUMIFS('+range('财务库存','E')+','+criteria('财务库存',r,'financial')+','+range('财务库存','A')+','+when+')';
 const carry='SUMIFS('+range('期初承接','E')+','+criteria('期初承接',r,'carry')+','+range('期初承接','A')+',EOMONTH('+date+',-1))';
 const hasCarry='COUNTIFS('+criteria('期初承接',r,'carry')+','+range('期初承接','A')+',EOMONTH('+date+',-1),'+range('期初承接','E')+',">=-1E+99")';
 const available=(name,param)=>name==='出入库单据'?"OR('参数'!$B$"+param+',COUNTIFS('+range(name,'C')+',">="&'+date+','+range(name,'C')+',"<"&EDATE('+date+',1))>0)':"OR('参数'!$B$"+param+',COUNTA('+range(name,name==='销售预测'?'D':'F')+')>0)';
 const movement=type=>'SUMIFS('+range('出入库单据','H')+','+criteria('出入库单据',r,'order')+','+range('出入库单据','C')+',">="&'+date+','+range('出入库单据','C')+',"<"&EDATE('+date+',1),'+range('出入库单据','G')+',"'+type+'",'+range('出入库单据','I')+',"已确认")';
 const future=name=>{const extra=range(name,'C')+',">="&'+date+','+range(name,'C')+',"<"&EDATE('+date+',1),'+range(name,'J')+',"有效"';return 'IF(COUNTIFS('+criteria(name,r,'order')+','+extra+','+range(name,'I')+',"缺数量")>0,"缺数量",SUMIFS('+range(name,'I')+','+criteria(name,r,'order')+','+extra+'))';};
 const extraFc=range('销售预测','A')+',">="&'+date+','+range('销售预测','A')+',"<"&EDATE('+date+',1)';
 const forecast='IF(COUNTIFS('+criteria('销售预测',r,'forecast')+','+extraFc+','+range('销售预测','H')+',"缺数量")>0,"缺数量",SUMIFS('+range('销售预测','H')+','+criteria('销售预测',r,'forecast')+','+extraFc+'))';
 const cutoffMonth=options.cutoffDate?monthOf(options.cutoffDate):'',period=options.cutoffDate?addMonth(options.month,index):'',actual=options.cutoffDate?period<cutoffMonth:index===reportIndex,split=options.cutoffDate&&period===cutoffMonth;
 const actualOrder='IF('+available('出入库单据',11)+','+movement('出库')+',"")',futureOrder='IF(AND('+available('销售订单',13)+','+available('销售预测',14)+'),IF(AND(ISNUMBER('+future('销售订单')+'),ISNUMBER('+forecast+')),'+future('销售订单')+'+'+forecast+',"缺需求数量"),"")';
 const order=actual?actualOrder:split?'IF(AND('+available('出入库单据',11)+','+available('销售订单',13)+','+available('销售预测',14)+'),'+movement('出库')+'+'+future('销售订单')+'+'+forecast+',"")':futureOrder;
 const openingActual=actual||split;
 const e=[
 openingActual?'IF('+matched('EOMONTH('+date+',-1)')+'>0,'+fin('EOMONTH('+date+',-1)')+",IF(AND('参数'!$B$9,"+hasCarry+'>0),'+carry+',0))':'IF('+matched('EOMONTH('+date+',-1)')+'>0,'+fin('EOMONTH('+date+',-1)')+','+col(base-7+4)+r+')',
 actual?'IF('+available('出入库单据',11)+','+movement('入库')+',"")':split?'IF(AND('+available('出入库单据',11)+','+available('采购单详情',12)+'),'+movement('入库')+'+'+future('采购单详情')+',"")':'IF('+available('采购单详情',12)+','+future('采购单详情')+',"")',
 openingActual?'IF('+available('出入库单据',11)+','+movement('调入')+'-'+movement('调出')+',"")':'0',
 order,
 'IF(COUNT('+c[0]+r+':'+c[3]+r+')=4,'+c[0]+r+'+'+c[1]+r+'+'+c[2]+r+'-'+c[3]+r+',"缺计算输入")',
 'IF('+matched('EOMONTH('+date+',0)')+'>0,'+fin('EOMONTH('+date+',0)')+',"未提供")',
 'IF(AND(ISNUMBER('+c[4]+r+'),ISNUMBER('+c[5]+r+')),'+c[4]+r+'-'+c[5]+r+',"待对账")'];
 return e.map(f=>'=IF($E'+r+'="","",'+f+')');
}
function spec(catalog,o,history=[]){
 o=options(o);const past=[...new Set(history.map(h=>h.month).filter(m=>m<o.month))].sort(),months=[...past,...monthRange(o.month,o.endMonth)];
 const groups=new Map(['FR','NL','IT','UK','ES'].map(k=>[k,[]])),seen=new Set();
 const compareText=(a,b)=>text(a).localeCompare(text(b),'en',{numeric:true,sensitivity:'base'}),compareCatalog=(a,b)=>compareText(b[2],a[2])||compareText(a[3],b[3])||compareText(a[5],b[5])||compareText(a[4],b[4]);
 for(const row of catalog){const region=country(row[0]);if(!region)throw new Error('目录国家无效');const k=key(region,row[1],row[4]);if(seen.has(k))continue;seen.add(k);if(!groups.has(region))groups.set(region,[]);groups.get(region).push(row);}
 for(const rows of groups.values())rows.sort(compareCatalog);
 const firstYear=+months[0].slice(0,4),countries=[...groups].map(([region,rows])=>({region,name:'PSI '+firstYear+'-'+(COUNTRIES[region]||region),rows:rows.length?rows:Array.from({length:10},()=>[region,'','','','','']),end:5+(rows.length||10)}));
 const unique=new Map();for(const row of catalog)unique.set(row[4],['ALL','ALL',row[2],row[3],row[4],row[5]]);const overviewRows=[...unique.values()].sort(compareCatalog);
 return {options:o,months,reportIndex:past.length,countries,overview:{name:'PSI '+firstYear+'-overview',overview:true,rows:overviewRows.length?overviewRows:Array.from({length:10},()=>['ALL','ALL','','','',''])},history,baseline:monthEnd(addMonth(o.month,-1)),year:firstYear};
}
function overviewFormula(r,column,countries){
 const c=col(column),refs=countries.map(s=>({sku:"'"+s.name+"'!$E$6:$E$"+s.end,v:"'"+s.name+"'!$"+c+'$6:$'+c+'$'+s.end}));
 const matches=refs.map(s=>'COUNTIFS('+s.sku+',$E'+r+')').join('+'),numeric=refs.map(s=>'COUNTIFS('+s.sku+',$E'+r+','+s.v+',">=0")+COUNTIFS('+s.sku+',$E'+r+','+s.v+'," <0")'.replace('" <0"','"<0"')).join('+'),sums=refs.map(s=>'SUMIFS('+s.v+','+s.sku+',$E'+r+')').join('+');
 return '=IF($E'+r+'="","",IF(('+matches+')=('+numeric+'),'+sums+',"缺明细输入"))';
}
function calculate(spec,data){
 const maps={},coverage=data.coverage||{};
 for(const name of Object.keys(TYPES)){maps[name]=new Map();for(const r of data[name]||[]){
  const finance=name==='financial',fc=name==='forecast',k=finance||fc?key(r[1],r[2],r[3]):key(r[3],r[4],r[5]),date=finance||fc?r[0]:r[2],period=finance?serial(date):monthOf(date),tag=name==='movements'?r[6]:'';
  if(name==='movements'&&r[8]!=='已确认')continue;if((name==='purchase'||name==='sales')&&r[9]!=='有效')continue;
  const qty=finance?r[4]:fc?number(r[4],'预测 MW')*(r[5]===''||r[5]==null?1:number(r[5],'预测概率'))*(r[6]===''||r[6]==null?1:number(r[6],'预测修正')):name==='movements'?r[7]:Math.max(0,number(r[6],'订单 MW')-number(r[7],'累计完成 MW'));
  number(qty,name+' MW');const id=JSON.stringify([period,k,tag]);maps[name].set(id,(maps[name].get(id)||0)+qty);
 }}
 const get=(name,period,k,tag='')=>maps[name].get(JSON.stringify([period,k,tag]));
 const history=new Map(spec.history.map(h=>[JSON.stringify([h.month,key(h.identity[0],h.identity[1],h.identity[4])]),h.values]));
 const byCountry=new Map(),carry=[],baselineStatus=[];
 for(const c of spec.countries)for(const identity of c.rows){if(!identity[4])continue;const k=key(identity[0],identity[1],identity[4]),values=[];let prior;
  for(let i=0;i<spec.months.length;i++){
   const month=spec.months[i];
   if(i<spec.reportIndex){const old=(history.get(JSON.stringify([month,k]))||['无历史记录','无历史记录','无历史记录','无历史记录','无历史记录','未提供','待对账']).slice();const actualFinance=get('financial',monthEnd(month),k);if(actualFinance!==undefined){old[5]=actualFinance;old[6]=typeof old[4]==='number'?old[4]-actualFinance:'待对账';}values.push(old);prior=old[4];continue;}
   let opening=prior,source='上月计算库存';
   if(i===spec.reportIndex){const fin=get('financial',spec.baseline,k);if(fin!==undefined){opening=fin;source='上月月底财务库存';}else if(spec.options.allowCarry&&typeof prior==='number'){opening=prior;source='暂用上月计算库存，待财务确认';carry.push([spec.baseline,identity[0],identity[1],identity[4],prior,data.previousName||'',source]);}else{opening=0;source='缺期初财务库存，按 0 计算';}baselineStatus.push({region:identity[0],warehouse:identity[1],sku:identity[4],source});}
   else if(i>spec.reportIndex){const fin=get('financial',monthEnd(addMonth(month,-1)),k);if(fin!==undefined){opening=fin;source='上月月底财务库存';}}
   const cutoffMonth=spec.options.cutoffDate?monthOf(spec.options.cutoffDate):'',current=spec.options.cutoffDate?cutoffMonth>month:i===spec.reportIndex,split=spec.options.cutoffDate&&cutoffMonth===month,available=name=>coverage[name]||(name==='movements'?(data.movements||[]).some(r=>monthOf(r[2])===month):Boolean(data[name]?.length));
   const supply=current?(available('movements')?(get('movements',month,k,'入库')||0):(spec.options.cutoffDate?'':'待出入库数据')):split?(available('movements')&&available('purchase')?(get('movements',month,k,'入库')||0)+(get('purchase',month,k)||0):(spec.options.cutoffDate?'':'待出入库数据')):(available('purchase')?(get('purchase',month,k)||0):(spec.options.cutoffDate?'':'待采购数据'));
   const transfer=current||split?(available('movements')?(get('movements',month,k,'调入')||0)-(get('movements',month,k,'调出')||0):(spec.options.cutoffDate?'':'待出入库数据')):0;
   const orders=current?(available('movements')?(get('movements',month,k,'出库')||0):(spec.options.cutoffDate?'':'待出入库数据')):split?(available('movements')&&available('sales')&&available('forecast')?(get('movements',month,k,'出库')||0)+(get('sales',month,k)||0)+(get('forecast',month,k)||0):(spec.options.cutoffDate?'':'待出入库数据')):(available('sales')&&available('forecast')?(get('sales',month,k)||0)+(get('forecast',month,k)||0):(spec.options.cutoffDate?'':'待销售或预测数据'));
   const closing=[opening,supply,transfer,orders].every(v=>typeof v==='number')?opening+supply+transfer-orders:'缺计算输入',finance=get('financial',monthEnd(month),k)??'未提供',diff=typeof closing==='number'&&typeof finance==='number'?closing-finance:'待对账';
   values.push([opening,supply,transfer,orders,closing,finance,diff]);prior=closing;
  }byCountry.set(k,{identity,values});
 }
 const overview=new Map();for(const row of spec.overview.rows){if(!row[4])continue;const details=[...byCountry.values()].filter(v=>v.identity[4]===row[4]);overview.set(row[4],spec.months.map((_,i)=>METRICS.map((_,j)=>details.every(d=>typeof d.values[i][j]==='number')?details.reduce((a,d)=>a+d.values[i][j],0):'缺明细输入')));}
 return {byCountry,overview,carry,baselineStatus};
}
return {VERSION,START_ROW,CAPACITY,IDENTITY,METRICS,SOURCES,TYPES,COUNTRIES,text,normalized,country,key,col,serial,excelDate:serial,monthOf,addMonth,monthEnd,monthRange,options,financial,spec,formulas,sourceRemainingFormula,forecastFormula,overviewFormula,calculate};
});
