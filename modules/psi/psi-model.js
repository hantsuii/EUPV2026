(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PSIModel = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const METRICS = ['期初库存', '确认入库', '调拨净额', '采购待入库', 'Supply', '确认出库', '销售未出库', '算法预测', '消耗量', '计算月底库存', '财务月底库存', '差异'];
  const IDENTITY = ['库存国家', 'Region', 'Stock location', 'Brand', 'Model', 'Order items', 'SKU NO.', 'Bins'];
  const SOURCES = {
    '财务库存': ['库存日期', '库存国家', 'Region', '仓库', 'SKU', '数量', '单位'],
    '出入库单据': ['单据号', '行号', '确认日期', '库存国家', 'Region', '仓库', 'SKU', '类型', '数量', '状态', '单位'],
    '采购单详情': ['PO号', '行号', '预计入库日期', '库存国家', 'Region', '仓库', 'SKU', '采购数量', '累计已入库数量', '未入库数量', '状态', '单位'],
    '销售订单': ['SO号', '行号', '计划出库日期', '库存国家', 'Region', '仓库', 'SKU', '订单数量', '累计已出库数量', '未出库数量', '状态', '单位'],
    '销售预测': ['预测月份', '库存国家', 'Region', '仓库', 'SKU', '销售填报预测', '单位', '实现概率（可选）', '修正系数（可选）', '算法预测数量']
  };
  const CAPACITY = 2000;
  const START_ROW = 6;
  function col(n) { let s=''; for (;n>0;n=Math.floor((n-1)/26)) s=String.fromCharCode(65+(n-1)%26)+s; return s; }
  function excelDate(date) { return Math.round((Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate())-Date.UTC(1899,11,30))/86400000); }
  function validateOptions(options) {
    if (!/^\d{4}-\d{2}$/.test(options.month)) throw new Error('请选择有效的起始月份。');
    const [year, month] = options.month.split('-').map(Number);
    if (year<2000 || year>2100 || month<1 || month>12) throw new Error('起始月份须在 2000–2100 年之间。');
    if (!['max','add'].includes(options.demandMode)) throw new Error('请选择订单与预测的关系。');
    if (!['entity','location'].includes(options.countryMode)) throw new Error('请选择国家页划分方式。');
    if (!['件','MW'].includes(options.unit)) throw new Error('请选择统一数量单位。');
    if (!['opening','snapshot'].includes(options.baselineMode)) throw new Error('请选择财务基准方式。');
    const first = new Date(Date.UTC(year,month-1,1));
    let baseline = new Date(Date.UTC(year,month-1,0));
    if (options.baselineMode==='snapshot') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(options.baselineDate||'')) throw new Error('请填写财务快照日期。');
      baseline = new Date(options.baselineDate+'T00:00:00Z');
      if (!Number.isFinite(baseline.valueOf()) || baseline.toISOString().slice(0,10)!==options.baselineDate || baseline<first || baseline>=new Date(Date.UTC(year,month,1))) throw new Error('快照日期必须在起始月份内。');
    }
    return { first, baseline, year };
  }
  function sheetName(year,suffix) { return `PSI ${year}-${suffix}`; }
  function identity(item, country) { return [country,item.region,item.warehouse,item.brand,item.model,item.description,item.sku,item.bins]; }
  function countryRows(catalog,options) {
    if (options.rowMode==='blank') return ['France','NL','Italy','UK','ES'].map(suffix=>({suffix, rows:Array.from({length:10},()=>[options.countryMode==='entity'?suffix:'','','','','','','',''])}));
    if (options.countryMode==='entity') return catalog.countries.map(c=>({suffix:c.suffix,rows:c.rows.map(item=>identity(item,c.suffix))}));
    const groups = new Map();
    for (const country of catalog.countries) for (const item of country.rows) {
      const suffix = ({Spain:'ES',France:'France',Italy:'Italy'})[item.region] || item.region;
      if (!groups.has(suffix)) groups.set(suffix,new Map());
      groups.get(suffix).set(JSON.stringify([item.region,item.warehouse,item.sku]),identity(item,suffix));
    }
    return ['France','NL','Italy','UK','ES'].map(suffix=>({suffix, rows:groups.has(suffix)?[...groups.get(suffix).values()]:Array.from({length:10},()=>[suffix,'','','','','','',''])}));
  }
  function sourceRange(name,column) { return `'${name}'!$${column}$${START_ROW}:$${column}$${START_ROW+CAPACITY-1}`; }
  function criteria(name,row,kind) {
    const map = kind==='finance'||kind==='forecast'?['B','C','D','E']:['D','E','F','G'];
    return `${sourceRange(name,map[0])},$A${row},${sourceRange(name,map[1])},$B${row},${sourceRange(name,map[2])},$C${row},${sourceRange(name,map[3])},$G${row}`;
  }
  function sum(name,valueColumn,row,kind,extra) { return `SUMIFS(${sourceRange(name,valueColumn)},${criteria(name,row,kind)},${extra})`; }
  function guard(row,formula) { return `=IF($G${row}="","",${formula})`; }
  function formulas(row,monthIndex) {
    const base = 9+monthIndex*METRICS.length;
    const c = Array.from({length:METRICS.length},(_,i)=>col(base+i));
    const date = `${c[0]}$4`;
    const unit = "'参数'!$B$5";
    const financeExtra = when=>`${sourceRange('财务库存','A')},${when},${sourceRange('财务库存','G')},${unit}`;
    const fmatch = when=>`COUNTIFS(${criteria('财务库存',row,'finance')},${financeExtra(when)})`;
    const fNumeric = when=>`SUMPRODUCT(--(${sourceRange('财务库存','B')}=$A${row}),--(${sourceRange('财务库存','C')}=$B${row}),--(${sourceRange('财务库存','D')}=$C${row}),--(${sourceRange('财务库存','E')}=$G${row}),--(${sourceRange('财务库存','A')}=${when}),--(${sourceRange('财务库存','G')}=${unit}),--ISNUMBER(${sourceRange('财务库存','F')}))`;
    const finance = when=>`IF(${fmatch(when)}<>${fNumeric(when)},"缺财务数量",${sum('财务库存','F',row,'finance',financeExtra(when))})`;
    const lower = monthIndex===0?"'参数'!$B$3+1":date;
    const moves = type=>{
      const extra=`${sourceRange('出入库单据','C')},">="&${lower},${sourceRange('出入库单据','C')},"<"&EDATE(${date},1),${sourceRange('出入库单据','H')},"${type}",${sourceRange('出入库单据','J')},"已确认",${sourceRange('出入库单据','K')},${unit}`;
      const numeric=`SUMPRODUCT(--(${sourceRange('出入库单据','D')}=$A${row}),--(${sourceRange('出入库单据','E')}=$B${row}),--(${sourceRange('出入库单据','F')}=$C${row}),--(${sourceRange('出入库单据','G')}=$G${row}),--(${sourceRange('出入库单据','C')}>=${lower}),--(${sourceRange('出入库单据','C')}<EDATE(${date},1)),--(${sourceRange('出入库单据','H')}="${type}"),--(${sourceRange('出入库单据','J')}="已确认"),--(${sourceRange('出入库单据','K')}=${unit}),--ISNUMBER(${sourceRange('出入库单据','I')}))`;
      return `IF(COUNTIFS(${criteria('出入库单据',row,'movement')},${extra})<>${numeric},"缺单据数量",${sum('出入库单据','I',row,'movement',extra)})`;
    };
    const future = name=>{
      const extra=`${sourceRange(name,'C')},">="&${date},${sourceRange(name,'C')},"<"&EDATE(${date},1),${sourceRange(name,'K')},"有效",${sourceRange(name,'L')},${unit}`;
      return `IF(COUNTIFS(${criteria(name,row,'order')},${extra},${sourceRange(name,'J')},"缺数量")>0,"缺数量",${sum(name,'J',row,'order',extra)})`;
    };
    const fcExtra=`${sourceRange('销售预测','A')},">="&${date},${sourceRange('销售预测','A')},"<"&EDATE(${date},1),${sourceRange('销售预测','G')},${unit}`;
    const forecast = `IF(COUNTIFS(${criteria('销售预测',row,'forecast')},${fcExtra},${sourceRange('销售预测','J')},"缺数量")>0,"缺预测数量",${sum('销售预测','J',row,'forecast',fcExtra)})`;
    const end = `EOMONTH(${date},0)`;
    const expressions = [
      monthIndex===0?`IF(${fmatch("'参数'!$B$3")}=0,"缺期初财务库存",${finance("'参数'!$B$3")})`:`${col(base-METRICS.length+9)}${row}`,
      monthIndex===0?moves('入库'):'0',
      monthIndex===0?`IF(AND(ISNUMBER(${moves('调入')}),ISNUMBER(${moves('调出')})),${moves('调入')}-${moves('调出')},"缺调拨数量")`:'0',
      monthIndex===0?'0':future('采购单详情'),
      `IF(COUNT(${c[1]}${row}:${c[3]}${row})=3,SUM(${c[1]}${row}:${c[3]}${row}),"缺Supply输入")`,
      monthIndex===0?moves('出库'):'0',
      monthIndex===0?'0':future('销售订单'),
      monthIndex===0?'0':forecast,
      monthIndex===0?`${c[5]}${row}`:`IF(COUNT(${c[6]}${row}:${c[7]}${row})<>2,"缺需求输入",IF('参数'!$B$4="max",MAX(${c[6]}${row},${c[7]}${row}),IF('参数'!$B$4="add",SUM(${c[6]}${row}:${c[7]}${row}),"选择预测口径")))`,
      `IF(AND(ISNUMBER(${c[0]}${row}),ISNUMBER(${c[4]}${row}),ISNUMBER(${c[8]}${row})),${c[0]}${row}+${c[4]}${row}-${c[8]}${row},"缺计算输入")`,
      `IF(${fmatch(end)}=0,"未提供",${finance(end)})`,
      `IF(AND(ISNUMBER(${c[9]}${row}),ISNUMBER(${c[10]}${row})),${c[9]}${row}-${c[10]}${row},"待对账")`
    ];
    return expressions.map(e=>guard(row,e));
  }
  function sourceRemainingFormula(row) { return `=IF(G${row}="","",IF(AND(ISNUMBER(H${row}),ISNUMBER(I${row})),MAX(0,H${row}-I${row}),"缺数量"))`; }
  function forecastFormula(row) { return `=IF(E${row}="","",IF(AND(ISNUMBER(F${row}),OR(H${row}="",ISNUMBER(H${row})),OR(I${row}="",ISNUMBER(I${row}))),F${row}*IF(H${row}="",1,H${row})*IF(I${row}="",1,I${row}),"缺数量"))`; }
  function overviewFormula(row, column, countries) {
    const c = col(column);
    const matches = countries.map(country=>`COUNTIFS('${country.name}'!$G$6:$G$${country.end},$G${row})`).join('+');
    const numbers = countries.map(country=>`SUMPRODUCT(--('${country.name}'!$G$6:$G$${country.end}=$G${row}),--ISNUMBER('${country.name}'!$${c}$6:$${c}$${country.end}))`).join('+');
    const sums = countries.map(country=>`SUMIFS('${country.name}'!$${c}$6:$${c}$${country.end},'${country.name}'!$G$6:$G$${country.end},$G${row})`).join('+');
    return guard(row,`IF((${matches})=0,"",IF((${matches})=(${numbers}),${sums},"缺明细输入"))`);
  }
  function spec(catalog,options) {
    const {first,baseline,year}=validateOptions(options);
    const countries=countryRows(catalog,options).map(c=>({...c,name:sheetName(year,c.suffix),end:5+c.rows.length}));
    const unique=new Map();
    for (const c of countries) for (const row of c.rows) if(row[6]) unique.set(row[6],['ALL','ALL','ALL',row[3],row[4],row[5],row[6],row[7]]);
    const overview={name:sheetName(year,'overview'),rows:unique.size?[...unique.values()]:Array.from({length:10},()=>['ALL','ALL','ALL','','','','','']),overview:true};
    const months=Array.from({length:12},(_,i)=>excelDate(new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+i,1))));
    return {year,baseline:excelDate(baseline),first:excelDate(first),months,countries,overview,options};
  }
  return {METRICS,IDENTITY,SOURCES,CAPACITY,START_ROW,col,excelDate,validateOptions,formulas,sourceRemainingFormula,forecastFormula,overviewFormula,spec};
});
