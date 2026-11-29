import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { Workbook, SpreadsheetFile } from '@oai/artifact-tool';
const require=createRequire(import.meta.url);
const model=require('../../modules/psi/psi-model.js');
const root=path.resolve(import.meta.dirname,'../..');
const catalog=JSON.parse(await fs.readFile(path.join(root,'modules/psi/reference-catalog.json'),'utf8'));
const options={month:'2026-11',baselineMode:'opening',demandMode:'add',countryMode:'location',unit:'件',rowMode:'blank'};
const spec=model.spec(catalog,options);
const wb=Workbook.create();
const sheets=[spec.overview,...spec.countries];
for(const s of sheets) wb.worksheets.add(s.name);
wb.worksheets.add('参数');
for(const name of Object.keys(model.SOURCES)) wb.worksheets.add(name);
const numberFormat='#,##0.000;(#,##0.000);"-"';
function heading(sheet,range){sheet.getRange(range).format={fill:'#183449',font:{name:'Arial',size:10,bold:true,color:'#FFFFFF'},rowHeight:30,wrapText:true,verticalAlignment:'center',horizontalAlignment:'center'};}
const params=wb.worksheets.getItem('参数');
params.showGridLines=false;
params.getRange('A2:B9').values=[['PSI 参数',null],['财务基准日期',spec.baseline],['预测口径','add'],['统一数量单位','件'],['国家页划分','location'],['滚动起始月份',spec.first],['差异容差',0],['数据容量（每个来源）',model.CAPACITY]];
params.getRange('A2:B25').format.font={name:'Arial',size:10};
params.getRange('A2:A22').format.columnWidth=32;
params.getRange('B2:B22').format.columnWidth=72;
params.getRange('A2').format.font={bold:true,size:14};
params.getRange('B3:B8').format={fill:'#FFF2CC',font:{color:'#0000FF'}};
params.getRange('B3').setNumberFormat('yyyy-mm-dd');
params.getRange('B7').setNumberFormat('yyyy-mm');
params.getRange('B4').dataValidation={rule:{type:'list',values:['max','add']}};
params.getRange('B5').dataValidation={rule:{type:'list',values:['件','MW']}};
params.getRange('B6').dataValidation={rule:{type:'list',values:['entity','location']}};
params.getRange('A11:B25').values=[
 ['使用方式','将五类数据整理到对应输入页。黄色区域可编辑。'],
 ['期初库存','按基准日期、库存国家、Region、仓库、SKU 和单位匹配财务库存。'],
 ['财务快照','若基准为月中日终快照，只累计次日及以后的本月确认单据。'],
 ['本月 Supply','确认入库＋调入－调出。本月未入库采购单不计入 Supply。'],
 ['未来 Supply','按预计入库月份取有效采购单的未入库数量。逾期 PO 需先更新日期。'],
 ['本月消耗','仅本月已确认出库单据。实时运行结果只覆盖已经确认的业务。'],
 ['未来消耗','add：未出库订单全额＋算法预测。max 为可选对比口径。'],
 ['月底库存','期初＋Supply－消耗，保留负数。本月之后从上月计算库存滚动。'],
 ['财务对账','计算月底库存－同月底财务库存，财务对账值不参与预测滚动。'],
 ['来源口径','各来源数量单位必须一致。单据按单据号＋行号去重后填入。'],
 ['维度匹配','国家、库存所在地和仓库须统一。预测若无仓库需先确定分配规则。'],
 ['容量扩展','每类来源预留 2000 行；超过容量须扩展公式范围。新增 SKU 请重新生成模板。'],
 ['预测算法','算法预测＝销售填报预测×实现概率×修正系数。订单全额另计，不加权。'],
 ['算法默认值','未填写实现概率或修正系数时使用 1；此时为未校准销售填报预测。'],
 ['后续校准','取得可比历史样本后，可按国家×产品的实际／预测比估计修正系数。当前无历史样本，不自动校准。']
];
params.getRange('B11:B25').format.wrapText=true;
params.getRange('A11:B25').format.rowHeight=34;
for(const definition of sheets){
 const sheet=wb.worksheets.getItem(definition.name);
 const last=model.col(8+12*model.METRICS.length),end=5+definition.rows.length;
 sheet.showGridLines=false;
 sheet.getRange(`A1:${last}${end}`).format.font={name:'Arial',size:10};
 sheet.getRange(`A1:${last}${end}`).format.rowHeight=22;
 sheet.getRange(`I1:${last}${end}`).format.columnWidth=15;
 sheet.getRange('A1:H1').format.columnWidth=16;
 sheet.getRange('E1:F1').format.columnWidth=28;
 sheet.getRange('G1').format.columnWidth=20;
 sheet.getRange('A2').values=[[definition.name]];
 sheet.getRange('A2').format.font={size:14,bold:true,color:'#183449'};
 sheet.getRange('A3').values=[[definition.overview?'按 SKU 汇总所有国家页；缺明细输入时不展示部分合计。':'黄色为产品维度；数量来自输入页。负数表示库存缺口。']];
 sheet.getRange('A5:H5').values=[model.IDENTITY];heading(sheet,'A5:H5');
 sheet.getRange(`A6:H${end}`).values=definition.rows;
 if(!definition.overview)sheet.getRange(`A6:H${end}`).format.fill='#FFF2CC';
 for(let m=0;m<12;m++){
  const start=9+m*model.METRICS.length,first=model.col(start),lastMonth=model.col(start+11);
  sheet.getRange(`${first}4`).formulas=[[`=EDATE('参数'!$B$7,${m})`]];
  sheet.getRange(`${first}4`).setNumberFormat('yyyy-mm');
  sheet.getRange(`${first}5:${lastMonth}5`).values=[model.METRICS];heading(sheet,`${first}5:${lastMonth}5`);
  const matrix=definition.rows.map((_,i)=>definition.overview?model.METRICS.map((_,j)=>model.overviewFormula(6+i,start+j,spec.countries)):model.formulas(6+i,m));
  sheet.getRange(`${first}6:${lastMonth}${end}`).formulas=matrix;
  sheet.getRange(`${first}6:${lastMonth}${end}`).setNumberFormat(numberFormat);
  sheet.getRange(`${model.col(start+9)}6:${model.col(start+9)}${end}`).format.fill='#E6F2EF';
  sheet.getRange(`${model.col(start+9)}6:${model.col(start+9)}${end}`).conditionalFormats.add('cellIs',{operator:'lessThan',formula:0,format:{fill:'#FDE9E7',font:{color:'#9C2222'}}});
  sheet.getRange(`${lastMonth}6:${lastMonth}${end}`).conditionalFormats.addCustom(`AND(ISNUMBER(${lastMonth}6),ABS(${lastMonth}6)>'参数'!$B$8)`,{fill:'#FDE9E7',font:{color:'#9C2222',bold:true}});
 }
 sheet.freezePanes.freezeRows(5);sheet.freezePanes.freezeColumns(8);
 sheet.tabColor=definition.overview?'#183449':'#488379';
 console.log('built',definition.name);
}
const descriptions={
 '财务库存':'财务基准与月底快照；同一日期可有不同库位，按完整维度汇总。缺数量留空，确认零库存填 0。',
 '出入库单据':'类型：入库、出库、调入、调出。仅状态为已确认的单据计入本月；调拨按调出与调入各填一行。',
 '采购单详情':'状态：有效、取消。采购数量与累计已入库数量必填；未入库数量自动计算，未来月份按预计日期取数。',
 '销售订单':'状态：有效、取消。订单数量与累计已出库数量必填；未出库数量自动计算，避免已出库订单重复消耗。',
 '销售预测':'算法预测＝销售填报预测×实现概率×修正系数；可选系数缺省为 1，表示未经校准。订单全额另计。'
};
for(const [name,headers] of Object.entries(model.SOURCES)){
 const sheet=wb.worksheets.getItem(name),last=model.col(headers.length);
 sheet.showGridLines=false;sheet.getRange(`A1:${last}22`).format.font={name:'Arial',size:10};
 sheet.getRange(`A1:${last}22`).format.columnWidth=20;
 sheet.getRange('A2').values=[[name]];sheet.getRange('A2').format.font={size:14,bold:true};
 sheet.getRange('A3').values=[[descriptions[name]]];
 sheet.getRange('A4').values=[[`来源：用户上传／填写；预留 ${model.CAPACITY} 行。财务、单据、采购、销售、预测不得混用件数与 MW。`]];
 sheet.getRange(`A5:${last}5`).values=[headers];heading(sheet,`A5:${last}5`);
 sheet.getRange(`A6:${last}25`).format.fill='#FFF2CC';
 const dateCol=name==='财务库存'||name==='销售预测'?'A':'C';
 sheet.getRange(`${dateCol}6:${dateCol}${model.CAPACITY+5}`).setNumberFormat(name==='销售预测'?'yyyy-mm':'yyyy-mm-dd');
 if(name==='采购单详情'||name==='销售订单'){
  sheet.getRange(`J6:J${model.CAPACITY+5}`).formulas=Array.from({length:model.CAPACITY},(_,i)=>[model.sourceRemainingFormula(6+i)]);
  sheet.getRange(`J6:J${model.CAPACITY+5}`).format.fill='#E6F2EF';
  sheet.getRange(`K6:K${model.CAPACITY+5}`).dataValidation={rule:{type:'list',values:['有效','取消']}};
 }
 if(name==='出入库单据'){
  sheet.getRange(`H6:H${model.CAPACITY+5}`).dataValidation={rule:{type:'list',values:['入库','出库','调入','调出']}};
  sheet.getRange(`J6:J${model.CAPACITY+5}`).dataValidation={rule:{type:'list',values:['已确认','未确认','取消']}};
 }
 const unitCol=name==='销售预测'?'G':last;
 sheet.getRange(`${unitCol}6:${unitCol}${model.CAPACITY+5}`).dataValidation={rule:{type:'list',values:['件','MW']}};
 if(name==='销售预测'){
  sheet.getRange(`J6:J${model.CAPACITY+5}`).formulas=Array.from({length:model.CAPACITY},(_,i)=>[model.forecastFormula(6+i)]);
  sheet.getRange(`J6:J${model.CAPACITY+5}`).format.fill='#E6F2EF';
  sheet.getRange(`H6:H${model.CAPACITY+5}`).dataValidation={rule:{type:'decimal',operator:'between',formula1:0,formula2:1}};
  sheet.getRange(`H6:H${model.CAPACITY+5}`).setNumberFormat('0.0%');
 }
 sheet.freezePanes.freezeRows(5);
}
wb.recalculate();
console.log((await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#NUM!',options:{useRegex:true,maxResults:10},maxChars:2000})).ndjson);
const outputDir=path.join(root,'outputs/psi-management');await fs.mkdir(outputDir,{recursive:true});
for(const s of [...sheets.map(s=>s.name),'参数',...Object.keys(model.SOURCES)]){
 const preview=await wb.render({sheetName:s,range:s==='参数'?'A2:B25':s.startsWith('PSI')?'A2:U10':'A2:L10',scale:1,format:'png'});
 await fs.writeFile(path.join(outputDir,s.replace(/[<>:"/\\|?*]/g,'_')+'.png'),new Uint8Array(await preview.arrayBuffer()));
}
await (await SpreadsheetFile.exportXlsx(wb)).save(path.join(root,'templates/psi_base_template.xlsx'));
console.log(execFileSync('C:/Users/nan2.shao/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe',[path.join(import.meta.dirname,'normalize-xml.py'),path.join(root,'templates/psi_base_template.xlsx')],{encoding:'utf8'}));
console.log('Exported PSI base template');
