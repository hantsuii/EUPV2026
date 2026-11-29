(function () {
  'use strict';
  const $=id=>document.getElementById(id),model=window.PSIModel;
  let catalog=null,downloadUrl=null,lastStatus={key:'loading',params:{}};
  const t=(key,params={})=>window.appI18n?.text(key,params)||key;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function status(key,params={},error=false){lastStatus={key,params,error};$('status').textContent=t(key,params);$('status').classList.toggle('error',error);}
  function options(){return Object.fromEntries(['month','unit','baselineMode','baselineDate','demandMode','countryMode','rowMode'].map(id=>[id,$(id).value]));}
  function updateHint(){
    const snapshot=$('baselineMode').value==='snapshot';$('snapshotLabel').hidden=!snapshot;$('baselineDate').required=snapshot;
    $('baselineHint').textContent=t(snapshot?'baselineSnapshot':$('baselineMode').value==='opening'?'baselineOpening':'baselineChoose');
    $('downloadLink').hidden=true;
  }
  function referencePreview(){
    if(!catalog)return;
    const rows=catalog.countries.flatMap(c=>c.rows.map(r=>({...r,suffix:c.suffix})));
    $('catalogCount').textContent=t('catalogCount',{rows:rows.length,skus:new Set(rows.map(r=>r.sku)).size});
    $('catalogPreview').innerHTML=catalog.countries.flatMap(c=>c.rows.slice(0,3).map(r=>`<tr>${[c.suffix,r.region,r.warehouse,r.sku,r.brand,r.model].map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`)).join('');
  }
  function sourceList(){
    $('sourceList').innerHTML=['Finance','Moves','Po','So','Forecast'].map(key=>`<article class="source-item"><h3>${esc(t('source'+key))}</h3><p>${esc(t('fields'+key))}</p></article>`).join('');
  }
  function refreshLanguage(){status(lastStatus.key,lastStatus.params,lastStatus.error);referencePreview();sourceList();updateHint();}
  function styleOutput(sheet,definition,spec){
    const end=definition.rows.length+5,last=8+12*model.METRICS.length;
    const sampleStyles=Array.from({length:last},(_,i)=>sheet.getRow(6).getCell(i+1).style);
    // The artifact-authored template owns the presentation; the app expands its rows and formulas.
    if(sheet.rowCount>5)sheet.spliceRows(6,sheet.rowCount-5);
    sheet.getCell('A2').value=definition.name;
    for(let m=0;m<12;m++){
      const start=9+m*model.METRICS.length;
      sheet.getRow(4).getCell(start).value={formula:`EDATE('参数'!$B$7,${m})`};
      sheet.getRow(4).getCell(start).numFmt='yyyy-mm';
      model.METRICS.forEach((label,i)=>{sheet.getRow(5).getCell(start+i).value=label;});
    }
    for(let i=0;i<definition.rows.length;i++){
      const row=sheet.getRow(i+6);row.height=22;
      definition.rows[i].forEach((v,j)=>{row.getCell(j+1).value=v;});
      for(let m=0;m<12;m++){
        const start=9+m*model.METRICS.length;
        const formula=definition.overview?model.METRICS.map((_,j)=>model.overviewFormula(i+6,start+j,spec.countries)):model.formulas(i+6,m);
        formula.forEach((f,j)=>{row.getCell(start+j).value={formula:f.slice(1)};});
      }
      for(let j=1;j<=last;j++)row.getCell(j).style=sampleStyles[j-1];
    }
    sheet.views=[{state:'frozen',xSplit:8,ySplit:5,topLeftCell:'I6',activeCell:'I6',showGridLines:false}];
    sheet.autoFilter={from:'A5',to:`H${end}`};
    sheet.conditionalFormattings=[];
    for(let m=0;m<12;m++){
      const close=model.col(18+m*12),difference=model.col(20+m*12);
      sheet.addConditionalFormatting({ref:`${close}6:${close}${end}`,rules:[{type:'cellIs',operator:'lessThan',formulae:[0],style:{fill:{type:'pattern',pattern:'solid',fgColor:{argb:'FFFDE9E7'}},font:{color:{argb:'FF9C2222'}}}}]});
      sheet.addConditionalFormatting({ref:`${difference}6:${difference}${end}`,rules:[{type:'expression',formulae:[`AND(ISNUMBER(${difference}6),ABS(${difference}6)>'参数'!$B$8)`],style:{fill:{type:'pattern',pattern:'solid',fgColor:{argb:'FFFDE9E7'}},font:{color:{argb:'FF9C2222'},bold:true}}}]});
    }
  }
  async function buildWorkbook(settings,reference){
    const spec=model.spec(reference,settings);
    const response=await fetch('../../templates/psi_base_template.xlsx',{cache:'no-store'});
    if(!response.ok)throw new Error(`Template HTTP ${response.status}`);
    const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(await response.arrayBuffer());
    const definitions=[spec.overview,...spec.countries];
    definitions.forEach((d,i)=>{workbook.worksheets[i].name=d.name;});
    const params=workbook.getWorksheet('参数');
    params.getCell('B3').value=new Date((spec.baseline-25569)*86400000);
    params.getCell('B4').value=settings.demandMode;
    params.getCell('B5').value=settings.unit;
    params.getCell('B6').value=settings.countryMode;
    params.getCell('B7').value=new Date((spec.first-25569)*86400000);
    for(const d of definitions)styleOutput(workbook.getWorksheet(d.name),d,spec);
    workbook.calcProperties={fullCalcOnLoad:true,forceFullCalc:true,calcMode:'auto'};
    return {workbook,spec,bytes:await workbook.xlsx.writeBuffer()};
  }
  async function generate(event){
    event.preventDefault();if(!catalog)return;
    if(!$('templateForm').reportValidity())return;
    $('generateBtn').disabled=true;$('downloadLink').hidden=true;status('generating');
    try{
      // Let the status paint before constructing the wide workbook.
      await new Promise(resolve=>requestAnimationFrame(resolve));
      const result=await buildWorkbook(options(),catalog);
      if(downloadUrl)URL.revokeObjectURL(downloadUrl);
      downloadUrl=URL.createObjectURL(new Blob([result.bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      const link=$('downloadLink');link.href=downloadUrl;link.download=`PSI_${options().month.replace('-','')}_模板.xlsx`;link.hidden=false;link.click();
      status('done',{countries:result.spec.countries.length,rows:result.spec.countries.reduce((sum,c)=>sum+c.rows.filter(r=>r[6]).length,0)});
    }catch(error){console.error(error.stack);status('error',{message:error.message},true);}finally{$('generateBtn').disabled=false;}
  }
  $('month').value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit'}).format(new Date());
  // Defaults confirmed for this module: prior month-end, full orders plus forecast, physical stock country.
  $('baselineMode').value='opening';$('demandMode').value='add';$('countryMode').value='location';
  $('templateForm').addEventListener('submit',generate);
  $('templateForm').addEventListener('change',updateHint);
  window.addEventListener('app-language-change',refreshLanguage);
  window.addEventListener('beforeunload',()=>{if(downloadUrl)URL.revokeObjectURL(downloadUrl);});
  // Exposed for focused integration checks; no source files are uploaded or persisted.
  window.PSIApp={buildWorkbook};
  updateHint();sourceList();
  fetch('./reference-catalog.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error(`Directory HTTP ${r.status}`);return r.json();}).then(data=>{catalog=data;referencePreview();status('ready');$('generateBtn').disabled=false;}).catch(error=>status('error',{message:error.message},true));
})();
