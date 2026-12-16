# PSI 管理（第二版）

入口：modules/psi/psi-management.html。目录：templates/psi，历史：PSI History。界面可选择本地工作文件夹，将来源、模板和历史输出真实保存到磁盘。

## 展示与计算

输出目录只有 Region、Stock location、Brand、Model、SKU NO.、Bins。删除库存国家、Order items；保留国家、仓库、SKU 粒度。
每月只展示期初库存、Supply、Transfer、orders、计算月底库存、财务月底库存、差异。

Supply 本月为已确认入库 MW；未来为预计在该月入库的有效采购剩余 MW。Transfer 本月为已确认调入减调出，独立参与库存，不重复包含在 Supply。orders 本月为已确认出库；未来为未出库销售订单全额加算法预测 MW。未入库和未出库数量扣除已完成量，避免与单据重复。

计算月底库存＝期初＋Supply＋Transfer－orders，保留负数。差异＝计算库存－同月底财务库存。所有运算使用 MW，不比较货币金额。

预测＝销售填报 MW×实现概率×修正系数；可选系数默认为 1。尚无完整历史预测样本，未自动进行历史校准。订单不做概率加权。

## 原始库存移动表

出入库来源可直接上传 Stock Movement Records。当前 PSI 只计算 Category 为 PV 的组件；Category 为 HP 或 ESS 的记录暂不计算。导入时先排除 Sales Organization 为 China、Business Planning Department 的记录，排除 Source type 为 Purchase order、Purchase return order 的记录，并排除 Warehouse Name 包含 Arrival Plan 的记录。

Delivery Notice 作为销售出库，DN Return Form 作为销售退货入库。国家优先由 Sales Organization 识别；UPP、Distributors 等不能直接识别的组织，按 `templates/psi/warehouse_country_map.csv` 中的 Warehouse Name 映射。选择 PSI 工作文件夹后，该 CSV 会放在工作文件夹根目录，使用者可直接维护，生成时优先读取工作文件夹版本。

Source type 为 Transferring Order No.、Write-Off Order、Surplus Order 时，Business type 为 Purchase Transfer (Out) 的记录排除；Purchase Transfer (In) 和采购调拨（跨法人）入库归入 Supply；其余按 Quantity 正负归入 Transfer，正数为调入、负数为调出。Quantity 为 PC/EA 时通过 Stock template 的 Bin 换算为 MW，Posting Date 作为确认日期。若 SKU 缺少 Bin 或数量单位无法换算为 MW，则跳过该行，不中断整批导入，并将来源、原始行、单据号、SKU、仓库、原始数量、单位和原因写入生成文件的 `待处理` 页。财务 SKU 映射问题及待财务确认的期初承接也汇总在该页。

## 财务库存

原始 xlsb 通过与其他模块共用的 SheetJS 读取，按月份选择 October、November 等页。仅 CLASS=PV。排除 Destination Org 为 In-Transit、PV20-香港、-、数字 0 或空白；数字 0 在财务表中的显示可为 -。
国家使用 Destination Org，不使用 Operating Unit 或 Destination Org-可售。保留 W73-法国等未被用户排除的位置，不套用库存可售分析的额外排除规则。

SKU 取物料，数量使用财务原 MW；按国家、仓库、SKU 汇总所有年龄桶，不叠加 CNY 和 EUR。Model、Bin、Brand 调用库存模块共享导出的 buildSkuLookup，SKU 主表优先，Legacy Mapping Product 补充。未匹配 SKU 保留财务数量并列校验，不套用 Remove-list 的数量排除。

十月验证控制：662 条 PV，排除 18 条 In-Transit、9 条香港、8 条 0 库位；纳入 627 条，336 个 SKU，477 个仓库/SKU 组合，534.379213 MW。8 个 SKU 未匹配或缺 Model/Bin，保留并提示。

## 跨月承接

1. 在 Excel 完成并保存 11 月 PSI；确保重算结果已保存。
2. 12 月在网页选择该文件，报告月份选择 12 月，上传新来源。
3. 11 月供给、调拨、订单与计算库存保留。12 月实际单据替换旧预测，未来月份继续滚动，历史不删除。
4. 12 月期初优先取 11 月月底财务库存。没有时可取 11 月计算库存，并在期初承接与待处理页标记待财务确认。
5. 财务到齐后重新生成：补 11 月财务库存及差异，更新 12 月期初；不改 11 月原计算结果。

新上传的业务来源视为当前及未来的完整快照，替换该区间；过去来源保留。未上传采购、销售、预测时沿用旧快照。实际出入库不能仅凭过去月份来源推定本月为零；需要本月记录或明确勾选无记录。财务来源替换所读取月份。

兼容第一版八列目录、十二列月度结构，迁移时从旧 Supply 扣除 Transfer，再合并消费列为 orders。第一版若为件数，按 Stock template Bin 换算为 MW；未知 Bin 时不猜测。

## 保存与容量

选择本地文件夹后自动保存 sources/类型/月份/原文件、templates/psi_template.xlsx、templates/stock_template.xlsx、history/PSI_YYYYMM.xlsx。同名不同内容生成版本号，相同来源不重复复制。没有选择文件夹时只下载输出，上传文件不会自动写回站点仓库。默认来源在 templates/psi/registry.json 登记。

标准输入每类预留 3000 行，超过时拒绝生成以避免漏数。原始财务文件已接入；其余四类支持标准输入页，未知原始字段格式需要样本后继续适配。财务日期保留 Excel 数字序列，避免当地午夜时区转换导致跨月偏移。

## 文件清理与验证

临时 node_modules 曾被 Git 跟踪，第二版移出索引并删除目录链接；外部依赖运行时未删除或修改。tmp、编译缓存、验证图片、旧 PSI 模板和重复解压包移到项目外备份。独立技能包、原始来源、历史输出、Python 回退保留。

ExcelJS 与 SheetJS 集中在 modules/shared/vendor，所有使用它们的模块改为共用同一份。PSI 翻译合并进页面；库存与 ODP 七个无调用函数删除。源码、模板构建与必要回归测试保留。忽略规则防止临时依赖再次进入仓库。

验证入口：tests/psi-model.test.js、tests/psi-browser.mjs、tests/psi-workbook.ps1、tests/stock-cn-export.test.js、tests/order-comparison.test.js、tests/portal-smoke.mjs。模板使用 Artifact Tool 构建，工具在 tools/build-psi-template.mjs；预览使用 tools/serve-preview.py 显式设置 JavaScript MIME。
