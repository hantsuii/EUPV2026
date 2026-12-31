# Cloudflare Pages 门户站点

这是静态门户，用于统一展示模块入口。

## 本地预览

在本目录下：

```powershell
cd D:\Project\portal-site
python tools/serve-preview.py
```

浏览器打开：`http://localhost:8766`

## 发布到 Cloudflare Pages

- 连接此仓库
- Build command: 留空（或 `echo ok`）
- Build output directory: `/`

## 配置模块

编辑 `modules.json`：
- 修改模块 `url` 到真实页面地址
- 新增模块时按相同结构追加对象

## 留言与反馈

主页反馈表单提交到 Cloudflare Pages Function：`/api/feedback`。

在 Cloudflare Pages 的 Settings → Environment variables 中配置以下任一种接收方式：

### 邮件（Resend）

- `RESEND_API_KEY`：Resend API Key（必需）
- `FEEDBACK_TO_EMAIL`：接收邮箱；未配置时默认使用 `nan02020@qq.com`
- `FEEDBACK_FROM_EMAIL`：发件地址；可选，正式环境建议使用已验证域名

### Webhook

- `FEEDBACK_WEBHOOK_URL`：Teams、Slack 或其他接受 `{ "text": "..." }` JSON 的 Webhook 地址

Webhook 优先于邮件。若服务端尚未配置，主页会提供发送到管理员邮箱的邮件链接作为回退。

## PSI 管理模块

入口：`modules/psi/psi-management.html`。按国家、仓库、SKU 计算 MW，月度只展示期初、Supply、Transfer、orders、月底库存、财务库存与差异。支持原始财务 xlsb，复用库存模块 SKU 映射。可载入上月 PSI 保留历史并只更新新月份来源；缺财务时暂用计算库存并标记。来源和模板在 `templates/psi/`，历史在 `PSI History/`；选择浏览器工作文件夹后自动保存版本。其他四类来源支持 PSI 标准输入格式。规则见 `logic/psi-management.md`。

本地预览可运行 `python tools/serve-preview.py`，避免 Windows 将 JavaScript 误标为 text/plain。临时依赖、缓存和验证图片已移出 Git，Excel 读写库集中在 `modules/shared/vendor/`。

## 可用库存分析模块

新增页面：`available-stock-analysis.html`

功能：
- 上传必填文件：`Inventory Step1`、`Stock 模板`
- 上传可选文件：`DailySupplyPlan`、`EUPV ODP MASTER`、`Orderfile_Base_Realtime`
- 库存分析只使用浏览器端 JavaScript 引擎，库存工作簿在本地处理
- 输出并下载 `stock_output_YYYYMMDD.xlsx`

### 自动保存 GitHub 历史

库存分析生成文件后，会自动将 `Stock_YYYYMMDD.xlsx` 上传到仓库的 `Stcok History` 目录；同一天重复生成会更新当天文件。页面中的仓库已预填为 `hantsuii/EUPV2026`，首次使用时填写 GitHub Token 并点击“保存配置”。Token 需要目标仓库的 Contents 读写权限（Fine-grained token 只需授予该仓库）。未填写 Token 时仍可正常下载本地文件。

仓库内附带：
- 处理代码：`modules/stock/available-stock-analysis.js`、`modules/stock/stock-analysis-js.js`
- 模板文件：`templates/stock_template.xlsx`
- 生成的库存 Sheet 会优先按 SKU 从 `SKU` sheet 匹配，Product 检索标签显示 `Model | Connector + Cable Length`；`Size` 仅用于网页筛选
- Inventory、Daily Supply Plan、ODP、To be allocated 四个来源均无数量的 SKU，不进入生成的 `stock` 和页面展示
- 取数、计算和呈现规则汇总：`logic/`；引擎、回退、过滤和验证记录见 `logic/说明.md`

## ODP 发运与航线分析模块

新增页面：`modules/odp/odp-shipping-analysis.html`

- 合并当前 PV、H2-2025 与 H1-2025 历史数据，并按 TCL Reference 去重
- 自动排除 Quantity 小于等于 0 的记录
- 按 ATD 日期范围统计 POL 到目的港的实际航程
- 航线默认需累计至少 10 柜且至少 5 个独立航次
- 展示订单月、发货月、到货月产品汇总，以及航线最小、平均、最大航程与经验 P90
- 三个月度分析支持月份范围筛选，发货月与到货月区分实际和预测
- 可使用库存 SKU 工作簿统一映射 Product Model
- 可下载与 Assumption ATP 列结构兼容的 P90 预测表
- 提供航次级准时发货、到港延误、ETA 准确率和运输周期绩效
- 提供可维护的港口标准名称映射，并支持 JSON 导入、导出

## 配送地址地图模块

入口：`modules/delivery-map/delivery-address-map.html`

- 读取 `Order details` 工作表，按 `Model` 多选和 `SO Create Date` 日期范围筛选；缺少该日期列时回退到 `Order Date`
- 使用 `Ship to Country`、`Ship to Area`、`Ship to City`、`Ship to Detail Address` 和 `Zip` 组成配送地址
- 地址仅在用户勾选确认并点击定位后，经同源 `/api/geocode` 代理发送给 Photon；Photon 不可用时回退到 OpenStreetMap Nominatim。Cloudflare Pages 部署时请求会经过 Cloudflare。每批最多 120 个地址且查询间隔至少 1.2 秒。EUPV2026 不会持久保存查询地址；客户名和订单号不发送。个人或机密地址不要用外部地理编码
- 地图瓦片通过 `/api/map-tile` 同源代理加载，按当前视口请求并保留 OpenStreetMap 署名；本地预览服务器也支持该代理
- 若源表含纬度和经度列，则直接使用源坐标

## 销售预测分析模块

新增页面：`modules/forecast/forecast-analysis.html`

- 上传包含 `Data` 工作表的 FCST KPI `.xlsx` 或 `.xlsm` 文件并在浏览器本地分析
- 将 Series 所在月份定义为 M+1，支持 M+1、M+3、M+6、M+1～M+3 和 M+1～M+6
- 官方口径中，M+1 与 M+1～M+3 使用 MW，其余周期使用 MW Weighted
- 仅评价已经完整结束的月份，并分别展示 WAPE、预测准确率、Bias 和 ±20% 命中率
- 默认比较 PV、ESS、HP 的所有地区总计，可按 Sales Region 下钻
- 对比 MW 与 MW Weighted 的 WAPE，显示样本数、缺失匹配及相同维度记录检查
- 按各预测周期的截止月份展示 M+1、M+3、M+6、M+1～M+3、M+1～M+6 的 WAPE 准确率趋势
- 当前筛选结果与趋势图均支持按预测 Series 选择数据起始月份；M+3、M+6、M+1～M+3、M+1～M+6 会分别从对应的截止月份开始显示，不归入起始月份
- 趋势图支持曲线和 Sales Region 筛选；权重效果与地区对比各自支持产品类别和起止月份筛选
- 支持下载当前筛选条件下的分析明细 CSV

## 组件预测与实际销售模块

新增页面：`modules/forecast-sales/forecast-sales-analysis.html`

- 同时上传Country FCST和EU DG销售工作簿，仅在浏览器本地处理
- 按地区、月份和统一组件分类比较FCST、已开票实际及confirm订单
- TCL与SunPower分开，CFP与非CFP分开，同一核心版型内合并相邻功率档
- 展示1个月、3个月和6个月销售速率、产品地区热力图及历史预测准确率
- 根据历史Bias、预测准确率和近期实际速度计算透明的月均需求参考
