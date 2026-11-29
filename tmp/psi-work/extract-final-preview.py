import pathlib,json,datetime
import openpyxl
from openpyxl.utils.datetime import to_excel
root=pathlib.Path(__file__).parents[2]
wb=openpyxl.load_workbook(root/'outputs/psi-management/PSI_202611_模板.xlsx',data_only=True)
result=[]
for s in wb.worksheets[:6]:
    record={'name':s.title,'values':[],'styles':[],'widths':[],'heights':[]}
    for row in s.iter_rows(min_row=2,max_row=10,max_col=20):
        record['values'].append([to_excel(c.value) if isinstance(c.value,datetime.datetime) else c.value for c in row])
        record['styles'].append([{'font':{'name':c.font.name or 'Arial','size':c.font.sz or 10,'bold':bool(c.font.b),'color':'#'+c.font.color.rgb[-6:] if c.font.color and c.font.color.type=='rgb' else '#000000'},'fill':'#'+c.fill.fgColor.rgb[-6:] if c.fill.patternType=='solid' and c.fill.fgColor.type=='rgb' else '#FFFFFF','numberFormat':c.number_format,'wrapText':bool(c.alignment.wrap_text),'verticalAlignment':'center','horizontalAlignment':c.alignment.horizontal or ('right' if isinstance(c.value,(int,float)) else 'left')} for c in row])
    def width_for(column):
        matches=[d for d in s.column_dimensions.values() if d.min is not None and d.min<=column<=(d.max or d.min)]
        return min(matches,key=lambda d:(d.max or d.min)-d.min).width if matches else (s.sheet_format.defaultColWidth or 13)
    record['widths']=[width_for(c) for c in range(1,21)]
    record['heights']=[s.row_dimensions[r].height or 22 for r in range(2,11)]
    result.append(record)
(pathlib.Path(__file__).parent/'final-preview.json').write_text(json.dumps(result,ensure_ascii=False),encoding='utf-8')
print('Extracted native Excel cached values and exact cell styles for six final output views.')
