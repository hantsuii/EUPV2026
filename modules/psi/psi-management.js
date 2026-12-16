import {buildSkuLookup} from '../stock/stock-analysis-js.js';
const M=window.PSIModel,$=id=>document.getElementById(id);
const BASE='../../templates/psi/';
let registry,lookup,lastResult,folderHandle,downloadURL,financePreview;
let stockTemplateBytes,warehouseMapBytes,warehouseCountryMap=new Map(),removedListBytes;
const selected={},statusEl=$('status'),L=(zh,en)=>window.appI18n?.language==='en'?en:zh;
let lastStatus={message:'正在加载模板及 SKU 映射…',english:'Loading templates and SKU mapping…',error:false};
function status(message,error=false,english=message){lastStatus={message,english,error};statusEl.textContent=L(message,english);statusEl.classList.toggle('error',error);}
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rows=(wb,name)=>{const sheet=wb.Sheets[name],range=XLSX.utils.decode_range(sheet['!ref']||'A1');range.s={r:0,c:0};return XLSX.utils.sheet_to_json(sheet,{header:1,raw:true,defval:null,range});};
async function bytesAt(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw new Error('文件读取失败：'+url);return new Uint8Array(await r.arrayBuffer());}
// Keep Excel date serials numeric: local-midnight Date conversion can shift a month boundary in Paris.
const read=bytes=>{const wb=XLSX.read(bytes,{type:'array',cellDates:false});for(const sheet of Object.values(wb.Sheets)){const range=XLSX.utils.decode_range(sheet['!ref']||'A1');for(const address of Object.keys(sheet)){if(address[0]==='!')continue;const cell=XLSX.utils.decode_cell(address);range.s.r=Math.min(range.s.r,cell.r);range.s.c=Math.min(range.s.c,cell.c);range.e.r=Math.max(range.e.r,cell.r);range.e.c=Math.max(range.e.c,cell.c);}sheet['!ref']=XLSX.utils.encode_range(range);}return wb;};
function selectFinancialSheet(wb,month){
 const english=['Jan','Feb','Mar','Apr','May','Jun','July','August','September','October','November','December'];
 const n=+month.slice(5),aliases=[month,month.replace('-',''),english[n-1],english[n-1].slice(0,3),n+'月'];
 const name=wb.SheetNames.find(s=>aliases.some(a=>s.trim().toLowerCase()===a.toLowerCase()));
 if(!name)throw new Error('财务文件没有 '+month+' 对应月份页；可用：'+wb.SheetNames.filter(s=>/Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d月/i.test(s)).join('、'));
 return name;
}
function amount(value,unit,sku,label){
 if(typeof value!=='number'||!Number.isFinite(value))throw new Error(label+' 缺少数值');
 if(unit==='MW')return value;
 if(unit==='件'&&value===0)return 0;
 const bin=lookup.get(String(sku).toUpperCase())?.Bin;
 if(unit==='件'&&bin)return value*bin/1e6;
 throw new Error(label+' 无法确定 MW 或件数换算系数：'+sku);
}
function parseWarehouseMap(bytes){
 const wb=read(bytes),data=rows(wb,wb.SheetNames[0]),header=data.findIndex(r=>r.some(v=>M.normalized(v)==='warehousename'));
 if(header<0)throw new Error('特殊仓库归属表缺少 Warehouse Name 表头');
 const h=data[header],wh=h.findIndex(v=>M.normalized(v)==='warehousename'),region=h.findIndex(v=>['region','country','国家'].includes(M.normalized(v)));
 if(region<0)throw new Error('特殊仓库归属表缺少 Region 表头');
 const map=new Map();
 for(const r of data.slice(header+1)){const name=M.text(r[wh]),code=M.country(r[region]);if(name&&code)map.set(M.normalized(name),code);}
 return map;
}
async function loadWarehouseMap(){
 if(folderHandle){
  try{const handle=await folderHandle.getFileHandle(registry.warehouseCountryMap),file=await handle.getFile();warehouseMapBytes=new Uint8Array(await file.arrayBuffer());}
  catch(e){if(e.name!=='NotFoundError')throw e;await writeFile(folderHandle,[registry.warehouseCountryMap],warehouseMapBytes);}
 }
 warehouseCountryMap=parseWarehouseMap(warehouseMapBytes);return warehouseCountryMap;
}
function rawMovements(wb,warehouseMap){
 let data,sheetName,at=-1;
 for(const name of wb.SheetNames){const candidate=rows(wb,name),found=candidate.findIndex(r=>r.some(v=>M.normalized(v)==='sourcetype')&&r.some(v=>M.normalized(v)==='salesorganization'));if(found>=0){data=candidate;sheetName=name;at=found;break;}}
 if(at<0)throw new Error('库存移动表缺少 Source type / Sales Organization 表头');
 const h=data[at],find=(...names)=>h.findIndex(v=>names.some(n=>M.normalized(v)===M.normalized(n))),required=(...names)=>{const ix=find(...names);if(ix<0)throw new Error(sheetName+' 缺少 '+names[0]);return ix;};
 const source=required('Source type'),business=required('Business type'),sales=required('Sales Organization'),warehouse=required('Warehouse Name'),skuCol=required('SKU No'),model=required('Product Model'),category=required('Category'),qty=required('Quantity'),unit=required('Unit'),date=required('Posting Date'),document=find('Document'),sourceOrder=find('Source Order Number');
 const ignoredSales=new Set(['china','businessplanningdepartment']),ignoredSources=new Set(['purchaseorder','purchasereturnorder']),includedSources=new Set(['deliverynotice','dnreturnform','transferringorderno.','write-offorder','surplusorder']),supplyBusinesses=new Set(['purchasetransfer(in)','采购调拨（跨法人）入库']);
 const result=[],catalog=new Map(),issues=[],stats={inputRows:0,keptRows:0,filteredSales:0,filteredSource:0,filteredArrival:0};
 for(let i=at+1;i<data.length;i++){
  const r=data[i];if(!r.some(v=>v!=null&&v!==''))continue;stats.inputRows++;
  const salesName=M.text(r[sales]),sourceName=M.text(r[source]),businessName=M.text(r[business]),warehouseName=M.text(r[warehouse]),categoryName=M.text(r[category]);
  if(['hp','ess'].includes(M.normalized(categoryName))){stats.filteredCategory=(stats.filteredCategory||0)+1;continue;}
  if(ignoredSales.has(M.normalized(salesName))){stats.filteredSales++;continue;}
  if(ignoredSources.has(M.normalized(sourceName))||!includedSources.has(M.normalized(sourceName))){stats.filteredSource++;continue;}
  if(/arrival\s*plan/i.test(warehouseName)){stats.filteredArrival++;continue;}
  if(M.normalized(warehouseName)==='sptnoffstoreintransitwh'){stats.filteredTransit=(stats.filteredTransit||0)+1;continue;}
  if(M.normalized(businessName)==='purchasetransfer(out)')continue;
  const region=M.country(salesName)||warehouseMap.get(M.normalized(warehouseName));
  if(!region)throw new Error(sheetName+' 第 '+(i+1)+' 行无法确定国家：Sales Organization='+salesName+'，Warehouse Name='+warehouseName+'。请更新 '+registry.warehouseCountryMap);
  const sku=M.text(r[skuCol]).toUpperCase();if(!sku||!warehouseName)throw new Error(sheetName+' 第 '+(i+1)+' 行缺少 SKU 或 Warehouse Name');
  const rawQty=r[qty];if(typeof rawQty!=='number'||!Number.isFinite(rawQty))throw new Error(sheetName+' 第 '+(i+1)+' 行 Quantity 缺少数值');if(rawQty===0)continue;
  const sourceKey=M.normalized(sourceName),businessKey=M.normalized(businessName);let kind;
  if(sourceKey==='deliverynotice')kind='出库';
  else if(sourceKey==='dnreturnform'||supplyBusinesses.has(businessKey))kind='入库';
  else kind=rawQty>0?'调入':'调出';
  const unitName=M.text(r[unit]).toUpperCase();
  let quantity;
  try{quantity=amount(Math.abs(rawQty),unitName==='PC'||unitName==='EA'?'件':unitName,sku,sheetName+' 第 '+(i+1)+' 行 Quantity');}
  catch(error){issues.push({source:sheetName,row:i+1,sku,region,warehouse:warehouseName,quantity:rawQty,unit:unitName,reason:error.message});continue;}
  const id=M.text(document>=0?r[document]:null)||M.text(sourceOrder>=0?r[sourceOrder]:null)||'MOVEMENT';
  result.push([id,i+1,M.serial(r[date]),region,warehouseName,sku,kind,quantity,'已确认']);
  const mapped=lookup.get(sku);catalog.set(M.key(region,warehouseName,sku),[region,warehouseName,mapped?.Brand||'',mapped?.Model||M.text(r[model])||'未匹配',sku,mapped?.Bin||null]);stats.keptRows++;
 }
 return {rows:result,catalog:[...catalog.values()],issues,stats};
}
function isRawMovementWorkbook(wb){return wb.SheetNames.some(name=>rows(wb,name).some(r=>r.some(v=>M.normalized(v)==='sourcetype')&&r.some(v=>M.normalized(v)==='salesorganization')));}
function rawPurchaseOrders(wb,pending=[]){
 const headName=wb.SheetNames.find(name=>{const h=rows(wb,name)[0]||[];return h.some(v=>M.normalized(v)==='purchaseordernumber')&&h.some(v=>M.normalized(v)==='estimatedtimeofarrival')&&h.some(v=>M.normalized(v)==='purchasetype');});
 const lineName=wb.SheetNames.find(name=>{const h=rows(wb,name)[0]||[];return h.some(v=>M.normalized(v)==='purchaseordernumber')&&h.some(v=>M.normalized(v)==='productcode')&&h.some(v=>M.normalized(v)==='storagespace');});
 if(!headName||!lineName)return null;
 const head=rows(wb,headName),lines=rows(wb,lineName),hh=head[0],lh=lines[0],hi=(h,...a)=>h.findIndex(v=>a.some(x=>M.normalized(v)===M.normalized(x)));
 const hp={id:hi(hh,'Purchase order Number'),type:hi(hh,'Purchase Type'),category:hi(hh,'Category'),state:hi(hh,'Status'),approval:hi(hh,'Note'),date:hi(hh,'Estimated time of arrival')};
 const lp={id:hi(lh,'Purchase order Number'),line:hi(lh,'NO.'),sku:hi(lh,'Product Code'),qty:hi(lh,'Qty'),unit:hi(lh,'Unit'),warehouse:hi(lh,'Storage Space')};
 const required=(map,label)=>{for(const [key,index] of Object.entries(map))if(index<0)throw new Error(label+' 缺少 '+key+' 字段');};
 required(hp,headName);required(lp,lineName);
 const byId=new Map();for(const r of head.slice(1)){const id=M.text(r[hp.id]);if(id)byId.set(id,r);}
 const result=[];
 for(let i=1;i<lines.length;i++){
  const r=lines[i],id=M.text(r[lp.id]);if(!id)continue;const h=byId.get(id);if(!h)continue;
  if(M.normalized(h[hp.type])!=='internal'||M.normalized(h[hp.category])!=='pv'||M.normalized(h[hp.state])!=='intransit'||M.normalized(h[hp.approval])!=='approved')continue;
  const sku=M.text(r[lp.sku]).toUpperCase(),warehouse=M.text(r[lp.warehouse]);if(!sku||!warehouse)continue;
  const region=({pvlfr024:'FR',pvlfr025:'IT',pvlfr026:'ES',pvlfr027:'UK',pvlfr028:'NL'})[M.normalized(warehouse)];if(!region)throw new Error(lineName+' 第 '+(i+1)+' 行 Storage Space 无法识别国家：'+warehouse);
  const qty=r[lp.qty];if(typeof qty!=='number'||!Number.isFinite(qty))throw new Error(lineName+' 第 '+(i+1)+' 行 Qty 缺少数值');
  const unit=M.normalized(r[lp.unit])==='pc'||M.normalized(r[lp.unit])==='ea'?'件':M.text(r[lp.unit]).toUpperCase();
  let mw;
  try{mw=amount(qty,unit,sku,lineName+' 第 '+(i+1)+' 行 Qty');}
  catch(error){pending.push({source:lineName,row:i+1,document:id,line:M.text(r[lp.line]),sku,region,warehouse,quantity:qty,unit,reason:error.message,status:'待处理'});continue;}
  result.push([id,M.serial(r[lp.line]),M.serial(h[hp.date]),region,warehouse,sku,mw,0,null,'有效']);
 }
 return result;
}
function isRawPurchaseOrderWorkbook(wb){return wb.SheetNames.some(name=>{const h=rows(wb,name)[0]||[];return h.some(v=>M.normalized(v)==='purchaseordernumber')&&h.some(v=>M.normalized(v)==='estimatedtimeofarrival')&&h.some(v=>M.normalized(v)==='purchasetype');})&&wb.SheetNames.some(name=>{const h=rows(wb,name)[0]||[];return h.some(v=>M.normalized(v)==='purchaseordernumber')&&h.some(v=>M.normalized(v)==='productcode')&&h.some(v=>M.normalized(v)==='storagespace');});}
function parseRemovedRows(data){
 const at=data.findIndex(r=>r.some(v=>['sku','sku no.','skuno','物料'].includes(M.normalized(v))));
 if(at<0)throw new Error('Removed List 缺少 SKU 表头');
 const h=data[at],find=(...a)=>h.findIndex(v=>a.some(x=>M.normalized(v)===M.normalized(x))),skuCol=find('SKU','SKU NO.','SKU NO','物料'),modelCol=find('Model','Product Model','型号'),reasonCol=find('Reason','原因','备注'),dateCol=find('Updated','更新日期','日期');
 const items=[],seen=new Set();
 for(const r of data.slice(at+1)){const sku=M.text(r[skuCol]).toUpperCase();if(!sku||seen.has(sku))continue;seen.add(sku);items.push({sku,model:M.text(modelCol>=0?r[modelCol]:null)||lookup.get(sku)?.Model||'未匹配',reason:M.text(reasonCol>=0?r[reasonCol]:null),updated:M.text(dateCol>=0?r[dateCol]:null)});}
 return items;
}
function parseRemovedList(bytes,name='Removed List'){
 const wb=name.toLowerCase().endsWith('.csv')?XLSX.read(new TextDecoder().decode(bytes),{type:'string'}):read(bytes);
 return parseRemovedRows(rows(wb,wb.SheetNames[0]));
}
function filterEmptyCatalog(data,catalog,history){
 const active=new Set(),mark=(rows,index,quantityIndex)=>{for(const row of rows||[]){const quantity=Number(row[quantityIndex]);if(Number.isFinite(quantity)&&quantity!==0)active.add(M.text(row[index]).toUpperCase());}};
 mark(data.financial,3,4);mark(data.movements,5,7);mark(data.purchase,5,8);mark(data.sales,5,8);mark(data.forecast,3,7);
 for(const item of history||[])if((item.values||[]).some(v=>typeof v==='number'&&v!==0))active.add(M.text(item.identity[4]).toUpperCase());
 return catalog.filter(r=>active.has(M.text(r[4]).toUpperCase()));
}
function filterRemoved(data,catalog,history,removed){
 const blocked=new Set(removed.map(r=>r.sku));
 const skuAt={financial:3,movements:5,purchase:5,sales:5,forecast:3};
 for(const type of Object.keys(skuAt))data[type]=(data[type]||[]).filter(r=>!blocked.has(M.text(r[skuAt[type]]).toUpperCase()));
 return {data,catalog:catalog.filter(r=>!blocked.has(M.text(r[4]).toUpperCase())),history:history.filter(r=>!blocked.has(M.text(r.identity[4]).toUpperCase()))};
}
function standard(wb,type){
 if(type==='movements'&&isRawMovementWorkbook(wb))return rawMovements(wb,warehouseCountryMap).rows;
 if(type==='purchase'&&isRawPurchaseOrderWorkbook(wb))return rawPurchaseOrders(wb);
 const name=M.TYPES[type],sheet=wb.Sheets[name]?name:wb.SheetNames[0],data=rows(wb,sheet);
 const at=data.findIndex(r=>r.some(v=>/^(sku|skuno\.?|物料)$/i.test(M.normalized(v))));
 if(at<0)throw new Error(sheet+' 缺少 SKU 表头，请使用 PSI 标准输入页');
 const h=data[at],find=(...aliases)=>h.findIndex(v=>aliases.some(a=>M.normalized(v)===M.normalized(a)));
 const get=(r,...a)=>r[find(...a)],skuIndex=find('SKU','SKU NO.','SKU NO','物料');
 const regionIndex=find('库存国家','Region','Country'),wh=find('Stock location','仓库','Warehouse Name'),unitIndex=find('单位','Unit');
 if(regionIndex<0||wh<0)throw new Error(sheet+' 缺 Region / Stock location');
 const result=[],duplicates=new Map();
 for(let i=at+1;i<data.length;i++){
  const r=data[i],sku=M.text(r[skuIndex]).toUpperCase();if(!sku)continue;
  const region=M.country(r[regionIndex]),warehouse=M.text(r[wh]);if(!region||!warehouse)throw new Error(sheet+' 第 '+(i+1)+' 行国家或仓库缺失');
  const qty=(aliases)=>{const ix=find(...aliases);if(ix<0)throw new Error(sheet+' 缺少 '+aliases[0]);const unit=M.text(r[unitIndex])||(/MW/i.test(h[ix])?'MW':'');return amount(r[ix],unit,sku,sheet+' 第 '+(i+1)+' 行 '+aliases[0]);};
  let row;
  if(type==='financial')row=[M.serial(get(r,'库存日期','Date')),region,warehouse,sku,qty(['数量(MW)','数量']),get(r,'来源')||'上月 PSI'];
  else if(type==='forecast'){
   const probability=get(r,'实现概率','实现概率（可选）')??'',correction=get(r,'修正系数','修正系数（可选）')??'';
   if(probability!==''&&(typeof probability!=='number'||probability<0||probability>1))throw new Error('实现概率须在 0–1');
   if(correction!==''&&(typeof correction!=='number'||correction<0))throw new Error('修正系数须为非负数');
   row=[M.serial(get(r,'预测月份','Month')),region,warehouse,sku,qty(['销售填报预测(MW)','销售填报预测','预测数量']),probability,correction];
  }else{
   const id=M.text(get(r,type==='purchase'?'PO号':type==='sales'?'SO号':'单据号')),line=get(r,'行号');
   if(!id||line==null)throw new Error(sheet+' 第 '+(i+1)+' 行缺少单据号或行号');
   const date=M.serial(get(r,type==='purchase'?'预计入库日期':type==='sales'?'计划出库日期':'确认日期'));
   if(type==='movements'){
    const kind=M.text(get(r,'类型')),state=M.text(get(r,'状态'));if(!['入库','出库','调入','调出'].includes(kind)||!['已确认','未确认','取消'].includes(state))throw new Error('出入库类型或状态无效');
    row=[id,line,date,region,warehouse,sku,kind,qty(['数量(MW)','数量']),state];
   }else row=[id,line,date,region,warehouse,sku,qty([type==='purchase'?'采购数量(MW)':'订单数量(MW)',type==='purchase'?'采购数量':'订单数量']),qty([type==='purchase'?'累计已入库(MW)':'累计已出库(MW)',type==='purchase'?'累计已入库数量':'累计已出库数量']),null,M.text(get(r,'状态'))];
   const k=JSON.stringify([id,line]);if(duplicates.has(k)){if(JSON.stringify(duplicates.get(k))!==JSON.stringify(row))throw new Error(sheet+' 同一单据行存在冲突：'+id+'/'+line);continue;}duplicates.set(k,row);
  }result.push(row);
 }
 return result;
}
function previous(wb,activeMonth,fileName){
 const catalog=[],history=[],sources={coverage:{},previousName:fileName};
 const param=wb.Sheets['参数']?rows(wb,'参数'):[];
 const unit=param[4]?.[1]||'MW';
 const report=param[6]?.[1];if(report&&M.monthOf(report)>activeMonth)throw new Error('上月 PSI 的报告月份晚于本次月份');
 for(const [type,name] of Object.entries(M.TYPES))sources[type]=wb.Sheets[name]?standard(wb,type):[];
 for(const name of wb.SheetNames.filter(n=>/^PSI \d{4}-/.test(n)&&!n.endsWith('overview'))){
  const sheet=rows(wb,name),h=sheet[4]||[],ix=label=>h.findIndex(v=>M.normalized(v)===M.normalized(label));
  const skuCol=ix('SKU NO.'),warehouse=ix('Stock location'),region=ix('Region');if(skuCol<0||warehouse<0)throw new Error('无法识别上月 PSI 的目录列');
  const old=ix('库存国家')>=0,periods=[];
  for(let c=0;c<h.length;c++)if(h[c]==='期初库存'){const date=sheet[3]?.[c];if(date)periods.push({month:M.monthOf(date),start:c});}
  for(let r=5;r<sheet.length;r++){
   const item=sheet[r],sku=M.text(item[skuCol]);if(!sku)continue;
   const regionCode=M.country(old?item[ix('库存国家')]:item[region])||M.country(name.split('-').at(-1));
   const identity=[regionCode,M.text(item[warehouse]),M.text(item[ix('Brand')]),M.text(item[ix('Model')]),sku.toUpperCase(),item[ix('Bins')]||lookup.get(sku)?.Bin||null];
   catalog.push(identity);
   for(const period of periods.filter(p=>p.month<activeMonth)){
    let values;
    if(!old)values=item.slice(period.start,period.start+7);
    else{
     const base=period.start,oldSupply=item[base+4],transfer=item[base+2];
     values=[item[base],typeof oldSupply==='number'&&typeof transfer==='number'?oldSupply-transfer:oldSupply,transfer,item[base+8],item[base+9],item[base+10],item[base+11]];
    }
    values=values.map(v=>typeof v==='number'?amount(v,unit,sku,'上月 PSI'):v??'无历史记录');
    history.push({month:period.month,identity,values});
   }
  }
 }
 if(!catalog.length)throw new Error('上月 PSI 没有可用 SKU 目录');
 const financialKeys=new Set(sources.financial.map(r=>JSON.stringify([r[0],M.key(r[1],r[2],r[3])])));
 for(const h of history){if(typeof h.values[5]!=='number')continue;const id=JSON.stringify([M.monthEnd(h.month),M.key(h.identity[0],h.identity[1],h.identity[4])]);if(!financialKeys.has(id)){sources.financial.push([M.monthEnd(h.month),h.identity[0],h.identity[1],h.identity[4],h.values[5],fileName+' 财务月底库存']);financialKeys.add(id);}}
 for(const type of ['movements','purchase','sales','forecast'])sources.coverage[type]=Boolean(sources[type].length)||param[{movements:10,purchase:11,sales:12,forecast:13}[type]]?.[1]===true;
 if(report&&M.monthOf(report)<activeMonth)sources.coverage.movements=false;
 return {catalog,history,sources};
}
function merge(oldRows,newRows,type,month){
 if(type==='financial'){const periods=new Set(newRows.map(r=>M.monthOf(r[0])));return [...oldRows.filter(r=>!periods.has(M.monthOf(r[0]))),...newRows];}
 return [...oldRows.filter(r=>M.monthOf(type==='forecast'?r[0]:r[2])<month),...newRows];
}
function paintFinancial(info){
 financePreview=info;const s=info?.summary;
 $('financialSummary').textContent=s?L('财务 '+s.month+'：'+s.keptRows+' 条 PV 明细，'+s.skuCount+' 个 SKU，'+s.totalMW.toFixed(6)+' MW；未匹配 '+s.unmatchedSkuCount+' 个 SKU。','Financial '+s.month+': '+s.keptRows+' PV records, '+s.skuCount+' SKUs, '+s.totalMW.toFixed(6)+' MW; '+s.unmatchedSkuCount+' unmatched SKUs.'):L('尚未读取财务库存；可载入上月 PSI 承接。','No financial stock loaded. A previous PSI can provide opening stock.');
 $('catalogPreview').innerHTML=(info?.catalog||[]).slice(0,15).map(r=>'<tr>'+r.map(v=>'<td>'+escape(v)+'</td>').join('')+'</tr>').join('');
}
function generationSettings(){const start=$('startMonth').value,end=$('endMonth').value,mode=document.querySelector('input[name="generationMode"]:checked')?.value||'new';if(!start||!end)throw new Error('请选择 PSI 起止月份');if(end<start)throw new Error('结束月份不能早于开始月份');if(mode==='continue'&&!selected.previous)throw new Error('承接模式必须选择上次已调整完成的 PSI');return {month:start,endMonth:end,mode,allowCarry:$('allowCarry').checked};}
function requiredFinancialMonths(start,end){const months=[];for(let month=M.addMonth(start,-1);month<end;month=M.addMonth(month,1))months.push(month);return months;}
async function loadFinancial(){
 const months=requiredFinancialMonths($('startMonth').value,$('endMonth').value),file=selected.financial;
 let bytes,name;
 if(file){bytes=new Uint8Array(await file.arrayBuffer());name=file.name;}
 else{const first=months.find(month=>registry.financial[month]);if(!first)return null;bytes=await bytesAt(BASE+registry.financial[first]);name=registry.financial[first].split('/').at(-1);}
 const wb=read(bytes);
 let info;
 if(wb.Sheets['财务库存'])info={rows:standard(wb,'financial').filter(r=>{const period=M.monthOf(r[0]);return months.includes(period);}),catalog:[],summary:null,issues:[]};
 else{
  const requested=months,parsed=[];
  for(const period of requested){const registered=registry.financial[period];if(!file&&registered&&period!==months.find(m=>registry.financial[m])){const other=read(await bytesAt(BASE+registered)),financialSheet=other.SheetNames.find(s=>{const n=+period.slice(5),english=['Jan','Feb','Mar','Apr','May','Jun','July','August','September','October','November','December'],aliases=[period,period.replace('-',''),english[n-1],english[n-1].slice(0,3),n+'月'];return aliases.some(a=>s.trim().toLowerCase()===a.toLowerCase());});if(financialSheet)parsed.push(M.financial(rows(other,financialSheet),period,lookup,registered.split('/').at(-1)));continue;}
   const sheetName=wb.SheetNames.find(s=>{const n=+period.slice(5),english=['Jan','Feb','Mar','Apr','May','Jun','July','August','September','October','November','December'],aliases=[period,period.replace('-',''),english[n-1],english[n-1].slice(0,3),n+'月'];return aliases.some(a=>s.trim().toLowerCase()===a.toLowerCase());});
   if(sheetName)parsed.push(M.financial(rows(wb,sheetName),period,lookup,name));
  }
  if(!parsed.length)throw new Error('未找到所选区间对应的财务月份页：'+months.join('、'));
  info={rows:parsed.flatMap(p=>p.rows),catalog:[...new Map(parsed.flatMap(p=>p.catalog).map(r=>[M.key(r[0],r[1],r[4]),r])).values()],summary:parsed.at(-1)?.summary,issues:parsed.flatMap(p=>p.issues)};
 }
 if(!info.catalog.length)info.catalog=info.rows.map(r=>[r[1],r[2],lookup.get(r[3])?.Brand||'',lookup.get(r[3])?.Model||'未匹配',r[3],lookup.get(r[3])?.Bin||null]);
 return {...info,bytes,name,month:months.join('~')};
}
async function writeFile(directory,pathParts,bytes,versioned=false){
 let d=directory;for(const part of pathParts.slice(0,-1))d=await d.getDirectoryHandle(part,{create:true});
 let name=pathParts.at(-1).replace(/[<>:"/\\|?*\x00-\x1f]/g,'_');
 if(versioned){const original=name;let n=1;for(;;){try{const existing=await d.getFileHandle(name);if(existing.getFile){const prior=new Uint8Array(await(await existing.getFile()).arrayBuffer());if(prior.length===bytes.length&&prior.every((v,i)=>v===bytes[i]))return name;}name=original.replace(/(\.[^.]+)$/,'_v'+(++n)+'$1');}catch(e){if(e.name==='NotFoundError')break;throw e;}}}
 const handle=await d.getFileHandle(name,{create:true}),writer=await handle.createWritable();await writer.write(bytes);await writer.close();return name;
}
function styleOutput(sheet,d,spec,result){
 const last=6+spec.months.length*7,end=5+d.rows.length,sample=Array.from({length:13},(_,i)=>sheet.getRow(6).getCell(i+1).style),headers=Array.from({length:13},(_,i)=>sheet.getRow(5).getCell(i+1).style);
 sheet.spliceRows(6,sheet.rowCount-5);sheet.getCell('A2').value=d.name;
 for(let i=0;i<spec.months.length;i++){
  const base=7+i*7;sheet.getRow(4).getCell(base).value=M.serial(spec.months[i]+'-01');sheet.getRow(4).getCell(base).numFmt='yyyy-mm';
  for(let j=0;j<7;j++){const cell=sheet.getRow(5).getCell(base+j);cell.value=M.METRICS[j];cell.style=headers[6+j];sheet.getColumn(base+j).width=17;}
 }
 for(let i=0;i<d.rows.length;i++){
  const r=i+6,row=sheet.getRow(r);row.height=22;d.rows[i].forEach((v,j)=>{row.getCell(j+1).value=v;row.getCell(j+1).style=sample[j];});
  const cache=d.overview?result.overview.get(d.rows[i][4]):result.byCountry.get(M.key(d.rows[i][0],d.rows[i][1],d.rows[i][4]))?.values;
  for(let m=0;m<spec.months.length;m++){
   const base=7+m*7,f=d.overview?M.METRICS.map((_,j)=>M.overviewFormula(r,base+j,spec.countries)):M.formulas(r,m,spec.reportIndex,spec.options);
   for(let j=0;j<7;j++){const cell=row.getCell(base+j);cell.style=sample[6+j];cell.numFmt='#,##0.000000;(#,##0.000000);"-"';cell.value=!d.overview&&m<spec.reportIndex&&j<5?(cache?.[m]?.[j]??'无历史记录'):{formula:f[j].slice(1),result:cache?.[m]?.[j]??''};}
  }
 }
 sheet.autoFilter={from:'A5',to:'F'+end};sheet.views=[{state:'frozen',xSplit:6,ySplit:5,topLeftCell:M.col(7+spec.reportIndex*7)+'6',showGridLines:false}];sheet.conditionalFormattings=[];
 for(let m=0;m<spec.months.length;m++){const close=M.col(11+m*7),diff=M.col(13+m*7);sheet.addConditionalFormatting({ref:close+'6:'+close+end,rules:[{type:'cellIs',operator:'lessThan',formulae:[0],style:{fill:{type:'pattern',pattern:'solid',fgColor:{argb:'FFFDE9E7'}},font:{color:{argb:'FF9C2222'}}}}]});sheet.addConditionalFormatting({ref:diff+'6:'+diff+end,rules:[{type:'expression',formulae:['AND(ISNUMBER('+diff+'6),ABS('+diff+"6)>'参数'!$B$8)"],style:{fill:{type:'pattern',pattern:'solid',fgColor:{argb:'FFFDE9E7'}}}}]});}
}
function fillSource(sheet,type,data){
 for(let i=0;i<data.length;i++){const row=sheet.getRow(i+6);data[i].forEach((v,j)=>{if(v!=null)row.getCell(j+1).value=v;});
  if(type==='purchase'||type==='sales')row.getCell(9).value={formula:M.sourceRemainingFormula(i+6).slice(1),result:Math.max(0,data[i][6]-data[i][7])};
  if(type==='forecast')row.getCell(8).value={formula:M.forecastFormula(i+6).slice(1),result:data[i][4]*(data[i][5]===''||data[i][5]==null?1:data[i][5])*(data[i][6]===''||data[i][6]==null?1:data[i][6])};
 }
}
async function buildWorkbook(settings,data,catalog,history=[],registrations=[],issues=[],removed=[]){
 const spec=M.spec(catalog,settings,history),result=M.calculate(spec,data),templateBytes=await bytesAt(BASE+registry.template);
 const wb=new ExcelJS.Workbook();await wb.xlsx.load(templateBytes);
 const definitions=[spec.overview,...spec.countries];for(let i=0;i<definitions.length;i++){if(!wb.worksheets[i]||i>=6)wb.addWorksheet(definitions[i].name);else wb.worksheets[i].name=definitions[i].name;}
 const removedSheet=wb.getWorksheet('Removed List')||wb.addWorksheet('Removed List');removedSheet.spliceRows(1,removedSheet.rowCount);removedSheet.addRow(['SKU','Model','Reason','Updated']);for(const item of removed)removedSheet.addRow([item.sku,item.model,item.reason,item.updated]);removedSheet.views=[{state:'frozen',ySplit:1}];removedSheet.autoFilter={from:'A1',to:'D'+Math.max(1,removed.length+1)};removedSheet.getColumn(1).width=24;removedSheet.getColumn(2).width=40;removedSheet.getColumn(3).width=48;removedSheet.getColumn(4).width=18;
 for(const [type,name] of Object.entries(M.TYPES)){if((data[type]?.length||0)>M.CAPACITY)throw new Error(name+' 超过 '+M.CAPACITY+' 行容量');fillSource(wb.getWorksheet(name),type,data[type]||[]);}
 // Keep the source sheet for formulas and continuation, but hide its duplicate detail tab in the report.
 wb.getWorksheet('财务库存').state='veryHidden';
 fillSource(wb.getWorksheet('期初承接'),'carry',result.carry);
 const p=wb.getWorksheet('参数');p.getCell('B3').value=spec.baseline;p.getCell('B7').value=M.serial(settings.endMonth+'-01');p.getCell('B9').value=settings.allowCarry!==false;p.getCell('B10').value=M.serial(spec.months[0]+'-01');p.getCell('B15').value=settings.cutoffDate||M.serial(new Date());
 for(const [type,r] of Object.entries({movements:11,purchase:12,sales:13,forecast:14}))p.getCell('B'+r).value=Boolean(data.coverage?.[type]||(type==='movements'?data.movements?.some(row=>M.monthOf(row[2])===settings.month):data[type]?.length));
 for(const d of definitions)styleOutput(wb.getWorksheet(d.name),d,spec,result);
 const register=wb.getWorksheet('来源登记');register.getColumn(5).width=46;register.getColumn(6).width=46;for(const row of registrations){const added=register.addRow(row);added.height=38;added.getCell(5).alignment={wrapText:true,vertical:'middle'};added.getCell(6).alignment={wrapText:true,vertical:'middle'};}
 const pending=wb.getWorksheet('待处理')||wb.getWorksheet('校验')||wb.addWorksheet('待处理');pending.name='待处理';pending.spliceRows(1,pending.rowCount);pending.addRow(['来源','原始行','PO / 单据号','SKU','Region','仓库 / 目的地','原始数量','单位','问题','状态']);
 for(const entry of issues)pending.addRow([entry.source||(entry.mw!=null||entry.destination?'财务库存':'出入库单据'),entry.row??'',entry.document?entry.document+(entry.line?'/'+entry.line:''):'',entry.sku||'',entry.region||M.country(entry.destination),entry.warehouse||entry.destination||'',entry.quantity??entry.mw??'',entry.unit||'MW',entry.reason||'',entry.status||'待处理']);
 for(const entry of result.baselineStatus.filter(r=>r.source.includes('待财务')))pending.addRow(['期初承接','','',entry.sku,entry.region,entry.warehouse,'','MW','期初库存待财务确认',entry.source]);
 pending.views=[{state:'frozen',ySplit:1}];pending.autoFilter={from:'A1',to:'J'+Math.max(1,pending.rowCount)};
 [22,12,24,22,12,24,16,12,56,36].forEach((width,i)=>pending.getColumn(i+1).width=width);
 pending.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}};pending.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF183449'}};pending.getRow(1).alignment={vertical:'middle',wrapText:true};
 for(let i=2;i<=pending.rowCount;i++)pending.getRow(i).alignment={vertical:'top',wrapText:true};
 wb.calcProperties={fullCalcOnLoad:true,forceFullCalc:true,calcMode:'auto'};
 return {bytes:await wb.xlsx.writeBuffer(),workbook:wb,spec,result,templateBytes,pendingCount:Math.max(0,pending.rowCount-1)};
}
async function generate(event){
 event.preventDefault();$('generateBtn').disabled=true;status('正在读取来源并生成 PSI…',false,'Reading sources and generating PSI…');
 try{
  const settings=generationSettings();
  let old={catalog:[],history:[],sources:{coverage:{}}};
  if(settings.mode==='continue')old=previous(read(new Uint8Array(await selected.previous.arrayBuffer())),settings.month,selected.previous.name);
  const today=new Date(),cutoffDate=M.serial(today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0'));settings.cutoffDate=cutoffDate;
  const data={...old.sources,coverage:{...old.sources.coverage}},catalog=new Map(),registrations=[],issues=[],toSave=[];
  data.movements=(data.movements||[]).filter(row=>M.serial(row[2])<=cutoffDate);
  for(const type of ['purchase','sales','forecast'])data[type]=[];
  for(const type of ['movements','purchase','sales','forecast'])data.coverage[type]=false;
  const removedFile=selected.removed,removedBytes=removedFile?new Uint8Array(await removedFile.arrayBuffer()):removedListBytes,removed=parseRemovedList(removedBytes,removedFile?.name||registry.removedList);
  for(const r of old.catalog){const k=M.key(r[0],r[1],r[4]);if(!catalog.has(k))catalog.set(k,r);}
  const financial=await loadFinancial();paintFinancial(financial);
  if(financial){data.financial=merge(data.financial||[],financial.rows,'financial',settings.month);financial.catalog.forEach(r=>{const k=M.key(r[0],r[1],r[4]);if(!catalog.has(k))catalog.set(k,r);});issues.push(...financial.issues);registrations.push(['财务库存',financial.name,financial.month,financial.rows.length,'CLASS=PV，Destination Org 排除规则','MW 使用财务原字段']);toSave.push(['financial',financial.month,financial.name,financial.bytes]);}
  for(const type of ['movements','purchase','sales','forecast']){
   const file=selected[type];
   if(file){
    const bytes=new Uint8Array(await file.arrayBuffer()),wb=read(bytes);let incoming,sourceRule='当前及未来快照替换；历史保留',sourceNote='同一单据行去重';
    if(type==='movements'&&isRawMovementWorkbook(wb)){
     const parsed=rawMovements(wb,await loadWarehouseMap());incoming=parsed.rows;issues.push(...parsed.issues);parsed.catalog.forEach(r=>catalog.set(M.key(r[0],r[1],r[4]),r));
     sourceRule='原始库存移动表过滤后导入；当前及未来快照替换';sourceNote='保留 '+parsed.stats.keptRows+' 行；跳过并登记 '+parsed.issues.length+' 行无法换算的数量';
    }else if(type==='purchase'&&isRawPurchaseOrderWorkbook(wb)){
     const pendingBefore=issues.length;incoming=rawPurchaseOrders(wb,issues);const skipped=issues.length-pendingBefore;
     if(skipped)sourceNote='导入 '+incoming.length+' 行；跳过 '+skipped+' 行并汇总至待处理工作表';
    }else incoming=standard(wb,type);
    incoming=incoming.filter(row=>{const date=M.serial(row[type==='forecast'?0:2]);return type==='movements'?date<=cutoffDate:date>cutoffDate;});
    if(type==='movements')for(const r of incoming){const sku=r[5],mapped=lookup.get(sku);const k=M.key(r[3],r[4],sku);if(!catalog.has(k))catalog.set(k,[r[3],r[4],mapped?.Brand||'',mapped?.Model||'未匹配',sku,mapped?.Bin||null]);}
    data[type]=merge(data[type]||[],incoming,type,settings.month);data.coverage[type]=true;registrations.push([M.TYPES[type],file.name,settings.month,incoming.length,sourceRule,sourceNote]);toSave.push([type,settings.month,file.name,bytes]);
   }
   else{data[type]=[];registrations.push([M.TYPES[type],'未上传，保持空白',settings.month,0,'未提供来源时不生成数据','']);}
  }
  if(settings.mode==='continue')registrations.unshift(['上月 PSI',selected.previous.name,settings.month+'~'+settings.endMonth,old.history.length,'历史月结保留，不重复累计新来源','']);
  const activeCatalog=filterEmptyCatalog(data,[...catalog.values()],old.history);
  const filtered=filterRemoved(data,activeCatalog,old.history,removed);catalog.clear();for(const item of filtered.catalog)catalog.set(M.key(item[0],item[1],item[4]),item);old.history=filtered.history;
  if(!catalog.size&&settings.mode==='new')status('未提供财务目录，生成空白模板。');
  const result=await buildWorkbook(settings,filtered.data,[...catalog.values()],old.history,registrations,issues,removed);lastResult=result;
  if(downloadURL)URL.revokeObjectURL(downloadURL);downloadURL=URL.createObjectURL(new Blob([result.bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const name='PSI_'+settings.endMonth.replace('-','')+'.xlsx',link=$('downloadLink');link.href=downloadURL;link.download=name;link.hidden=false;link.click();
  let saved='';
  if(folderHandle){
   for(const [type,month,fileName,bytes] of toSave)await writeFile(folderHandle,['sources',type,month,fileName],bytes,true);
   await writeFile(folderHandle,registry.removedList.split('/'),removedBytes);
   await writeFile(folderHandle,['templates','psi_template.xlsx'],result.templateBytes);
   await writeFile(folderHandle,['templates','stock_template.xlsx'],stockTemplateBytes);
   saved=await writeFile(folderHandle,['history',name],result.bytes,true);
  }
  const provisional=result.result.baselineStatus.filter(r=>r.source.includes('待财务')).length;
  status('已生成 '+settings.month+' 至 '+settings.endMonth+' PSI，'+catalog.size+' 条仓库/SKU 目录，保留 '+result.spec.reportIndex+' 个既有历史月份。'+(result.pendingCount?' 待处理 '+result.pendingCount+' 条，详见“待处理”工作表。':'')+(provisional?' '+provisional+' 条期初暂用计算库存，待财务确认。':'')+(saved?' 已存入 history/'+saved:' 未选择工作文件夹，仅下载文件。'),false,'Generated PSI from '+settings.month+' through '+settings.endMonth+': '+catalog.size+' warehouse/SKU rows and '+result.spec.reportIndex+' existing historical months retained.'+(result.pendingCount?' '+result.pendingCount+' pending records are listed on the Pending sheet.':'')+(provisional?' '+provisional+' provisional opening balances await financial confirmation.':'')+(saved?' Saved to history/'+saved:' Downloaded only; no working folder selected.'));
 }catch(error){console.error(error);status(error.message,true);}finally{$('generateBtn').disabled=false;}
}
async function refreshFinancial(){if(!lookup||!registry)return;try{paintFinancial(await loadFinancial());}catch(e){paintFinancial(null);$('financialSummary').textContent=e.message;}}
const defaultMonth=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit'}).format(new Date());
$('startMonth').value=defaultMonth;$('endMonth').value=M.addMonth(defaultMonth,2);
function updateGenerationMode(){const mode=document.querySelector('input[name="generationMode"]:checked')?.value||'new';$('previousField').hidden=mode!=='continue';const months=$('startMonth').value&&$('endMonth').value?requiredFinancialMonths($('startMonth').value,$('endMonth').value):[];$('financeRange').value=months.join('、');refreshFinancial();$('downloadLink').hidden=true;}
for(const type of ['financial','movements','purchase','sales','forecast','previous','removed'])$('file-'+type).addEventListener('change',()=>{selected[type]=$('file-'+type).files[0];if(type==='financial')refreshFinancial();});
document.querySelectorAll('input[name="generationMode"]').forEach(input=>input.addEventListener('change',updateGenerationMode));
$('startMonth').addEventListener('change',updateGenerationMode);$('endMonth').addEventListener('change',updateGenerationMode);$('templateForm').addEventListener('submit',generate);updateGenerationMode();
$('chooseFolder').addEventListener('click',async()=>{try{if(!window.showDirectoryPicker)throw new Error('当前浏览器不支持工作文件夹，请使用 Chrome / Edge；仍可下载文件。');folderHandle=await window.showDirectoryPicker({mode:'readwrite'});await loadWarehouseMap();try{const handle=await folderHandle.getFileHandle(registry.removedList),file=await handle.getFile();removedListBytes=new Uint8Array(await file.arrayBuffer());}catch(e){if(e.name!=='NotFoundError')throw e;await writeFile(folderHandle,registry.removedList.split('/'),removedListBytes);} $('folderStatus').textContent='工作文件夹：'+folderHandle.name+'（sources / templates / history；可维护 '+registry.removedList+'）';}catch(e){if(e.name!=='AbortError')status(e.message,true);}});
window.PSIApp={buildWorkbook,previous,standard,rawMovements,rawPurchaseOrders,parseWarehouseMap,parseRemovedList,filterEmptyCatalog,filterRemoved,selectFinancialSheet,writeFile,setRegistry:r=>registry=r};
window.addEventListener('app-language-change',()=>{status(lastStatus.message,lastStatus.error,lastStatus.english);paintFinancial(financePreview);});
(async()=>{try{status('正在读取 PSI 配置…',false,'Loading PSI configuration…');const response=await fetch(BASE+'registry.json',{cache:'no-store'});if(!response.ok)throw new Error('读取 PSI 配置失败（HTTP '+response.status+'），请通过本地网页服务器打开模块。');registry=await response.json();status('正在读取库存模板和来源文件…',false,'Loading stock template and source files…');[stockTemplateBytes,warehouseMapBytes,removedListBytes]=await Promise.all([bytesAt('../../templates/stock_template.xlsx'),bytesAt(BASE+registry.warehouseCountryMap),bytesAt(BASE+registry.removedList)]);status('正在构建 SKU 映射…',false,'Building SKU mapping…');const stock=new ExcelJS.Workbook();await stock.xlsx.load(stockTemplateBytes);lookup=buildSkuLookup(stock).lookup;status('正在加载特殊仓库归属…',false,'Loading warehouse mapping…');await loadWarehouseMap();$('generateBtn').disabled=false;status('模板、SKU 映射和仓库归属已就绪；正在读取财务库存预览…',false,'Templates and SKU mappings are ready; loading financial preview…');void refreshFinancial().then(()=>status('模块已就绪，可以生成 PSI。',false,'PSI module is ready.')).catch(e=>status('财务预览加载失败：'+e.message+'；模块仍可使用已上传的财务文件。',true));}catch(e){console.error(e);status('PSI 模块初始化失败：'+(e?.message||e),true);}})();
