import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const runtime='C:/Users/nan2.shao/.cache/codex-runtimes/codex-primary-runtime/dependencies';
const runtimeRequire=createRequire(runtime+'/node/package.json');
const {Workbook,SpreadsheetFile}=await import(pathToFileURL(runtimeRequire.resolve('@oai/artifact-tool')).href);
const require=createRequire(import.meta.url),M=require('../modules/psi/psi-model.js');
const root=path.resolve(import.meta.dirname,'..'),wb=Workbook.create();
const spec=M.spec([],{month:'2026-11',allowCarry:true});
const definitions=[spec.overview,...spec.countries];
for(const d of definitions)wb.worksheets.add(d.name);
for(const name of ['参数',...Object.keys(M.SOURCES),'来源登记','待处理'])wb.worksheets.add(name);
const fmt='#,##0.000000;(#,##0.000000);"-"';
function head(s,r){s.getRange(r).format={fill:'#183449',font:{name:'Arial',size:10,bold:true,color:'#FFFFFF'},rowHeight:30,wrapText:true,verticalAlignment:'center',horizontalAlignment:'center'};}
const p=wb.worksheets.getItem('参数');p.showGridLines=false;
p.getRange('A2:B14').values=[['PSI 参数',null],['期初基准日期',spec.baseline],['需求口径','未出库订单全额＋算法预测'],['统一数量单位','MW'],['库存国家划分','Destination Org'],['本次报告月份',M.serial('2026-11-01')],['差异容差(MW)',0],['允许暂用计算库存',true],['展示起始月份',M.serial('2026-11-01')],['出入库来源已确认',false],['采购来源已确认',false],['销售订单来源已确认',false],['销售预测来源已确认',false]];
p.getRange('A2:B25').format.font={name:'Arial',size:10};p.getRange('A2:A25').format.columnWidth=30;p.getRange('B2:B25').format.columnWidth=85;
p.getRange('B3:B14').format.fill='#FFF2CC';p.getRange('B3').setNumberFormat('yyyy-mm-dd');p.getRange('B7').setNumberFormat('yyyy-mm');p.getRange('B10').setNumberFormat('yyyy-mm');
p.getRange('A16:B25').values=[['库存公式','期初＋Supply＋Transfer－orders，全部使用 MW。'],['Supply','本月为确认入库；未来月份为有效采购订单的未入库 MW。'],['Transfer','本月已确认调入减调出，独立参与库存公式，Supply 不重复计入。'],['orders','本月确认出库；未来未出库订单全额＋算法预测。'],['预测算法','销售填报 MW×实现概率×修正系数，缺省系数为 1，未自动进行历史校准。'],['财务基准','优先上月月底财务库存；缺少时可使用期初承接页的计算库存，标记待确认。'],['月度承接','在网页载入已完成 PSI，保留过去月份，仅刷新当前和未来来源。'],['输入扩展','各来源预留 3000 行。数量为 MW；单据号＋行号应唯一。'],['来源缺失','未提供来源不视为零；确实无记录时勾选对应来源确认。'],['财务筛选','选择对应月份，CLASS=PV，排除 In-Transit、PV20-香港、-、0 和空白库位。']];
p.getRange('B16:B25').format.wrapText=true;p.getRange('A16:B25').format.rowHeight=34;
for(const d of definitions){
 const s=wb.worksheets.getItem(d.name),end=5+d.rows.length,last=M.col(6+12*7);s.showGridLines=false;
 s.getRange(`A1:${last}${end}`).format={font:{name:'Arial',size:10},rowHeight:22,columnWidth:16};
 s.getRange('D1').format.columnWidth=30;s.getRange('E1').format.columnWidth=22;
 s.getRange('A2').values=[[d.name]];s.getRange('A2').format.font={bold:true,size:14};s.getRange('A3').values=[['期初＋Supply＋Transfer－orders（MW）；历史月份保留，缺来源不视为零。']];
 s.getRange('A5:F5').values=[M.IDENTITY];head(s,'A5:F5');s.getRange(`A6:F${end}`).values=d.rows;if(!d.overview)s.getRange(`A6:F${end}`).format.fill='#FFF2CC';
 for(let i=0;i<12;i++){
  const start=7+i*7,first=M.col(start),lastMonth=M.col(start+6);s.getRange(`${first}4`).formulas=[[`=EDATE('参数'!$B$10,${i})`]];s.getRange(`${first}4`).setNumberFormat('yyyy-mm');
  s.getRange(`${first}5:${lastMonth}5`).values=[M.METRICS];head(s,`${first}5:${lastMonth}5`);
  s.getRange(`${first}6:${lastMonth}${end}`).formulas=d.rows.map((_,r)=>d.overview?M.METRICS.map((_,j)=>M.overviewFormula(r+6,start+j,spec.countries)):M.formulas(r+6,i,0));
  s.getRange(`${first}6:${lastMonth}${end}`).setNumberFormat(fmt);s.getRange(`${M.col(start+4)}6:${M.col(start+4)}${end}`).format.fill='#E6F2EF';
 }
 s.freezePanes.freezeRows(5);s.freezePanes.freezeColumns(6);
}
for(const [name,headers] of Object.entries(M.SOURCES)){
 const s=wb.worksheets.getItem(name),last=M.col(headers.length);s.showGridLines=false;s.getRange(`A1:${last}25`).format={font:{name:'Arial',size:10},columnWidth:22,rowHeight:22};
 s.getRange('A2').values=[[name]];s.getRange('A2').format.font={bold:true,size:14};s.getRange('A3').values=[['日期使用 Excel 日期，数量统一 MW。原始来源保留在文件夹，输入页保存规范数据。']];s.getRange(`A5:${last}5`).values=[headers];head(s,`A5:${last}5`);s.getRange(`A6:${last}25`).format.fill='#FFF2CC';
 const date=['财务库存','销售预测','期初承接'].includes(name)?'A':'C';s.getRange(`${date}6:${date}${M.CAPACITY+5}`).setNumberFormat('yyyy-mm-dd');
 if(name==='采购单详情'||name==='销售订单'){s.getRange(`I6:I${M.CAPACITY+5}`).formulas=Array.from({length:M.CAPACITY},(_,i)=>[M.sourceRemainingFormula(i+6)]);s.getRange(`I6:I${M.CAPACITY+5}`).format.fill='#E6F2EF';s.getRange(`J6:J${M.CAPACITY+5}`).dataValidation={rule:{type:'list',values:['有效','取消']}};}
 if(name==='销售预测'){s.getRange(`H6:H${M.CAPACITY+5}`).formulas=Array.from({length:M.CAPACITY},(_,i)=>[M.forecastFormula(i+6)]);s.getRange(`H6:H${M.CAPACITY+5}`).format.fill='#E6F2EF';s.getRange(`F6:F${M.CAPACITY+5}`).dataValidation={rule:{type:'decimal',operator:'between',formula1:0,formula2:1}};s.getRange(`F6:F${M.CAPACITY+5}`).setNumberFormat('0.0%');}
 if(name==='出入库单据'){s.getRange(`G6:G${M.CAPACITY+5}`).dataValidation={rule:{type:'list',values:['入库','出库','调入','调出']}};s.getRange(`I6:I${M.CAPACITY+5}`).dataValidation={rule:{type:'list',values:['已确认','未确认','取消']}};}
 s.freezePanes.freezeRows(5);
}
{const name='来源登记',s=wb.worksheets.getItem(name);s.getRange('A2').values=[[name]];s.getRange('A5:F5').values=[['类型','文件名','读取月份','记录数','处理口径','说明']];head(s,'A5:F5');s.getRange('A1:F20').format.columnWidth=26;s.showGridLines=false;}
{const name='待处理',s=wb.worksheets.getItem(name);s.getRange('A2').values=[[name]];s.getRange('A5:J5').values=[['来源','原始行','PO / 单据号','SKU','Region','仓库 / 目的地','原始数量','单位','问题','状态']];head(s,'A5:J5');s.getRange('A1:J20').format.columnWidth=22;s.getRange('I1:I20').format.columnWidth=56;s.showGridLines=false;}
wb.recalculate();console.log((await wb.inspect({kind:'match',searchTerm:'#REF!|#VALUE!|#DIV/0!|#NAME\\?',options:{useRegex:true,maxResults:5},maxChars:500})).ndjson);
const target=path.join(root,'templates/psi/templates/psi_template.xlsx');await(await SpreadsheetFile.exportXlsx(wb)).save(target);
const py='import sys,zipfile,xml.etree.ElementTree as E; p=sys.argv[1]; z=zipfile.ZipFile(p); entries=[(i,z.read(i.filename)) for i in z.infolist()]; z.close(); n=b\'xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"\'; out=[]\nfor i,d in entries:\n t=d.replace(n,b\'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"\').replace(b\'<x:\',b\'<\').replace(b\'</x:\',b\'</\') if i.filename.endswith(".xml") and n in d else d\n if t!=d: assert E.tostring(E.fromstring(t))==E.tostring(E.fromstring(d))\n out.append((i,t))\nz=zipfile.ZipFile(p,"w",compression=zipfile.ZIP_DEFLATED)\nfor i,d in out:z.writestr(i,d)\nz.close()';
execFileSync(runtime+'/python/python.exe',['-c',py,target]);
const preview=await wb.render({sheetName:'PSI 2026-NL',range:'A2:M10',scale:1,format:'png'});await fs.mkdir(path.join(root,'outputs/psi-management-v2'),{recursive:true});await fs.writeFile(path.join(root,'outputs/psi-management-v2/template-preview.png'),new Uint8Array(await preview.arrayBuffer()));
console.log('PSI v2 base template exported',target);
