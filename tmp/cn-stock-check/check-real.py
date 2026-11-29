import importlib.util
import json
from datetime import date, datetime
from pathlib import Path
from shutil import copyfile
from openpyxl import load_workbook

root = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('stock', root / 'py/inventory_step1_to_stock.py')
stock = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stock)
source_path = Path(r'C:\Users\nan2.shao\Downloads\EUPV_ODP_MASTER (37).xlsx')
rows = {'PV': [], 'ESS': []}
stock.extract_odp_transit_data(source_path, date(2026,11,29), date(2027,3,29), cn_stock_rows=rows)
wb = load_workbook(source_path, read_only=True, data_only=True)
for category in rows:
    ws = wb[f'{category} SUPPLY DATA']
    idx = {str(v).strip().lower():i for i,v in enumerate(next(ws.values)) if v is not None}
    independent = [r for r in ws.iter_rows(min_row=2, values_only=True)
                   if (r[idx['tcl reference']] or r[idx['new ark sku']])
                   and not str(r[idx['sptn-pvhk new ark po#']] or '').strip()
                   and stock.safe_float(r[idx['quantity']]) != 0
                   and str(r[idx['new ark po type']] or '').strip().lower() != 'offshore']
    assert len(rows[category]) == len(independent)
    assert [r[0] for r in rows[category]] == [r[idx['tcl reference']] for r in independent]
    print(category, len(independent), 'independently selected orders')
wb.close()
output = Path(__file__).parent / 'python-stock.xlsx'
copyfile(root / 'templates/stock_template.xlsx', output)
lookup = stock.build_sku_lookup(output, 'SKU')
daily_qty, daily_categories = stock.extract_transit_data(root / 'templates/daily_supply_plan.xlsx', date(2026,11,29), date(2027,3,29))
stock.write_output_sheet_v2(output, stock.extract_inventory_rows(root / 'templates/inventory.xlsx'), lookup,
                            transit_qty=daily_qty, daily_transit_qty=daily_qty, transit_category=daily_categories,
                            cn_stock_rows=rows, start_date=date(2026,11,29), end_date=date(2027,3,29))
stock.write_week_month_output(output)
saved = load_workbook(output, data_only=True)
for category in rows:
    ws = saved[f'{category} Stock in CN']
    assert ws.max_row == len(rows[category])+1
    assert list(next(ws.values)) == stock.CN_STOCK_COLUMNS[category]
    def normal(value):
        return value.isoformat()[:10] if isinstance(value, (date,datetime)) else value
    actual = [[normal(v) for v in row] for row in ws.iter_rows(min_row=2, values_only=True)]
    def equal_rows(left, right):
        assert len(left) == len(right)
        for a_row, b_row in zip(left, right):
            for a, b in zip(a_row, b_row):
                if isinstance(a, (float, int)) and isinstance(b, (float, int)):
                    assert abs(a-b) <= 1e-10, (a,b)
                else:
                    assert a == b, (a,b)
    equal_rows(actual, [[normal(v) for v in row] for row in rows[category]])
    js_rows_path = Path(__file__).parent / 'js-rows.json'
    if js_rows_path.exists():
        js_rows = json.loads(js_rows_path.read_text(encoding='utf-8'))[category]
        date_indexes = [i for i,h in enumerate(stock.CN_STOCK_COLUMNS[category]) if h.lower() in stock.CN_STOCK_DATE_COLUMNS]
        for row in js_rows:
            for i in date_indexes:
                if row[i] and isinstance(row[i], str) and 'T' in row[i]: row[i] = row[i][:10]
        equal_rows(actual, js_rows)
print('Python export matches independently selected orders and JS export')
