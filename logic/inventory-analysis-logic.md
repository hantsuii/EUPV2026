# 库存分析逻辑

## 1. 执行范围

库存分析由 `modules/stock/available-stock-analysis.html`、`modules/stock/available-stock-analysis.js` 和 `modules/stock/stock-analysis-js.js` 实现，并保留 `py/inventory_step1_to_stock.py` 作为 Python 备用引擎。

Inventory 和 Daily Supply Plan 是必选来源；ODP 和 Orderfile Base 是可选来源。上传文件优先，未上传但勾选默认文件时读取 `templates/` 中的对应文件。

仓库国家映射统一读取 `templates/logical_warehouse_list.xlsx` 第一个 Sheet 的 `Country` 列，列名不可修改。该列为两位国家代码，已为主清单的 153 条记录填入归属。名称匹配忽略大小写和连续空格；Virtual warehouse name / code 为主映射，物理仓库名称 / code 仅在归属唯一时作为别名。Inventory 优先匹配虚拟仓库、再匹配物理仓库，无法匹配时沿用销售组织规则；DSP / ODP 优先匹配完整名称或去除末尾括号代码后的名称，随后按 Arrival Plan 代码识别。订单使用主清单明确映射，未配置仓库报错并提示在该文件补充。相同仓库名的多条记录必须指向同一国家，否则报告冲突。网页每次生成时重新读取文件，JavaScript 和 Python 使用同一份主清单；Python 命令行可通过 `--warehouse-mapping` 指定其他主清单路径。

系统同时生成可用库存和总库存两套数据：

- 可用库存：Inventory 使用 `Available Stock`，Daily Supply Plan 使用 `Available Quantity`。
- 总库存：Inventory 使用 `Actual Stock`，Daily Supply Plan 使用 `Scheduled Quantity`。
- ODP 在网页分析中继续保留，但不写入库存结果 Sheet 的数量和日期列。

## 2. SKU 主数据匹配

SKU 匹配严格按 SKU 值执行 trim + upper：

1. 优先在模板 `SKU` Sheet 匹配；`SKU Mapping` 作为旧名称兼容。
2. SKU Sheet 匹配不到时，再到 `Legacy Mapping Product` 匹配。
3. 同一 Sheet 内同一 SKU 重复时保留第一条。

SKU Sheet 字段映射：

| 输出/可视化字段 | SKU Sheet 字段 |
|---|---|
| Category | Category |
| Brand | Brand |
| Family | Level2 |
| Size | Level3 |
| Model | Product Model |
| Connector | Connector |
| Cable Length | Cable Length |
| Bin | Billable Watts(W) |
| MOQ | Total PCS per 40HQ Container |

Legacy Mapping Product 字段映射：

| 输出/可视化字段 | Legacy 字段 |
|---|---|
| Category | 根据 Family + Brand 推导 PV/ESS/HP |
| Brand | Brand |
| Family | Family |
| Size | Size；没有该列时为空 |
| Model | Anaplan PL6 |
| Bin | Bins |
| MOQ | Container Loading |

如果使用 Legacy Mapping Product 匹配，Connector 和 Cable Length 均为空。如果两个主数据表都匹配不到，记录仍按来源数据写入正常库存 Sheet 和网页可视化，并标记为 `SKU not matched`。模板 `Remove-list` 中的 SKU 输出到 `Removed SKU`，标记为 `Removed list`；如果该 SKU 在主数据中存在，Brand、Family、Model、Connector、Cable Length、Bin、MOQ 等字段正常匹配，否则按未匹配逻辑保留。`Removed list` 记录不进入国家库存、ESS/HP 或品牌 MW Sheet。

Brand 不区分大小写；`SunPower`、`SUNPOWER` 等写法统一输出为 `SunPower`。

网页 Product 显示名称为：

```text
Model | Connector + Cable Length
```

空字段不显示多余分隔符。`Size` 不写入 Excel 库存 Sheet，只用于网页筛选和可视化数据。

网页筛选级联顺序为：

```text
WH → Category → Family → Size → Product
```

## 3. Inventory 处理

读取第一个 Sheet，表头为第 1 行。SKU 使用 `Customer Model`，Model 和 Category 使用 Inventory 来源字段。

排除以下行：

- Sales Organization = `China`。
- Sales Organization 包含 `Business Planning Department`。
- 当 `Sales Organization Name = Distributors` 且 `Physical warehouse name = GCA MARSEILLE FOS W31` 时，仓库强制映射为 `FR`。
- Physical Warehouse = `SPTN China FTZ(W73)`。
- Virtual Warehouse 以 `FRU`、`HOLD`、`Market Material`、`SCRAP`、`SPEC` 开头。
- Virtual Warehouse = `Natec Sunenergy B.V. Consignment WH`。

库存数量按以下维度汇总：

```text
Sales Organization + Virtual Warehouse + Category + SKU + Product Model
```

销售组织映射：Netherlands→NL、France→FR、United Kingdom/UK→UK、Italy→IT、Spain→ES，无法识别时取前两位大写。

## 4. Daily Supply Plan 处理

读取第一个 Sheet，按 `In-transit Warehouse(Code)` 识别仓库：

```text
SPNL→NL，SPFR→FR，SPTN→FR，SPUK→UK，SPIT→IT，SPES→ES
```

无法识别的仓库跳过，只保留生成日期范围内的 `Supply Date`。

按以下维度汇总：

```text
SKU + WH + Virtual Warehouse + Category + Model + Supply Date
```

来源标记为 `INV_DSP`。DSP 数量进入库存 Excel 的日期列和 `Available QTY` 计算。

## 5. ODP 处理

ODP 继续读取 `PV SUPPLY DATA` 和 `ESS SUPPLY DATA`，并继续执行原有过滤、ETA、港口、Arrival Plan、国内库存和来源追踪逻辑。

ODP 数据继续进入：

- 网页总库存概览。
- 网页库存曲线。
- 网页产品明细。
- `_Transit Source Map`。
- ODP/MIXED 来源标记。

ODP 数据不进入以下库存结果 Sheet 的数量计算：

```text
NL_PV / FR_PV / UK_PV / ES_PV / IT_PV / ESS+HP Stock / Removed SKU
```

因此库存结果 Sheet 只使用：

```text
Inventory Stock + Daily Supply Plan Transit
```

`PV Stock in CN` 和 `ESS Stock in CN` 分别逐行导出 `PV SUPPLY DATA` 和 `ESS SUPPLY DATA` 的订单明细，列顺序参考 `Stock_Available_20261123.xlsx`，并补充 ODP 的 `ALLOCATION Planning`：PV 放在 New Ark PO Type 后、PRODUCT TYPE 前；ESS 放在 CHANNEL 后、New Ark SKU 前，读取同名源列原值。

- 仅保留 `POPV` 为空、`New Ark PO Type` 去空格并忽略大小写后不为 `Offshore` 的订单。没有 `POPV` 表头时使用 `SPTN-PVHK New Ark PO#`；有同名表头时优先使用 `POPV`。
- 排除 Quantity 为 0 的订单；保留源表顺序与每条非零数量订单，不合并、不按仓库、港口、Allocation Planning 或分析日期区间筛选。无 TCL REFERENCE 且无 SKU 的空白/非订单行不导出。
- `Arriving Month` / `Arrive month` 按有效的 `ETA Update`、`ETA On S/O` 顺序取月份，均无日期则留空。其余字段读取同名源列，缺失字段留空，日期和数量保留为可排序的 Excel 值。
- PV 列：`TCL REFERENCE, FX_QTY criteria, CHANNEL, New Ark PO Type, ALLOCATION Planning, PRODUCT TYPE, New Ark SKU, Model, Connector, Cable Length, WATT, QUANTITY, MW, PALLETS, CONTAINERS, STATUS, PORT OF LOADING, POL, PORT DESTINATION, ETD On S/O, ETA On S/O, Arriving Month, ODP ETA Port`。
- ESS 列：`TCL REFERENCE, FX_QTY criteria, CHANNEL, ALLOCATION Planning, New Ark SKU, Product Type, Model, QUANTITY, CONTAINERS, STATUS, POL, PORT DESTINATION, ETD Update, ETA Update, Arrive month, ODP ETA Port`。
- JS 默认引擎与 Python 备用引擎一致，日维度及周/月维度导出均包含这两张明细表。未上传 ODP 时仅保留表头。

Family 为 `AC Charger`、`Cells`、`Marketing` 的数据既不导出到库存结果 Sheet，也不进入网页可视化、网页筛选项或总库存概览。

## 6. To be allocated

Orderfile Base 使用第 2 行作为表头，只保留 `Allocation Status = to be allocated`，并排除 `Sub Type = Offshore`。

`To be allocated` Sheet 只输出：`Category`、`Month`、`SO Create Date`、`CRD`、`Customer Level 6 Name`、`Sub Type`、`SO No.`、`SO Line`、`Brand`、`Material`、`Model`、`Ordered Qty`、`Total KW`、`Warehouse Name`。用于库存分配计算的仓库根据 `Warehouse Name` 在主清单中的 `Country` 归属；`W79 Store MGC PV`、`W79 Store MGC BTP` 和 `STORE-ES(W79)` 均映射为 `ES`，德国仓库保留 `DE` 归属。遇到未配置的新仓库名称时停止生成并报告该名称。数量为 0 的订单不输出。

库存扣减只处理 `CRD <= 今天 + 3 个自然月` 的订单，包括 CRD 已逾期但仍为 To be allocated 的订单。只有相同 `SKU + WH` 的 `Inventory Stock + DSP Available` 大于 0，并且该 SKU 会进入对应国家 PV 或 ESS+HP Sheet 时才参与扣减。扣减按订单 CRD 从早到晚执行：先减 Inventory Stock，不足部分再按 DSP 到货日期从近到远扣减；最多扣到可用数量为 0，不产生负库存。

`Allocation Deduction` Sheet 保留原订单字段，并增加 `WH`、`Stock Deducted`、`Transit Deducted`、`Deducted Qty`、`Remaining Qty` 和 `Deduction Detail`。没有当前库存的 SKU 不进入该 Sheet；有当前库存但库存和 DSP 合计不足时，未扣完数量写入 `Remaining Qty`。

## 7. 活动 SKU 过滤

SKU 满足以下任一条件即保留：

- Inventory Stock 非零。
- DSP 或 ODP 在途非零。
- ODP Domestic Stock 非零。

三类库存来源完全没有数量的 SKU，不进入网页和结果文件。To be allocated 本身不再创建库存 SKU 行。过滤是 SKU 级别，不是单行级别。

## 8. Excel 库存结果

输出 Sheet 为：

```text
TCL MW
SunPower MW
Conso
NL_PV
FR_PV
UK_PV
ES_PV
IT_PV
ESS+HP Stock
PV Stock in CN
ESS Stock in CN
Allocation Deduction
To be allocated
Removed SKU
```

`MW` 和 `_Transit Source Map` 为系统内部 Sheet，保留但隐藏；前者用于品牌 MW 汇总，后者用于网页恢复 DSP、ODP 和 MIXED 来源。

`Conso` 工作表放在 `NL_PV` 左侧，按 NL、FR、UK、ES、IT 的顺序合并五个国家 PV Sheet 的明细，保留 WH 区分国家，沿用国家 PV 的列、样式和 Location 默认隐藏设置，不跨国家合并 SKU。

可用库存和总库存各生成两个导出版本。原日期版保留每日到货列及月汇总；`_WeekMonth.xlsx` 版保留全部 Sheet，仅将国家 PV、Conso 和 ESS+HP Stock 的每日到货列汇总为 ISO 周（周一至周日，表头如 `2026-W49`），并保留按日历月汇总的 `2026-12 Total` 列。周与月分别统计同一批到货数量，不能相加；跨月周计入同一 ISO 周，各到货仍按实际日期归属月份。其他 Sheet、库存数量和扣减口径不变。网页随库存口径切换同时提供两版下载链接。

国家 PV Sheet 先按 `Brand` 降序、再在同一品牌内部按 `Bin` 数值升序显示；`Location` 列保留数据但默认隐藏。`ESS+HP Stock` 按国家 `WH` 和 `SKU` 合并为一行，并在 `Location` 中合并标记来源；整张表按 `Family` 升序、同一 Family 内按 `Model` 升序显示，相同 Model 再按 WH、SKU 排序。国家 PV、`ESS+HP Stock`、`TCL MW` 和 `SunPower MW` 不保留 `Removed list` 记录，也不显示 `Source` 列；`Removed SKU` 审计页仍保留这些记录及来源标记。

`To be allocated` 和 `Removed SKU` 使用统一的表头样式、筛选、首行冻结、列宽和数量格式。

导出数量最多保留三位小数；整数不显示尾随小数，零值固定显示为 `0`。

库存 Sheet 基础列顺序为：

```text
WH
Location
Brand
Family
Bin
Model
SKU
Connector
Cable Length
MOQ
Available QTY
MW
Stock
```

`ESS+HP Stock` 单独使用精简列，不导出 `Bin`、`Connector`、`Cable Length`、`MW`：

```text
WH | Location | Brand | Family | Model | SKU | MOQ | Available QTY | Stock
```

`ESS+HP Stock` 明细下方空两行，在 B:D 列追加 `Model | WH | Available QTY` 汇总。数据只来自上方实际导出的明细数量，按 Model、WH 合并；Model 和 WH 升序排列，同一 Model 只在第一条仓库行显示名称。每个 Model 末尾追加 `Model Total`，最后追加 `Grand Total`，并使用不同底色和加粗区分小计、总计。明细区的筛选范围不包含汇总；日维度及周/月版本都保留相同汇总，周/月转换只处理上方明细的在途列。

后面追加生成日期范围内的每日 DSP 在途列，表头格式为 `YYYY.M.D`。

`Location` 规则：Inventory 数量使用 Inventory 文件的 `Virtual warehouse name` 原值；DSP 数量使用 `In-transit Warehouse(Code)` 归一化后的 Arrival Plan 名称，例如 `Arrival Plan-SPUK(PVLFR027)` 输出为 `Arrival Plan-SPUK`。同一 `WH + SKU` 有多个 Location 时使用 ` / ` 合并；仅有 ODP 或待分配活动的 Location 不进入库存结果 Sheet。ESS+HP Stock 按每个国家的 `WH + SKU` 合并后使用该规则。

其中：

```text
Available QTY = Stock + DSP 日期在途合计
```

`Available QTY` 保留原 `Total QTY` 的计算方法和数值口径。

`MW` 保留原 `Total MW` 的计算方法和数值口径：

```text
PV MW = Available QTY × Bin ÷ 1,000,000
ESS/HP MW = 空白
```

原来的独立现货 MW 列不再输出；网页可视化仍可单独计算 StockMW。符合第 6 节条件的 To be allocated 数量会从 Excel 的 Stock、DSP 日期列、Available QTY 和 MW 中同步扣除。

## 9. MW 汇总 Sheet

`MW` Sheet 按 `WH + SKU` 汇总 PV，每个仓库、每个 SKU 一行，保留产品主数据字段，并同时保留每日、周、月到货 MW：

```text
Source | WH | Location | Brand | Family | Bin | Model | SKU | Connector | Cable Length | MOQ | Total MW | Stock MW | 每日到货 MW | 每周到货 MW | 每月到货 MW
```

计算规则：

```text
Stock MW = Inventory Stock × Bin ÷ 1,000,000
到货 MW = DSP 到货数量 × Bin ÷ 1,000,000
Total MW = Stock MW + 全部 DSP 到货 MW
```

每日 DSP 到货先保留日期列，再按 ISO 周和月份汇总。例如 2026-11-24、2026-11-25、2026-11-26 的到货，会合计到 `26-W48`，同时合计到 `2026-11`。ODP 不进入该 Sheet。`Total MW` 按输出精度保留三位小数后为 0 的 `WH + SKU` 行不输出；此前这类行可能因仅有待分配或 ODP 活动而被建立，但库存 Excel 的 MW 口径只使用 Inventory 和 DSP。

## 10. 品牌 MW 汇总 Sheet

分别生成 `TCL MW` 和 `SunPower MW`，基于扣减后的 `MW` 数据生成。每个 Sheet 仅保留对应品牌，并按 `WH + Family + Model + Connector + Cable Length` 汇总：

```text
WH | Family | Model | Connector | Cable Length | Stock MW | 每月到货 MW | Total MW
```

月份直接使用 `MW` 中的月度到货 MW，不重复累计每日或每周列。`All WH Total` 放在所有明细最上方；国家区块按各自 `Total MW` 合计降序排列，总量相同按国家代码升序。各国家区块的 `WH Total` 放在对应国家明细之前，每个国家内部按 `Bin` 数值升序排列，同 Bin 再按 Model、Family、Connector、Cable Length 升序。`Bin` 仅用于排序，不在 `TCL MW` 和 `SunPower MW` 中显示。`Total MW` 等于对应明细的 `Stock MW + 全部 DSP 到货 MW`，与 `MW` Sheet 的 `Total MW` 口径一致。

## 11. 网页可视化

网页数据同时保留 Inventory、DSP、ODP 三种状态：

- Inventory：Inventory 现货。
- Daily Supply Plan：DSP 在途。
- ODP：ODP 到货在途和 Domestic Stock。

总库存概览使用独立于下方趋势图的 `Category → Brand → Family` 筛选条件；任一侧的筛选不会改变另一侧的选择或结果。网页载入数据时统一排除 Family 为 `AC Charger`、`Cells`、`Marketing` 的记录。

网页曲线期初库存仍为：

```text
Stock + Domestic Stock
```

网页明细的可用数量继续按原逻辑计算：

```text
Available Qty = In-stock + 日期范围内在途 - To be allocated
```

总库存口径下仍不扣除待分配。支持 Daily、Weekly、Monthly 三种粒度，以及总计、按产品拆分、按仓库拆分三种曲线模式。ODP、MIXED 来源线继续保留。

## 12. 双引擎

JavaScript 引擎负责默认处理并直接将内存数据交给网页；Python Legacy 引擎生成相同的库存 Sheet，并通过可视化旁路数据恢复 Size、ODP 和来源明细，避免把 Size 或 ODP 数量写入库存 Sheet。
