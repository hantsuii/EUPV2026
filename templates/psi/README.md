# PSI 文件目录

- `sources/financial/Financial_202610.xlsb`：用户提供的十月财务库存原始文件，读取 October 页。
- `sources/movements/`、`purchase/`、`sales/`、`forecast/`：分别放出入库、采购单、销售订单和销售预测来源。
- `templates/psi_template.xlsx`：精简列结构的 PSI 模板。
- `registry.json`：网页默认文件路径。新增财务月份时在 financial 中登记月份与相对路径。
- 库存 SKU 主数据复用上一级的 `stock_template.xlsx`，不在项目内复制第二份。
- 项目 `PSI History/`：已完成 PSI 的历史存放位置。工作文件夹模式按 sources、templates、history 保存实际文件。

网页中点击“选择 PSI 工作文件夹”，生成时会保存原始来源、PSI 模板、Stock template 和历史输出。同名不同内容自动加版本号，内容相同的来源不重复复制。未选择工作文件夹时仍可下载 PSI，但浏览器不会将上传文件自动写入项目目录。

跨月：12 月选择已完成的 11 月 PSI，填写 12 月报告月份，上传新来源。已有历史保留；新来源替换当前和未来快照，未上传的采购、订单、预测可沿用旧快照。当前月份实际出入库必须有当月记录或明确确认无记录。

数量统一 MW。财务取原 MW 字段；标准业务来源若为件数，需要明确 Unit=件，并根据 Stock template 的 Bin 转换。不能确定单位或 Bin 时跳过该记录并列入 `待处理`，不猜测数量。

支持旧版八列目录 / 十二列月度 PSI 的承接与新版六列目录 / 七列月度 PSI。旧版的 Supply 已含 Transfer，迁移时先扣除调拨，避免重复。
