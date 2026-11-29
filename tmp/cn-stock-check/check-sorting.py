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
    keys=[(natural(row[f]),natural(row[m])) for row in ws.iter_rows(min_row=2,values_only=True)]
    assert keys==sorted(keys),(path,'ESS Family/Model')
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
