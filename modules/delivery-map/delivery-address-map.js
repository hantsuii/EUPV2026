const DELIVERY_MAP_I18N = {
  zh: {
    pageTitle:"配送地址地图", pageSubtitle:"上传订单明细，按 Model 与订单创建日期筛选，再查看对应的配送地址。", backHome:"← 返回工作台", sourceTitle:"订单数据", fileLabel:"订单工作簿（包含 Order details sheet）", loadWorkbook:"读取订单明细", statusInitial:"请选择包含 Order details sheet 的工作簿。", filterTitle:"筛选条件", modelFilter:"Model（可多选）", modelSearch:"搜索 Model", allModels:"全部 Model", selectedModels:"已选 {count}/{total} 个 Model", selectAll:"全选可见项", clearAll:"清空可见项", startDate:"开始日期（SO Create Date）", endDate:"结束日期", apply:"应用筛选", mapTitle:"配送地址地图", visibleOrders:"筛选订单数", visibleAddresses:"不同配送地址", mappedAddresses:"已定位地址", pendingAddresses:"未定位地址", mapHelp:"点位根据完整配送地址解析；相同坐标会合并显示，可点击地图标记查看地址和订单数。", tileAttribution:"底图：© OpenStreetMap contributors", reportMapIssue:"报告地图问题", privacyTitle:"地址地理编码与隐私", privacyText:"只有在点击定位并确认后，当前筛选到的配送地址字段才会发送给外部 Photon 服务解析坐标；客户名和订单号不会发送。若这些地址属于个人或机密数据，请勿使用外部解析。", photonLink:"Photon 项目说明", consentLabel:"我确认可以将当前筛选结果中的配送地址发送给 Photon 服务定位。", locate:"定位当前地址", continueLocate:"继续定位下一批", clearCache:"清除本机坐标缓存", providerNote:"Photon 公共演示服务会限制过量请求；每次最多解析 120 个新地址，完成后可继续下一批。地图只加载当前视口所需的底图。", addressListTitle:"配送地址明细", hModel:"Model", hCountry:"国家", hArea:"地区", hCity:"城市", hAddress:"详细地址", hZip:"邮编", hLines:"订单行数", hQuantity:"Ordered Qty 合计", hLocation:"地图定位", locationFound:"已定位", locationMissing:"未定位", locationNoAddress:"无地址字段", sourceCoordinate:"使用源经纬度", noData:"暂无符合条件的订单。", noWorkbook:"请先读取订单工作簿。", noModel:"请选择至少一个 Model。", invalidRange:"开始日期不能晚于结束日期。", mapUnavailable:"地图组件加载失败，请检查网络连接。", workbookReady:"已读取 {rows} 行订单，找到 {models} 个 Model，日期范围 {start} 至 {end}。", uploadFailed:"读取失败：{error}", missingColumns:"缺少必要字段：{fields}。需要 Model、SO Create Date（或 Order Date）和配送地址字段。", noRows:"筛选条件下没有订单。", consentRequired:"请先确认地址可以发送到 Photon，再开始定位。", geocodeStart:"开始定位 {count} 个地址；每批最多处理 {limit} 个。", geocodeProgress:"正在定位 {current}/{total}：{address}", geocodeDone:"本批完成：新增定位 {mapped} 个，未匹配 {missed} 个；筛选结果尚有 {remaining} 个未尝试地址。", geocodeComplete:"定位完成：新增 {mapped} 个地址，未匹配 {missed} 个。", geocodeNetworkError:"地址定位服务暂不可用：{error}", geocodeNoMatch:"未匹配", cacheCleared:"本机坐标缓存已清除。", clearConfirm:"清除本机缓存的地址坐标？", statusWorking:"正在读取工作簿…", selectedAddressCount:"{count} 个地址", addressOrders:"订单行数：{count}", addressModels:"Model：{models}", addressQuantity:"Ordered Qty：{quantity}", emptyAddress:"地址字段为空", tileError:"地图底图暂不可用。", noPhotonResult:"Photon 未返回坐标。"
  },
  en: {
    pageTitle:"Delivery Address Map", pageSubtitle:"Upload order details, filter by Model and order creation date, and view the matching delivery addresses.", backHome:"← Back to Home", sourceTitle:"Order Data", fileLabel:"Order workbook (with an Order details sheet)", loadWorkbook:"Load Order Details", statusInitial:"Select a workbook that contains an Order details sheet.", filterTitle:"Filters", modelFilter:"Model (multi-select)", modelSearch:"Search Model", allModels:"All Models", selectedModels:"Selected {count}/{total} Models", selectAll:"Select visible", clearAll:"Clear visible", startDate:"Start Date (SO Create Date)", endDate:"End Date", apply:"Apply Filters", mapTitle:"Delivery Address Map", visibleOrders:"Filtered Orders", visibleAddresses:"Unique Addresses", mappedAddresses:"Located Addresses", pendingAddresses:"Unlocated Addresses", mapHelp:"Pins use the full delivery address. Addresses at the same coordinates are grouped; select a pin to view the addresses and order count.", tileAttribution:"Map data: © OpenStreetMap contributors", reportMapIssue:"Report a map issue", privacyTitle:"Address Geocoding & Privacy", privacyText:"Only after you click Locate and confirm will the filtered delivery address fields be sent to the external Photon service for coordinates. Customer names and order numbers are not sent. Do not use external geocoding if these addresses are personal or confidential data.", photonLink:"Photon project information", consentLabel:"I confirm that the delivery addresses in the current filter may be sent to Photon for geocoding.", locate:"Locate Filtered Addresses", continueLocate:"Continue with Next Batch", clearCache:"Clear Local Coordinate Cache", providerNote:"Photon's public demo service may throttle excessive requests. Each run processes at most 120 new addresses; continue with another batch afterward. The map loads tiles for the current viewport only.", addressListTitle:"Delivery Address Details", hModel:"Model", hCountry:"Country", hArea:"Area", hCity:"City", hAddress:"Detail Address", hZip:"Postcode", hLines:"Order Lines", hQuantity:"Total Ordered Qty", hLocation:"Map Status", locationFound:"Located", locationMissing:"Not Located", locationNoAddress:"No Address Fields", sourceCoordinate:"Source Coordinates", noData:"No matching orders.", noWorkbook:"Load an order workbook first.", noModel:"Select at least one Model.", invalidRange:"Start date must be on or before end date.", mapUnavailable:"The map library did not load. Check your network connection.", workbookReady:"Loaded {rows} order rows, {models} Models, date range {start} to {end}.", uploadFailed:"Failed to read the workbook: {error}", missingColumns:"Required fields are missing: {fields}. Model, SO Create Date (or Order Date), and delivery address fields are required.", noRows:"No orders match the filters.", consentRequired:"Confirm that the addresses may be sent to Photon before locating them.", geocodeStart:"Locating {count} addresses; up to {limit} will be processed in this batch.", geocodeProgress:"Locating {current}/{total}: {address}", geocodeDone:"Batch complete: {mapped} newly located, {missed} unmatched; {remaining} filtered addresses have not been attempted yet.", geocodeComplete:"Geocoding complete: {mapped} newly located, {missed} unmatched.", geocodeNetworkError:"The geocoding service is unavailable: {error}", geocodeNoMatch:"No Match", cacheCleared:"The local coordinate cache has been cleared.", clearConfirm:"Clear the address coordinates cached on this device?", statusWorking:"Reading workbook…", selectedAddressCount:"{count} addresses", addressOrders:"Order lines: {count}", addressModels:"Models: {models}", addressQuantity:"Ordered Qty: {quantity}", emptyAddress:"Address fields are empty", tileError:"Map tiles are temporarily unavailable.", noPhotonResult:"Photon did not return coordinates."
  }
};
DELIVERY_MAP_I18N.zh.filtersApplied = "筛选完成：{rows} 行订单，{addresses} 个不同地址。";
DELIVERY_MAP_I18N.en.filtersApplied = "Filters applied: {rows} order rows across {addresses} unique addresses.";
DELIVERY_MAP_I18N.zh.mapHelp="先按完整地址定位；无结果时依次回退到邮编/城市、城市、地区。地址列表会标明定位依据，城市和地区为约略位置；点大小按 Quantity 合计缩放。";
DELIVERY_MAP_I18N.en.mapHelp="Locations try the full address, then postcode/city, city, and region. The list labels approximate fallbacks; marker size scales with total Quantity.";
DELIVERY_MAP_I18N.zh.providerNote="Photon 不可用时自动改用 OpenStreetMap Nominatim；每批最多 120 个地址，查询间隔至少 1.2 秒。网络或服务端临时错误会自动重试最多 2 次。地区回退只表示地区范围，不代表具体配送点。";
DELIVERY_MAP_I18N.en.providerNote="If Photon is unavailable, the map falls back to OpenStreetMap Nominatim. Batches are limited to 120 addresses with at least 1.2 seconds between queries. Temporary network or server errors are retried up to 2 times. A region fallback is approximate.";
DELIVERY_MAP_I18N.zh.regionFilter="Region（可多选）"; DELIVERY_MAP_I18N.en.regionFilter="Region (multi-select)";
DELIVERY_MAP_I18N.zh.batchSizeLabel="每批定位数量（最多 120）"; DELIVERY_MAP_I18N.en.batchSizeLabel="Addresses per batch (up to 120)";
DELIVERY_MAP_I18N.zh.exportUnmatched="导出未匹配地址"; DELIVERY_MAP_I18N.en.exportUnmatched="Export unmatched addresses";
DELIVERY_MAP_I18N.zh.noUnmatched="当前筛选没有已尝试但未匹配的地址。"; DELIVERY_MAP_I18N.en.noUnmatched="No attempted but unmatched addresses in the current filter.";
DELIVERY_MAP_I18N.zh.regionAll="全部 Region"; DELIVERY_MAP_I18N.en.regionAll="All Regions";
DELIVERY_MAP_I18N.zh.precisionFull="完整地址查询"; DELIVERY_MAP_I18N.en.precisionFull="Full-address query";
DELIVERY_MAP_I18N.zh.precisionPostcode="邮编/城市回退"; DELIVERY_MAP_I18N.en.precisionPostcode="Postcode/city fallback";
DELIVERY_MAP_I18N.zh.precisionCity="城市回退（约略位置）"; DELIVERY_MAP_I18N.en.precisionCity="City fallback (approximate)";
DELIVERY_MAP_I18N.zh.precisionArea="地区回退（约略位置）"; DELIVERY_MAP_I18N.en.precisionArea="Region fallback (approximate)";
DELIVERY_MAP_I18N.zh.allocationFilter="Allocation Status（可多选）"; DELIVERY_MAP_I18N.en.allocationFilter="Allocation Status (multi-select)";
DELIVERY_MAP_I18N.zh.allocationAll="全部 Allocation Status"; DELIVERY_MAP_I18N.en.allocationAll="All Allocation Statuses";
DELIVERY_MAP_I18N.zh.blankStatus="（空白）"; DELIVERY_MAP_I18N.en.blankStatus="(blank)";
DELIVERY_MAP_I18N.zh.photonTimeout="地址定位代理请求超时（15 秒）"; DELIVERY_MAP_I18N.en.photonTimeout="Geocoding proxy request timed out (15 seconds)";
DELIVERY_MAP_I18N.zh.photonNetworkError="地址定位代理连接失败（连接异常或被浏览器策略拦截）：{detail}"; DELIVERY_MAP_I18N.en.photonNetworkError="Geocoding proxy connection failed (connection issue or browser policy): {detail}";
DELIVERY_MAP_I18N.zh.photonResponseError="地址定位代理响应无法读取：{detail}"; DELIVERY_MAP_I18N.en.photonResponseError="Could not read the geocoding proxy response: {detail}";
DELIVERY_MAP_I18N.zh.photonRequestFailed="地址定位代理请求失败"; DELIVERY_MAP_I18N.en.photonRequestFailed="Geocoding proxy request failed";
DELIVERY_MAP_I18N.zh.privacyText="只有在点击定位并确认后，当前筛选到的配送地址才会通过本站同源代理转发给 Photon；Photon 不可用时会改用 OpenStreetMap Nominatim。使用 Cloudflare Pages 部署时，请求会经过 Cloudflare。EUPV2026 不会持久保存查询地址；客户名和订单号不会发送。个人或机密地址不要使用外部地理编码。";
DELIVERY_MAP_I18N.en.privacyText="Only after you click Locate and confirm, filtered delivery addresses are forwarded through this site's same-origin proxy to Photon, with OpenStreetMap Nominatim as a fallback. On Cloudflare Pages, the request passes through Cloudflare. EUPV2026 does not persist the address queries; customer names and order numbers are not sent. Do not use external geocoding for personal or confidential addresses.";
DELIVERY_MAP_I18N.zh.consentLabel="我确认当前筛选结果中的配送地址可以经本站代理（Cloudflare Pages 部署时会经过 Cloudflare）转发给 Photon 或 OpenStreetMap Nominatim 定位。";
DELIVERY_MAP_I18N.en.consentLabel="I confirm these filtered delivery addresses may be forwarded through this site's proxy (via Cloudflare on Cloudflare Pages) to Photon or OpenStreetMap Nominatim for geocoding.";
window.PAGE_I18N = DELIVERY_MAP_I18N;

(function () {
  const CACHE_KEY = "eupv_delivery_map_coords_v2";
  const GEOCODER_URL = "/api/geocode";
  const MAX_BATCH = 120;
  const REQUEST_GAP_MS = 1200;
  const REQUEST_RETRY_DELAYS_MS = [1500, 4000];
  const fileInput = document.getElementById("orderFile");
  const loadBtn = document.getElementById("loadBtn");
  const statusEl = document.getElementById("status");
  const modelFilter = document.getElementById("modelFilter");
  const regionFilter = document.getElementById("regionFilter");
  const allocationFilter = document.getElementById("allocationFilter");
  const batchSizeInput = document.getElementById("batchSize");
  const exportUnmatchedBtn = document.getElementById("exportUnmatchedBtn");
  const startDateInput = document.getElementById("startDate");
  const endDateInput = document.getElementById("endDate");
  const applyBtn = document.getElementById("applyBtn");
  const locateBtn = document.getElementById("locateBtn");
  const consentInput = document.getElementById("externalConsent");
  const clearCacheBtn = document.getElementById("clearCacheBtn");
  const addressTable = document.getElementById("addressTable");
  const visibleOrderKpi = document.getElementById("orderKpi");
  const addressKpi = document.getElementById("addressKpi");
  const mappedKpi = document.getElementById("mappedKpi");
  const pendingKpi = document.getElementById("pendingKpi");
  let sourceRows = [];
  let modelOptions = [];
  let selectedModels = new Set();
  let regionOptions = [];
  let selectedRegions = new Set();
  let allocationOptions = [];
  let selectedAllocationStatuses = new Set();
  let filteredRows = [];
  let addressGroups = [];
  let geocodeCache = readCache();
  let map = null;
  let markerLayer = null;
  let statusKey = "statusInitial";
  let statusParams = {};
  let renderingId = 0;
  let geocoding = false;

  function tr(key, params) {
    if (window.appI18n) return window.appI18n.text(key, params || {});
    const lang = localStorage.getItem("app_lang") === "en" ? "en" : "zh";
    let value = DELIVERY_MAP_I18N[lang][key] || key;
    Object.keys(params || {}).forEach((name) => { value = value.replace(new RegExp("\\{" + name + "\\}", "g"), String(params[name])); });
    return value;
  }

  function setStatus(key, params) {
    statusKey = key;
    statusParams = params || {};
    statusEl.textContent = tr(statusKey, statusParams);
  }

  function lockFilterControls(locked) {
    loadBtn.disabled = locked;
    fileInput.disabled = locked;
    applyBtn.disabled = locked || !sourceRows.length;
    startDateInput.disabled = locked || !sourceRows.length;
    endDateInput.disabled = locked || !sourceRows.length;
    clearCacheBtn.disabled = locked;
    modelFilter.style.pointerEvents = locked ? "none" : "";
    regionFilter.style.pointerEvents = locked ? "none" : "";
    allocationFilter.style.pointerEvents = locked ? "none" : "";
    modelFilter.setAttribute("aria-disabled", String(locked));
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "\"":"&quot;", "'":"&#39;" }[char]));
  }

  function normalizeText(value) {
    return String(value == null ? "" : value).trim().replace(/\s+/g, " ");
  }

  function normalizeHeader(value) {
    return normalizeText(value).toLowerCase().replace(/[_\-]+/g, " ");
  }

  function dateString(value) {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return value.getUTCFullYear() + "-" + String(value.getUTCMonth() + 1).padStart(2, "0") + "-" + String(value.getUTCDate()).padStart(2, "0");
    }
    if (typeof value === "number" && Number.isFinite(value) && window.XLSX && XLSX.SSF && XLSX.SSF.parse_date_code) {
      const parsed = XLSX.SSF.parse_date_code(value);
      if (parsed && parsed.y && parsed.m && parsed.d) return parsed.y + "-" + String(parsed.m).padStart(2, "0") + "-" + String(parsed.d).padStart(2, "0");
    }
    const text = normalizeText(value);
    const iso = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (iso) return iso[1] + "-" + String(iso[2]).padStart(2, "0") + "-" + String(iso[3]).padStart(2, "0");
    const numeric = Number(text);
    if (text && Number.isFinite(numeric) && numeric > 20000 && numeric < 80000 && window.XLSX && XLSX.SSF && XLSX.SSF.parse_date_code) {
      const parsed = XLSX.SSF.parse_date_code(numeric);
      if (parsed && parsed.y && parsed.m && parsed.d) return parsed.y + "-" + String(parsed.m).padStart(2, "0") + "-" + String(parsed.d).padStart(2, "0");
    }
    const parsedDate = text ? new Date(text) : null;
    if (parsedDate && !Number.isNaN(parsedDate.getTime())) return parsedDate.getUTCFullYear() + "-" + String(parsedDate.getUTCMonth() + 1).padStart(2, "0") + "-" + String(parsedDate.getUTCDate()).padStart(2, "0");
    return "";
  }

  function toCoordinate(value) {
    if (value == null || String(value).trim() === "") return null;
    const number = Number(String(value).trim().replace(",", "."));
    return Number.isFinite(number) ? number : null;
  }

  function validCoordinates(lat, lon) {
    return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  }

  function needsGeocoding(group) {
    return !group.coords && Boolean(group.query) && (!group.hash || !Object.prototype.hasOwnProperty.call(geocodeCache, group.hash));
  }

  function findColumn(headers, candidates) {
    for (const candidate of candidates) {
      const index = headers.findIndex((header) => normalizeHeader(header) === candidate);
      if (index >= 0) return index;
    }
    return -1;
  }

  function identifySheet(workbook) {
    const requested = workbook.SheetNames.find((name) => normalizeHeader(name) === "order details");
    if (requested) return requested;
    for (const name of workbook.SheetNames) {
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[name], { header:1, raw:true, defval:null, blankrows:false });
      for (let r = 0; r < Math.min(rows.length, 20); r++) {
        const headers = rows[r] || [];
        const model = findColumn(headers, ["model"]);
        const date = findColumn(headers, ["so create date", "order date"]);
        if (model >= 0 && date >= 0 && findColumn(headers, ["ship to country", "country"]) >= 0) return name;
      }
    }
    return null;
  }

  function findHeaderRow(rows) {
    for (let r = 0; r < Math.min(rows.length, 30); r++) {
      const headers = rows[r] || [];
      if (findColumn(headers, ["model"]) >= 0 && findColumn(headers, ["so create date", "order date"]) >= 0) return r;
    }
    return -1;
  }

  function parseOrderRows(rows, headerRow) {
    const headers = rows[headerRow] || [];
    const columns = {
      model:findColumn(headers, ["model"]),
      region:findColumn(headers, ["region", "sales region"]),
      allocationStatus:findColumn(headers, ["allocation status"]),
      date:findColumn(headers, ["so create date", "order date"]),
      country:findColumn(headers, ["ship to country", "country"]),
      area:findColumn(headers, ["ship to area", "ship to state", "state", "region"]),
      city:findColumn(headers, ["ship to city", "city"]),
      address:findColumn(headers, ["ship to detail address", "ship to address", "delivery address", "address"]),
      zip:findColumn(headers, ["zip", "postcode", "postal code", "postal"]),
      quantity:findColumn(headers, ["ordered qty", "quantity", "qty"]),
      latitude:findColumn(headers, ["latitude", "ship to latitude", "delivery latitude"]),
      longitude:findColumn(headers, ["longitude", "ship to longitude", "delivery longitude"])
    };
    const required = [];
    if (columns.model < 0) required.push("Model");
    if (columns.date < 0) required.push("SO Create Date / Order Date");
    if (columns.country < 0 && columns.area < 0 && columns.city < 0 && columns.address < 0 && columns.zip < 0) required.push("Ship to address fields");
    if (required.length) throw new Error(tr("missingColumns", { fields:required.join(", ") }));

    const result = [];
    for (let i = headerRow + 1; i < rows.length; i++) {
      const row = rows[i] || [];
      const model = normalizeText(row[columns.model]);
      const region = columns.region >= 0 ? normalizeText(row[columns.region]) : "";
      const allocationStatus = columns.allocationStatus >= 0 ? normalizeText(row[columns.allocationStatus]) : "";
      const date = dateString(row[columns.date]);
      if (!model && !date) continue;
      const country = columns.country >= 0 ? normalizeText(row[columns.country]) : "";
      const area = columns.area >= 0 ? normalizeText(row[columns.area]) : "";
      const city = columns.city >= 0 ? normalizeText(row[columns.city]) : "";
      const detailAddress = columns.address >= 0 ? normalizeText(row[columns.address]) : "";
      const zip = columns.zip >= 0 ? normalizeText(row[columns.zip]) : "";
      const latitude = columns.latitude >= 0 ? toCoordinate(row[columns.latitude]) : null;
      const longitude = columns.longitude >= 0 ? toCoordinate(row[columns.longitude]) : null;
      const queryParts = [detailAddress, zip, city, area, country].filter(Boolean);
      const query = queryParts.join(", ");
      const quantity = columns.quantity >= 0 ? (Number(row[columns.quantity]) || 0) : 0;
      result.push({ model, region, allocationStatus, date, country, area, city, detailAddress, zip, quantity, query, locationKey:query.toLowerCase().replace(/\s+/g, " "), sourceLat:latitude, sourceLon:longitude });
    }
    return result;
  }

  function readCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}"); } catch { return {}; }
  }

  function saveCache() {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(geocodeCache)); } catch { /* The current session still keeps resolved coordinates in memory. */ }
  }

  async function hashAddress(value) {
    if (!window.crypto || !window.crypto.subtle) return "";
    const bytes = new TextEncoder().encode(value);
    const digest = await window.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  function setModelFilterLabel() {
    const text = selectedModels.size === modelOptions.length
      ? tr("allModels")
      : tr("selectedModels", { count:selectedModels.size, total:modelOptions.length });
    const label = modelFilter.querySelector(".model-filter-toggle span");
    if (label) label.textContent = text;
  }

  function renderModelFilter() {
    const options = modelOptions.map((model) => {
      const checked = selectedModels.has(model) ? " checked" : "";
      return '<label class="model-filter-option" data-search="' + escapeHtml(model.toLowerCase()) + '"><input type="checkbox" value="' + escapeHtml(model) + '"' + checked + '><span>' + escapeHtml(model) + '</span></label>';
    }).join("");
    modelFilter.innerHTML = '<label>' + escapeHtml(tr("modelFilter")) + '</label><button class="model-filter-toggle secondary" type="button"><span></span></button><div class="model-filter-menu" popover="manual"><input class="model-filter-search" type="text" placeholder="' + escapeHtml(tr("modelSearch")) + '"><div class="model-filter-actions"><button class="secondary model-select-all" type="button">' + escapeHtml(tr("selectAll")) + '</button><button class="secondary model-clear-all" type="button">' + escapeHtml(tr("clearAll")) + '</button></div><div class="model-filter-options">' + (options || '<span class="model-filter-option">' + escapeHtml(tr("noData")) + '</span>') + '</div><button class="model-filter-apply" type="button">' + escapeHtml(tr("apply")) + '</button></div>';
    setModelFilterLabel();
  }

  function renderRegionFilter() {
    const options = regionOptions.map((region) => '<label class="model-filter-option"><input type="checkbox" value="' + escapeHtml(region) + '"' + (selectedRegions.has(region) ? ' checked' : '') + '><span>' + escapeHtml(region) + '</span></label>').join("");
    const label = selectedRegions.size === regionOptions.length ? tr("regionAll") : tr("selectedModels", {count:selectedRegions.size,total:regionOptions.length});
    regionFilter.innerHTML = '<label>' + escapeHtml(tr("regionFilter")) + '</label><button class="model-filter-toggle secondary" type="button"><span>' + escapeHtml(label) + '</span></button><div class="model-filter-menu" popover="manual"><div class="model-filter-actions"><button class="secondary region-select-all" type="button">' + escapeHtml(tr("selectAll")) + '</button><button class="secondary region-clear-all" type="button">' + escapeHtml(tr("clearAll")) + '</button></div><div class="model-filter-options">' + options + '</div><button class="model-filter-apply" type="button">' + escapeHtml(tr("apply")) + '</button></div>';
  }

  function renderAllocationFilter() {
    const options = allocationOptions.map((value) => {
      const label = value === "" ? tr("blankStatus") : value;
      return '<label class="model-filter-option"><input type="checkbox" value="' + escapeHtml(value) + '"' + (selectedAllocationStatuses.has(value) ? ' checked' : '') + '><span>' + escapeHtml(label) + '</span></label>';
    }).join("");
    const label = selectedAllocationStatuses.size === allocationOptions.length ? tr("allocationAll") : tr("selectedModels", {count:selectedAllocationStatuses.size,total:allocationOptions.length});
    allocationFilter.innerHTML = '<label>' + escapeHtml(tr("allocationFilter")) + '</label><button class="model-filter-toggle secondary" type="button"><span>' + escapeHtml(label) + '</span></button><div class="model-filter-menu" popover="manual"><div class="model-filter-actions"><button class="secondary allocation-select-all" type="button">' + escapeHtml(tr("selectAll")) + '</button><button class="secondary allocation-clear-all" type="button">' + escapeHtml(tr("clearAll")) + '</button></div><div class="model-filter-options">' + options + '</div><button class="model-filter-apply" type="button">' + escapeHtml(tr("apply")) + '</button></div>';
  }

  function toggleFilterMenu(root) {
    const menu = root.querySelector(".model-filter-menu");
    const trigger = root.querySelector(".model-filter-toggle");
    if (!menu || !trigger) return;
    const isOpen = menu.matches(":popover-open");
    document.querySelectorAll(".model-filter-menu:popover-open").forEach((openMenu) => openMenu.hidePopover());
    document.querySelectorAll(".model-filter.open").forEach((openRoot) => openRoot.classList.remove("open"));
    if (isOpen) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = Math.min(360, window.innerWidth - 24);
    const menuHeight = Math.min(menu.scrollHeight || 360, window.innerHeight * 0.6, 480);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - menuWidth - 12));
    const below = window.innerHeight - rect.bottom - 8;
    const top = below >= Math.min(menuHeight, 260) ? rect.bottom + 6 : Math.max(12, rect.top - menuHeight - 6);
    menu.style.left = left + "px";
    menu.style.top = top + "px";
    menu.showPopover();
    root.classList.add("open");
  }

  function exportUnmatched() {
    const groups = addressGroups.filter((group) => !group.coords && group.hash && geocodeCache[group.hash] && geocodeCache[group.hash].missing);
    if (!groups.length) { setStatus("noUnmatched"); return; }
    const headers = ["Model", "Region", "Country", "Area", "City", "Detail Address", "Zip", "Order Lines", "Ordered Qty"];
    const cell = (value) => '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"';
    const rows = groups.map((group) => [group.models.join(" | "), [...new Set(group.rows.map((row) => row.region).filter(Boolean))].join(" | "), group.country, group.area, group.city, group.detailAddress, group.zip, group.rows.length, group.quantity]);
    const csv = "\ufeff" + [headers, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], {type:"text/csv;charset=utf-8"}));
    const link = document.createElement("a"); link.href=url; link.download="unmatched_delivery_addresses.csv"; link.click(); URL.revokeObjectURL(url);
  }

  function attachModelFilterEvents() {
    modelFilter.addEventListener("click", (event) => {
      if (event.target.closest(".model-filter-toggle")) {
        toggleFilterMenu(modelFilter);
        const search = modelFilter.querySelector(".model-filter-search");
        if (modelFilter.classList.contains("open") && search) search.focus();
        return;
      }
      if (event.target.closest(".model-select-all")) {
        modelFilter.querySelectorAll(".model-filter-option:not([hidden]) input").forEach((box) => { box.checked = true; });
        return;
      }
      if (event.target.closest(".model-clear-all")) {
        modelFilter.querySelectorAll(".model-filter-option:not([hidden]) input").forEach((box) => { box.checked = false; });
        return;
      }
      if (event.target.closest(".model-filter-apply")) {
        const searchQuery = normalizeText(modelFilter.querySelector(".model-filter-search")?.value).toLowerCase();
        const boxes = Array.from(modelFilter.querySelectorAll(".model-filter-options input"));
        selectedModels = new Set(boxes.filter((box) => box.checked && (!searchQuery || !box.closest(".model-filter-option").hidden)).map((box) => box.value));
        modelFilter.querySelector(".model-filter-menu")?.hidePopover(); modelFilter.classList.remove("open");
        setModelFilterLabel();
      }
    });
    modelFilter.addEventListener("input", (event) => {
      if (!event.target.classList.contains("model-filter-search")) return;
      const query = normalizeText(event.target.value).toLowerCase();
      modelFilter.querySelectorAll(".model-filter-option[data-search]").forEach((item) => { item.hidden = !item.dataset.search.includes(query); });
    });
    document.addEventListener("click", (event) => {
      if (!modelFilter.contains(event.target) && !event.target.closest(".model-filter-menu")) { modelFilter.querySelector(".model-filter-menu")?.hidePopover(); modelFilter.classList.remove("open"); }
    });
  }

  function closeFilterPopovers() {
    document.querySelectorAll(".model-filter-menu:popover-open").forEach((menu) => menu.hidePopover());
    document.querySelectorAll(".model-filter.open").forEach((root) => root.classList.remove("open"));
  }

  window.addEventListener("scroll", (event) => {
    if (event.target && event.target.closest && event.target.closest(".model-filter-menu")) return;
    closeFilterPopovers();
  }, true);
  window.addEventListener("resize", closeFilterPopovers);

  function addressQuery(group) {
    return [group.detailAddress, group.zip, group.city, group.area, group.country].filter(Boolean).join(", ").replace(/[\r\n]+/g, " ").slice(0, 500);
  }

  function buildAddressGroups(rows) {
    const groups = new Map();
    rows.forEach((row) => {
      if (!row.locationKey) return;
      let group = groups.get(row.locationKey);
      if (!group) {
        group = { key:row.locationKey, country:row.country, area:row.area, city:row.city, detailAddress:row.detailAddress, zip:row.zip, rows:[], models:new Set(), quantity:0, coords:null, hash:"" };
        groups.set(row.locationKey, group);
      }
      group.rows.push(row);
      if (row.model) group.models.add(row.model);
      group.quantity += row.quantity;
      if (!group.coords && validCoordinates(row.sourceLat, row.sourceLon)) group.coords = { lat:row.sourceLat, lon:row.sourceLon, source:true };
    });
    return Array.from(groups.values()).map((group) => {
      group.models = Array.from(group.models).sort();
      group.query = addressQuery(group);
      return group;
    });
  }

  function initializeMap() {
    if (typeof window.L === "undefined") {
      setStatus("mapUnavailable");
      return;
    }
    map = L.map("map", { worldCopyJump:true, scrollWheelZoom:true }).setView([50, 10], 4);
    L.tileLayer(window.location.origin + "/api/map-tile?z={z}&x={x}&y={y}", {
      minZoom:2,
      maxZoom:19,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'
    }).addTo(map);
    markerLayer = L.layerGroup().addTo(map);
    window.setTimeout(() => map.invalidateSize(), 0);
  }

  function popupHtml(groups) {
    return groups.map((group) => {
      const fullAddress = [group.detailAddress, group.zip, group.city, group.area, group.country].filter(Boolean).join(", ") || tr("emptyAddress");
      const precision = group.coords && !group.coords.source ? '<br><span>' + escapeHtml(tr("precision" + (group.coords.precision || "Full"))) + '</span>' : '';
      return '<div class="popup-address"><strong>' + escapeHtml(fullAddress) + '</strong>' + precision + '<br>' + escapeHtml(tr("addressOrders", { count:group.rows.length })) + '<br>' + escapeHtml(tr("addressModels", { models:group.models.join(", ") })) + '<br>' + escapeHtml(tr("addressQuantity", { quantity:group.quantity.toLocaleString() })) + '</div>';
    }).join("");
  }

  function renderAddressTable() {
    const headers = ["hModel", "hCountry", "hArea", "hCity", "hAddress", "hZip", "hLines", "hQuantity", "hLocation"];
    const head = '<thead><tr>' + headers.map((key) => '<th>' + escapeHtml(tr(key)) + '</th>').join("") + '</tr></thead>';
    const body = addressGroups.length ? '<tbody>' + addressGroups.map((group) => {
      const fullAddress = group.detailAddress || "";
      const location = group.coords ? '<span class="pill">' + escapeHtml(tr(group.coords.source ? "sourceCoordinate" : ("precision" + (group.coords.precision || "Full")))) + '</span>' : '<span class="pill pending">' + escapeHtml(tr(group.query ? "locationMissing" : "locationNoAddress")) + '</span>';
      return '<tr><td>' + escapeHtml(group.models.join(", ")) + '</td><td>' + escapeHtml(group.country) + '</td><td>' + escapeHtml(group.area) + '</td><td>' + escapeHtml(group.city) + '</td><td class="address-cell">' + escapeHtml(fullAddress) + '</td><td>' + escapeHtml(group.zip) + '</td><td>' + group.rows.length.toLocaleString() + '</td><td>' + group.quantity.toLocaleString() + '</td><td>' + location + '</td></tr>';
    }).join("") + '</tbody>' : '<tbody><tr><td colspan="9" class="empty">' + escapeHtml(tr(sourceRows.length ? "noRows" : "noData")) + '</td></tr></tbody>';
    addressTable.innerHTML = head + body;
  }

  async function renderResults() {
    const version = ++renderingId;
    addressGroups = buildAddressGroups(filteredRows);
    const hashes = await Promise.all(addressGroups.map(async (group) => {
      if (group.coords || !group.query) return "";
      return await hashAddress(group.query);
    }));
    if (version !== renderingId) return;
    addressGroups.forEach((group, index) => {
      group.hash = hashes[index];
      if (!group.coords && group.hash && geocodeCache[group.hash] && !geocodeCache[group.hash].missing) group.coords = { lat:geocodeCache[group.hash].lat, lon:geocodeCache[group.hash].lon, precision:geocodeCache[group.hash].precision || "Full", source:false };
    });
    visibleOrderKpi.textContent = filteredRows.length.toLocaleString();
    addressKpi.textContent = addressGroups.length.toLocaleString();
    const located = addressGroups.filter((group) => group.coords).length;
    mappedKpi.textContent = located.toLocaleString();
    pendingKpi.textContent = Math.max(0, addressGroups.length - located).toLocaleString();
    renderAddressTable();
    if (markerLayer) {
      markerLayer.clearLayers();
      const points = new Map();
      addressGroups.filter((group) => group.coords).forEach((group) => {
        const pointKey = group.coords.lat.toFixed(5) + "," + group.coords.lon.toFixed(5);
        if (!points.has(pointKey)) points.set(pointKey, { lat:group.coords.lat, lon:group.coords.lon, groups:[], quantity:0 });
        points.get(pointKey).groups.push(group);
        points.get(pointKey).quantity += Math.max(0, Number(group.quantity) || 0);
      });
      const bounds = [];
      const maxQuantity = Math.max(0, ...Array.from(points.values(), (point) => point.quantity));
      points.forEach((point) => {
        const quantityRatio = maxQuantity > 0 ? point.quantity / maxQuantity : 0;
        const radius = 6 + 14 * Math.sqrt(quantityRatio);
        L.circleMarker([point.lat, point.lon], { radius, color:"#fff", weight:2, fillColor:"#2078d4", fillOpacity:.88 })
          .bindPopup(popupHtml(point.groups), { maxWidth:360 })
          .addTo(markerLayer);
        bounds.push([point.lat, point.lon]);
      });
      if (bounds.length === 1) map.setView(bounds[0], 12);
      else if (bounds.length > 1) map.fitBounds(bounds, { padding:[24, 24], maxZoom:11 });
      window.setTimeout(() => map.invalidateSize(), 0);
    }
    locateBtn.disabled = !sourceRows.length || geocoding || !addressGroups.some(needsGeocoding);
    locateBtn.textContent = tr("locate");
    exportUnmatchedBtn.disabled = !addressGroups.some((group) => !group.coords && group.hash && geocodeCache[group.hash] && geocodeCache[group.hash].missing);
  }

  function applyFilters() {
    if (!sourceRows.length) { setStatus("noWorkbook"); return; }
    if (!selectedModels.size) { setStatus("noModel"); return; }
    const start = startDateInput.value;
    const end = endDateInput.value;
    if (start && end && start > end) { setStatus("invalidRange"); return; }
    filteredRows = sourceRows.filter((row) => selectedModels.has(row.model) && (!regionOptions.length || selectedRegions.has(row.region)) && (!allocationOptions.length || selectedAllocationStatuses.has(row.allocationStatus)) && row.date && (!start || row.date >= start) && (!end || row.date <= end));
    if (filteredRows.length) setStatus("filtersApplied", { rows:filteredRows.length.toLocaleString(), addresses:buildAddressGroups(filteredRows).length.toLocaleString() });
    else setStatus("noRows");
    renderResults();
  }

  async function loadWorkbook() {
    const file = fileInput.files && fileInput.files[0];
    if (!file) { setStatus("statusInitial"); return; }
    loadBtn.disabled = true;
    setStatus("statusWorking");
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { type:"array", cellDates:true, raw:true });
      const sheetName = identifySheet(workbook);
      if (!sheetName) throw new Error(tr("missingColumns", { fields:"Order details sheet" }));
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header:1, raw:true, defval:null, blankrows:false });
      const headerRow = findHeaderRow(rows);
      if (headerRow < 0) throw new Error(tr("missingColumns", { fields:"Model and SO Create Date / Order Date" }));
      sourceRows = parseOrderRows(rows, headerRow).filter((row) => row.model);
      if (!sourceRows.length) throw new Error(tr("noRows"));
      modelOptions = Array.from(new Set(sourceRows.map((row) => row.model))).sort((a, b) => a.localeCompare(b));
      selectedModels = new Set(modelOptions);
      regionOptions = Array.from(new Set(sourceRows.map((row) => row.region).filter(Boolean))).sort((a, b) => a.localeCompare(b));
      selectedRegions = new Set(regionOptions);
      allocationOptions = Array.from(new Set(sourceRows.map((row) => row.allocationStatus))).sort((a, b) => a.localeCompare(b));
      selectedAllocationStatuses = new Set(allocationOptions);
      const dates = sourceRows.map((row) => row.date).filter(Boolean).sort();
      startDateInput.value = dates[0] || "";
      endDateInput.value = dates[dates.length - 1] || "";
      startDateInput.min = dates[0] || "";
      startDateInput.max = dates[dates.length - 1] || "";
      endDateInput.min = dates[0] || "";
      endDateInput.max = dates[dates.length - 1] || "";
      startDateInput.disabled = false;
      endDateInput.disabled = false;
      applyBtn.disabled = false;
      locateBtn.disabled = false;
      renderModelFilter();
      renderRegionFilter();
      renderAllocationFilter();
      filteredRows = sourceRows.slice();
      const dateRange = (dates[0] || "—") + " to " + (dates[dates.length - 1] || "—");
      setStatus("workbookReady", { rows:sourceRows.length.toLocaleString(), models:modelOptions.length.toLocaleString(), start:dates[0] || "—", end:dates[dates.length - 1] || "—" });
      if (dateRange && !map) initializeMap();
      renderResults();
    } catch (error) {
      sourceRows = [];
      modelOptions = [];
      selectedModels.clear();
      regionOptions = [];
      selectedRegions.clear();
      allocationOptions = [];
      selectedAllocationStatuses.clear();
      filteredRows = [];
      startDateInput.disabled = true;
      endDateInput.disabled = true;
      applyBtn.disabled = true;
      renderModelFilter();
      renderRegionFilter();
      renderAllocationFilter();
      renderResults();
      setStatus("uploadFailed", { error:error && error.message ? error.message : String(error) });
    } finally {
      loadBtn.disabled = false;
    }
  }

  function wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function retryDelayMs(response, retryIndex) {
    const retryAfter = response && response.headers && response.headers.get("Retry-After");
    if (retryAfter) {
      const seconds = Number(retryAfter);
      const retryAt = Number.isFinite(seconds) ? Date.now() + seconds * 1000 : Date.parse(retryAfter);
      if (Number.isFinite(retryAt)) return Math.max(REQUEST_GAP_MS, Math.min(30000, retryAt - Date.now()));
    }
    return REQUEST_RETRY_DELAYS_MS[retryIndex] || REQUEST_GAP_MS;
  }

  function describeGeocoderError(error) {
    if (error && error.name === "AbortError") return new Error(tr("photonTimeout"));
    if (error instanceof TypeError) return new Error(tr("photonNetworkError", { detail:error.message }));
    return error instanceof Error ? error : new Error(String(error));
  }

  async function requestCoordinates(query) {
    const url = new URL(GEOCODER_URL, window.location.origin);
    let lastError = new Error(tr("photonRequestFailed"));
    for (let attempt = 0; attempt <= REQUEST_RETRY_DELAYS_MS.length; attempt++) {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 15000);
      let response;
      try {
        response = await fetch(url.toString(), {
          method:"POST",
          signal:controller.signal,
          headers:{ Accept:"application/json", "Content-Type":"application/json" },
          body:JSON.stringify({ query })
        });
      } catch (error) {
        lastError = describeGeocoderError(error);
        if (attempt === REQUEST_RETRY_DELAYS_MS.length) throw lastError;
        await wait(retryDelayMs(null, attempt));
        continue;
      } finally {
        window.clearTimeout(timer);
      }

      if (!response.ok) {
        lastError = new Error("Photon HTTP " + response.status);
        if ((response.status !== 429 && response.status < 500) || attempt === REQUEST_RETRY_DELAYS_MS.length) throw lastError;
        await wait(retryDelayMs(response, attempt));
        continue;
      }

      try {
        const data = await response.json();
        const coordinates = data && data.coordinates;
        if (!Array.isArray(coordinates) || coordinates.length < 2) return null;
        const lon = Number(coordinates[0]);
        const lat = Number(coordinates[1]);
        return validCoordinates(lat, lon) ? { lat, lon, source:false, provider:data.provider || "Photon" } : null;
      } catch (error) {
        lastError = new Error(tr("photonResponseError", { detail:error && error.message ? error.message : String(error) }));
        if (attempt === REQUEST_RETRY_DELAYS_MS.length) throw lastError;
        await wait(retryDelayMs(null, attempt));
      }
    }
    throw lastError;
  }

  async function requestCoordinatesWithFallback(group) {
    const attempts = [
      { query:group.query, precision:"Full" },
      { query:[group.zip, group.city, group.country].filter(Boolean).join(", "), precision:"Postcode" },
      { query:[group.city, group.area, group.country].filter(Boolean).join(", "), precision:"City" },
      { query:[group.area, group.country].filter(Boolean).join(", "), precision:"Area" }
    ].filter((attempt, index, list) => attempt.query && list.findIndex((other) => other.query.toLowerCase() === attempt.query.toLowerCase()) === index);
    for (let index = 0; index < attempts.length; index++) {
      const result = await requestCoordinates(attempts[index].query);
      if (result) return Object.assign(result, { precision:attempts[index].precision });
      if (index < attempts.length - 1) await wait(REQUEST_GAP_MS);
    }
    return null;
  }

  async function locateFilteredAddresses() {
    if (!consentInput.checked) { setStatus("consentRequired"); return; }
    if (geocoding) return;
    if (!addressGroups.length) { setStatus("noRows"); return; }
    geocoding = true;
    lockFilterControls(true);
    locateBtn.disabled = true;
    const candidates = addressGroups.filter(needsGeocoding);
    const batchLimit = Math.max(1, Math.min(MAX_BATCH, Number(batchSizeInput.value) || MAX_BATCH));
    const batch = candidates.slice(0, batchLimit);
    let mapped = 0;
    let missed = 0;
    let networkFailed = false;
    let networkErrorDetail = tr("photonRequestFailed");
    setStatus("geocodeStart", { count:candidates.length, limit:batch.length });
    try {
      for (let index = 0; index < batch.length; index++) {
        const group = batch[index];
        setStatus("geocodeProgress", { current:index + 1, total:batch.length, address:(group.city || group.zip || group.country || tr("emptyAddress")) });
        let coords = null;
        let requestFailed = false;
        try { coords = await requestCoordinatesWithFallback(group); } catch (error) {
          requestFailed = true;
          networkFailed = true;
          networkErrorDetail = error && error.message ? error.message : String(error);
        }
        if (coords) {
          group.coords = coords;
          mapped++;
          if (group.hash) geocodeCache[group.hash] = { lat:coords.lat, lon:coords.lon, precision:coords.precision };
        } else if (!requestFailed) {
          missed++;
          if (group.hash) geocodeCache[group.hash] = { missing:true };
        } else {
          missed++;
        }
        if ((index + 1) % 10 === 0 || index === batch.length - 1 || requestFailed) {
          saveCache();
          await renderResults();
        }
        if (requestFailed) break;
        if (index < batch.length - 1) await wait(REQUEST_GAP_MS);
      }
      saveCache();
      const unattempted = addressGroups.filter(needsGeocoding).length;
      if (networkFailed) setStatus("geocodeNetworkError", { error:networkErrorDetail });
      else setStatus(unattempted ? "geocodeDone" : "geocodeComplete", { mapped, missed, remaining:unattempted });
      locateBtn.textContent = unattempted ? tr("continueLocate") : tr("locate");
    } finally {
      geocoding = false;
      lockFilterControls(false);
      locateBtn.disabled = !addressGroups.some(needsGeocoding);
    }
  }

  function clearCoordinateCache() {
    if (!window.confirm(tr("clearConfirm"))) return;
    geocodeCache = {};
    try { localStorage.removeItem(CACHE_KEY); } catch { /* Ignore blocked browser storage. */ }
    if (sourceRows.length) applyFilters();
    setStatus("cacheCleared");
  }

  loadBtn.addEventListener("click", loadWorkbook);
  fileInput.addEventListener("change", () => { if (fileInput.files && fileInput.files.length) setStatus("statusInitial"); });
  applyBtn.addEventListener("click", applyFilters);
  regionFilter.addEventListener("click", (event) => {
    if (event.target.closest(".model-filter-toggle")) { toggleFilterMenu(regionFilter); return; }
    if (event.target.closest(".region-select-all")) { regionFilter.querySelectorAll("input[type=checkbox]").forEach((box) => { box.checked=true; }); return; }
    if (event.target.closest(".region-clear-all")) { regionFilter.querySelectorAll("input[type=checkbox]").forEach((box) => { box.checked=false; }); return; }
    if (event.target.closest(".model-filter-apply")) { selectedRegions=new Set(Array.from(regionFilter.querySelectorAll("input:checked")).map((box)=>box.value)); regionFilter.querySelector(".model-filter-menu")?.hidePopover(); regionFilter.classList.remove("open"); const span=regionFilter.querySelector(".model-filter-toggle span"); if(span) span.textContent=selectedRegions.size===regionOptions.length?tr("regionAll"):tr("selectedModels",{count:selectedRegions.size,total:regionOptions.length}); }
  });
  allocationFilter.addEventListener("click", (event) => {
    if (event.target.closest(".model-filter-toggle")) { toggleFilterMenu(allocationFilter); return; }
    if (event.target.closest(".allocation-select-all")) { allocationFilter.querySelectorAll("input[type=checkbox]").forEach((box) => { box.checked=true; }); return; }
    if (event.target.closest(".allocation-clear-all")) { allocationFilter.querySelectorAll("input[type=checkbox]").forEach((box) => { box.checked=false; }); return; }
    if (event.target.closest(".model-filter-apply")) {
      selectedAllocationStatuses = new Set(Array.from(allocationFilter.querySelectorAll("input:checked")).map((box) => box.value));
      allocationFilter.querySelector(".model-filter-menu")?.hidePopover(); allocationFilter.classList.remove("open");
      const span = allocationFilter.querySelector(".model-filter-toggle span");
      if (span) span.textContent = selectedAllocationStatuses.size === allocationOptions.length ? tr("allocationAll") : tr("selectedModels", {count:selectedAllocationStatuses.size,total:allocationOptions.length});
    }
  });
  document.addEventListener("click", (event) => { if (!allocationFilter.contains(event.target) && !event.target.closest(".model-filter-menu")) { allocationFilter.querySelector(".model-filter-menu")?.hidePopover(); allocationFilter.classList.remove("open"); } });
  document.addEventListener("click", (event) => { if (!regionFilter.contains(event.target) && !event.target.closest(".model-filter-menu")) { regionFilter.querySelector(".model-filter-menu")?.hidePopover(); regionFilter.classList.remove("open"); } });
  locateBtn.addEventListener("click", locateFilteredAddresses);
  exportUnmatchedBtn.addEventListener("click", exportUnmatched);
  clearCacheBtn.addEventListener("click", clearCoordinateCache);
  attachModelFilterEvents();

  window.addEventListener("app-language-change", () => {
    statusEl.textContent = tr(statusKey, statusParams);
    if (modelOptions.length) renderModelFilter();
    if (regionOptions.length) renderRegionFilter();
    if (allocationOptions.length) renderAllocationFilter();
    renderAddressTable();
    if (sourceRows.length) renderResults();
    else if (typeof window.L !== "undefined" && !map) initializeMap();
    locateBtn.textContent = tr("locate");
  });

  document.addEventListener("DOMContentLoaded", () => {
    initializeMap();
    renderModelFilter();
    renderAddressTable();
  });
})();
