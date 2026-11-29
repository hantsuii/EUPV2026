import json, pathlib, collections
import openpyxl

source = next(pathlib.Path('C:/Users/nan2.shao/Desktop/PSI').glob('PSI*xlsx'))
wb = openpyxl.load_workbook(source, read_only=True, data_only=True)
catalog = {}
for row in wb['product lineup'].values:
    if row[0] and str(row[0]).startswith('GF'):
        catalog[str(row[0])] = row
out = {'source': source.name, 'countries': [], 'products': []}
for sheet in wb.worksheets[1:6]:
    headers = list(next(sheet.values))
    sku_col = headers.index('SKU NO.')
    records = {}
    for row in list(sheet.values)[1:]:
        sku = row[sku_col]
        if not isinstance(sku, str) or not sku.startswith('GF'):
            continue
        product = catalog.get(sku, [])
        item = {'region': str(row[0] or sheet.title.split('-')[-1]),
                'warehouse': str(row[1] or ''), 'bins': str(row[2] or ''),
                'brand': str(product[15] or '') if len(product)>15 else '',
                'model': str(product[3] or '') if len(product)>3 else '',
                'description': str(product[1] or '') if len(product)>1 else '', 'sku': sku}
        key = (item['region'], item['warehouse'], sku)
        records[key] = item
    out['countries'].append({'suffix': sheet.title.split('-')[-1], 'region': next(iter(records.values()))['region'], 'rows': list(records.values())})
    print(sheet.title, 'rows', len(records), 'warehouses', collections.Counter(r['warehouse'] for r in records.values()))
    print('sample', list(records.values())[:2])
out['products'] = [dict(sku=k, description=str(v[1] or ''), model=str(v[3] or ''), brand=str(v[15] or '')) for k,v in catalog.items()]
target = pathlib.Path(__file__).parents[1]/'modules'/'psi'
target.mkdir(parents=True, exist_ok=True)
(target/'reference-catalog.json').write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf-8')
fw = openpyxl.load_workbook(source, read_only=True, data_only=False)
for sheet in fw.worksheets[1:6]:
    print(sheet.title, 'tail formulas', [(c.coordinate,getattr(c.value,'text',c.value)) for c in next(sheet.iter_rows(min_row=2,max_row=2)) if c.value is not None and getattr(c,'column',0)>85])
print('product headers', list(next(wb['product lineup'].values)))
