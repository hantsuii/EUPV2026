from pathlib import Path
from collections import defaultdict
import re
from openpyxl import load_workbook

def natural(value):
    return tuple((1,int(part)) if part.isdigit() else (0,part.casefold()) for part in re.split(r'(\d+)',str(value or '')))

for path in Path(__file__).parent.glob('*stock*.xlsx'):
    wb=load_workbook(path,data_only=True)
    assert wb.sheetnames.index('Conso')+1==wb.sheetnames.index('NL_PV'),path
    for name in ['PV Stock in CN','ESS Stock in CN']:
        ws=wb[name]; headers=list(next(ws.values)); q=headers.index('QUANTITY')
        assert all(row[q] not in (None,0,'0') for row in ws.iter_rows(min_row=2,values_only=True)),(path,name)
    ws=wb['ESS+HP Stock']; headers=list(next(ws.values)); f=headers.index('Family'); m=headers.index('Model')
    detail_rows=[]
    for row in ws.iter_rows(min_row=2,values_only=True):
        if all(v in (None,'') for v in row):break
        detail_rows.append(row)
    keys=[(natural(row[f]),natural(row[m])) for row in detail_rows]
    assert keys==sorted(keys),(path,'ESS Family/Model')
    expected=defaultdict(lambda:defaultdict(float)); qty=headers.index('Available QTY'); wh=headers.index('WH')
    for row in detail_rows:expected[row[m] or '(Blank)'][row[wh] or '']+=row[qty] or 0
    summary_header=len(detail_rows)+4
    assert [ws.cell(summary_header,c).value for c in (2,3,4)]==['Model','WH','Available QTY']
    current_model=None; seen=set(); grand=sum(sum(v.values()) for v in expected.values())
    for row in ws.iter_rows(min_row=summary_header+1,values_only=True):
        model,warehouse,quantity=row[1:4]
        if model=='Grand Total':assert abs(quantity-grand)<1e-9
        elif model and model.endswith(' Total'):
            assert abs(quantity-sum(expected[current_model].values()))<1e-9
        else:
            current_model=model or current_model
            assert abs(quantity-expected[current_model][warehouse or ''])<1e-9
            seen.add((current_model,warehouse or ''))
    assert seen=={(model,warehouse) for model,warehouses in expected.items() for warehouse in warehouses}
    filter_end=int(re.search(r'(\d+)$',ws.auto_filter.ref).group(1))
    assert filter_end==len(detail_rows)+1
    for row in ws.iter_rows(min_row=summary_header):assert all(c.value in (None,'') for c in row[4:])
    bins={}; mw=wb['MW']; idx={v:i for i,v in enumerate(next(mw.values))}
    for row in mw.iter_rows(min_row=2,values_only=True):
        key=tuple(row[idx[h]] or '' for h in ['Brand','WH','Family','Model','Connector','Cable Length'])
        b=row[idx['Bin']] or 0
        if key not in bins or b and (not bins[key] or b<bins[key]): bins[key]=b
    for name,brand in [('TCL MW','TCL'),('SunPower MW','SunPower')]:
        ws=wb[name]; headers=list(ws.values)[1]; assert 'Bin' not in headers
        totals=[]; last_bin=None
        for row in ws.iter_rows(min_row=4,values_only=True):
            if str(row[0]).endswith(' Total'):
                totals.append(row[-1]);last_bin=None
            else:
                key=(brand,*[v or '' for v in row[:5]])
                b=bins[key]
                if last_bin is not None: assert b>=last_bin,(path,name,row[2],b,last_bin)
                last_bin=b
        assert totals==sorted(totals,reverse=True),(path,name,'country total order')
    print(path.name,'worksheet order, nonzero CN, ESS Family/Model and brand country/Bin ordering passed')
