# Default input files (fixed names)

Put default workbooks directly under `templates/` with these exact filenames:

- `inventory.xlsx`
- `daily_supply_plan.xlsx`
- `odp.xlsx`
- `orderfile_base.xlsx`
- `logical_warehouse_list.xlsx` — 库存国家映射主清单，自动读取，不需要上传。

Notes:
- Uploaded files still have higher priority than repository defaults.
- Inventory and Daily Supply Plan are required sources.
- ODP and Orderfile Base are optional sources.

仓库归属维护：修改 `logical_warehouse_list.xlsx` 第一列 `Country` 后保存，下一次库存分析会重新读取。代码：NL=荷兰、FR=法国、UK=英国、ES=西班牙、IT=意大利、DE=德国、CN=中国。新增仓库可追加一行，至少填写 Country 和 Virtual warehouse name。相同仓库名的多条代码记录须保持相同归属。Arrival Plan 按到货目的国家填写；原有库存排除规则继续生效。
