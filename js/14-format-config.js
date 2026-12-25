/* 格式配置文件（CSV）与实时预览 */
const FORMAT_CFG_FIELDS = [ // 定义常量 格式化 配置 FIELDS 列表
  { key: 'sheetOrient', label: '点菜单纸张方向', labels: ['点菜单纸张方向', '纸张方向', '横竖版', '点菜单纸张', '纸张大小'], // 处理 { 键: '点菜单Orient', label: '点菜单纸张…
    get: (s) => s.sheetOrient === 'landscape' ? '横版' : (s.sheetOrient === 'mobile' ? '手机大小' : '竖版'), // 处理 获取: (s) => s.点菜单Orient === 'lan…
    parse: (v) => { const t = String(v).trim().toLowerCase(); if (t.includes('手机') || t.indexOf('mobile') >= 0) return 'mobile'; return (t.includes('横') || t.indexOf('land') >= 0) ? 'landscape' : 'portrait'; } }, // 判断是否包含指定值
  { key: 'sheetFontSize', label: '点菜单字号', labels: ['点菜单字号', '点菜单字体大小'], // 处理 { 键: '点菜单字号尺寸', label: '点菜单字号',…
    get: (s) => s.sheetFontSize, // 处理 获取: (s) => s.点菜单字号尺寸,
    parse: (v) => { const n = parseInt(String(v), 10); return [16, 18, 20, 22].indexOf(n) >= 0 ? String(n) : null; } }, // 查找指定值的位置
  { key: 'docFontSize', label: '收款单待收款单字号', labels: ['收款单待收款单字号', '收款单字号', '单据字号', '字体大小'], // 处理 { 键: '文档字号尺寸', label: '收款单待收款单字…
    get: (s) => s.docFontSize, // 处理 获取: (s) => s.文档字号尺寸,
    parse: (v) => { const n = parseInt(String(v), 10); return [14, 16, 18, 20].indexOf(n) >= 0 ? String(n) : null; } }, // 查找指定值的位置
  { key: 'sheetShowFlavor', label: '点菜单显示口味', labels: ['点菜单显示口味'], bool: true }, // 处理 { 键: '点菜单显示口味', label: '点菜单显示口味…
  { key: 'showExportTime', label: '是否要导出时间', labels: ['是否要导出时间', '点菜单导出时间', '导出时间'], bool: true }, // 处理 { 键: '显示导出时间', label: '是否要导出时间'…
  { key: 'showNameShop', label: '给商家点菜单带姓名', labels: ['给商家点菜单带姓名', '给商家点菜单姓名'], bool: true }, // 处理 { 键: '显示名称商家', label: '给商家点菜单带姓…
  { key: 'showNameSelf', label: '自己留档点菜单带姓名', labels: ['自己留档点菜单带姓名', '自己留档带姓名'], bool: true }, // 处理 { 键: '显示名称Self', label: '自己留档点菜…
  { key: 'defaultDeliverTime', label: '默认配送时间', labels: ['默认配送时间'], get: (s) => s.defaultDeliverTime, // 处理 { 键: 'default配送时间', label: '默认配…
    parse: (v) => { // 处理 解析: (v) => {
      const t = String(v).trim(); // 定义常量 t，值为 String
      const m = t.match(/^(\d{1,2}):(\d{2})/); // 定义常量 m，值为 match
      if (m) return pad(Number(m[1])) + ':' + m[2]; // 如果 m return pad Number m[1] 则执行
      const f = Number(t); // 定义常量 f，值为 Number
      if (!isNaN(f) && f > 0 && f < 1) { const mins = Math.round(f * 1440); return pad(Math.floor(mins / 60)) + ':' + pad(mins % 60); } // 如果 !是否为NaN f，且 f 大于 0，且 f 小于 1) { const mins = Math.ro… 则执行
      return null; // 返回 null
    } } // 处理 } }
]; // 处理 ];
function formatBoolVal(v) { // 定义函数 格式化 Bool 值
  if (typeof v === 'boolean') return v; // 如果 v 是 boolean 类型 则执行
  const t = String(v == null ? '' : v).trim().toLowerCase(); // 定义常量 t，值为 String
  if (['true', '1', 'yes', 'y'].indexOf(t) >= 0 || t === '是' || t === '显示' || t === '开' || t === '带姓名') return true; // 如果 ['true', '1', 'yes', 'y'].indexOf…，或 t 等于 是，或 t 等于 … 则执行
  if (['false', '0', 'no', 'n', ''].indexOf(t) >= 0 || t === '否' || t === '不显示' || t === '关' || t === '不带姓名') return false; // 如果 ['false', '0', '编号', 'n', ''].ind…，或 t 等于 否，或 t 等于 … 则执行
  return null; // 返回 null
} // 结束当前代码块
function exportFormatConfigCSV() { // 定义函数 导出 格式化 配置 CSV
  const s = ensureSettings(); // 定义常量 s，值为 确保 设置
  const lines = [csvRow(['Amazing!格式配置', '值']), csvRow(['配置项', '值'])]; // 定义常量 lines 列表
  FORMAT_CFG_FIELDS.forEach((f) => { // 遍历数组逐项处理
    const v = f.bool ? (f.get ? f.get(s) : s[f.key]) ? '是' : '否' : f.get(s); // 定义常量 v，值为 f.bool ? (f.获取 ? f.获取(s) : s[…
    lines.push(csvRow([f.label, String(v)])); // 向数组追加元素
  }); // 结束回调或链式调用
  const blob = new Blob(['\uFEFF' + lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }); // 定义常量 文件块，值为 新建 文件块(['\uFEFF' + lines.join…
  downloadBlob(blob, `Amazing!-格式配置_${dateKey(new Date())}.csv`); // 调用 下载 文件块
  toast('格式配置 CSV 已导出'); // 提示用户：格式配置 CSV 已导出
} // 结束当前代码块
function applyFormatConfigText(text) { // 定义函数 应用 格式化 配置 文本
  const rows = parseCSVRows(text || ''); // 定义常量 行，值为 解析 CSV 行
  const s = ensureSettings(); // 定义常量 s，值为 确保 设置
  let changed = 0; // 定义变量 changed，值为 数值 0
  rows.forEach((r) => { // 遍历数组逐项处理
    if (!r || r.length < 2) return; // 如果 r 不存在，或 r.length 小于 2 则执行
    const k = String(r[0] || '').trim(); // 定义常量 k，值为 String
    if (!k || k === '配置项' || k === 'Amazing!格式配置' || k.charAt(0) === '#') return; // 如果 k 不存在，或 k 等于 配置项，或 k 等于 Amazing!格式配置，或 k.charAt 0 =… 则执行
    const raw = String(r[1] == null ? '' : r[1]).trim(); // 定义常量 raw，值为 String
    const f = FORMAT_CFG_FIELDS.find((x) => x.key === k || x.labels.indexOf(k) >= 0); // 定义常量 f（箭头函数）
    if (!f) return; // 如果 f 不存在 则执行
    if (f.bool) { // 如果 f.bool 存在 则执行
      const b = formatBoolVal(raw); // 定义常量 b，值为 格式化 Bool 值
      if (b !== null) { s[f.key] = b; changed++; } // 如果 b 不等于 null 则执行
    } else { // 否则执行以下分支
      const val = f.parse(raw); // 定义常量 值，值为 解析
      if (val !== null && val !== undefined) { s[f.key] = val; changed++; } // 如果 值 不等于 null，且 值 不等于 undefined 则执行
    } // 结束当前代码块
  }); // 结束回调或链式调用
  if (!changed) { toast('未识别到格式配置项，请使用导出的 CSV 格式'); return false; } // 如果 !changed 轻提示 '未识别到格式配置项，请使用导出的 CS… 则执行
  ensureSettings(); // 补齐并规范化设置项
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
  toast(`已导入格式配置（更新 ${changed} 项）`); // 提示用户：已导入格式配置（更新 ${changed} 项）
  return true; // 返回 true
} // 结束当前代码块
function pickFormatConfigCSV() { // 定义函数 选择 格式化 配置 CSV
  const inp = document.createElement('input'); // 定义常量 inp，值为 创建 Element
  inp.type = 'file'; // 更新 inp.type：file
  inp.accept = '.csv,text/csv'; // 更新 inp.accept：.csv,text/csv
  inp.style.display = 'none'; // 调整元素内联样式
  inp.onchange = async () => { // 更新 inp.onchange：async
    const f = inp.files && inp.files[0]; // 定义常量 f，值为 inp.文件 && inp.文件[0]
    if (!f) return; // 如果 f 不存在 则执行
    try { applyFormatConfigText(await f.text()); } catch (e) { toast('读取文件失败'); } // 异常保护：尝试执行
    if (inp.parentNode) inp.parentNode.removeChild(inp); // 如果 inp.parentNode inp.parentNode.移除C… 则执行
  }; // 结束回调或链式调用
  document.body.appendChild(inp); // 调用 append Child
  inp.click(); // 调用 click
} // 结束当前代码块
function formatConfigPanelHTML() { // 定义函数 格式化 配置 Panel HTML
  /* 以下多行模板生成「格式化 配置 Panel HTML」的页面 HTML 结构 */
  return `<section class="panel" style="margin-top:16px">
    <div class="panel-title"><h2>④ 格式配置 CSV</h2></div>
    <div class="data-actions" style="max-width:460px">
      <div class="data-row">
        <button type="button" class="btn btn-primary btn-block" onclick="exportFormatConfigCSV()">导出格式配置 CSV</button>
        <button type="button" class="btn btn-ghost btn-block" onclick="pickFormatConfigCSV()">导入格式配置 CSV</button>
      </div>
    </div>
  </section>`;
} // 结束当前代码块

function openPendingLivePreview() { // 定义函数 打开 待收款 实时 预览
  let d = null; // 定义变量 d，值为 null
  for (const o of db.orders) { // 遍历 const o of db.订单列表
    if (o.status === 'pending') { // 如果 o.status 等于 pending 则执行
      const gk = orderGroupKey(o); // 定义常量 gk，值为 订单 订单分组 键
      d = groupReceiptData(gk, true); // 更新 d：订单分组 收款单 数据
      if (d) break; // 如果 d 存在 则执行
    } // 结束当前代码块
  } // 结束当前代码块
  if (!d) { // 如果 d 不存在 则执行
    const day = dateKey(addDays(new Date(), 1)); // 定义常量 日，值为 日期 键
    const o = { id: 'sample_1', orderNo: '示例', customerId: db.customers[0] ? db.customers[0].id : 's', customerName: db.customers[0] ? db.customers[0].name : '示例顾客', // 定义常量 o 对象
      items: [{ name: '鲜肉水饺', price: 8, qty: 2, remark: '不辣' }, { name: '豆浆', price: 2, qty: 1, remark: '热' }], total: 18, deliverAt: day + 'T06:20', status: 'pending', createdAt: bjISO() }; // 处理 菜品条目: [{ 名称: '鲜肉水饺', 价格: 8, 份数:…
    d = groupReceiptData ? { customerId: o.customerId, name: o.customerName, range: { start: day, end: day, isCustom: true }, orders: [o], due: o.total, received: 0, tip: 0, disc: 0, pending: true, receiptNo: 'DS-SAMPLE', issued: dateKey(new Date()) } : null; // 更新 d：订单分组收款单数据 ? { 顾客ID: o.顾客ID, 名…
  } // 结束当前代码块
  showReceiptModal(d); // 调用 显示 收款单 弹窗
} // 结束当前代码块
function openSheetLivePreview() { // 定义函数 打开 点菜单 实时 预览
  const tomorrow = dateKey(addDays(new Date(), 1)); // 定义常量 明天，值为 日期 键
  window.__demoSheetOrders = null; // 更新 window. demo 点菜单 订单列表：null
  let dates = ui.ordersDate ? [ui.ordersDate] : [tomorrow]; // 定义变量 dates，值为 ui.订单列表日期 ? [ui.订单列表日期] : [明天]
  let shops = merchantsInDates(dates); // 定义变量 商家，值为 merchants In Dates
  if (!shops.length) { // 如果 商家 为空 则执行
    const allD = deliveryDates(); // 定义常量 全部 D，值为 配送 Dates
    if (allD.length) { dates = [allD[allD.length - 1]]; shops = merchantsInDates(dates); } // 如果 全部D.length dates = [全部D[全部D.lengt… 则执行
  } // 结束当前代码块
  if (shops.length) { // 如果 商家 有数据 则执行
    deliverySheetDates = dates; // 更新 配送 点菜单 Dates：dates
    deliverySheetShops = shops.slice(); // 更新 配送 点菜单 商家：slice
    renderSheetPreviewModal('点菜单实时预览 · 给商家', false); // 调用 渲染 点菜单 预览 弹窗
  } else { // 否则执行以下分支
    const demoDish = db.dishes[0] || { id: 'demo', name: '鲜肉水饺', price: 8, category: '水饺' }; // 定义常量 demo 菜品，值为 db.菜品列表[0] || { ID: 'demo', 名…
    const day = tomorrow; // 定义常量 日，值为 明天
    window.__demoSheetOrders = [{ id: 'ds_demo', orderNo: '1', customerName: '示例顾客', customerId: 'demo', deliverAt: day + 'T06:20', status: 'pending', // 更新 window. demo 点菜单 订单列表：列表数据
      items: [{ dishId: demoDish.id, name: demoDish.name, price: demoDish.price || 8, qty: 2, remark: '不辣' }], total: (demoDish.price || 8) * 2 }]; // 处理 菜品条目: [{ 菜品ID: demo菜品.ID, 名称: d…
    deliverySheetDates = [day]; // 更新 配送 点菜单 Dates：列表数据
    deliverySheetShops = [dishShop(demoDish) || '示例商家']; // 更新 配送 点菜单 商家：列表数据
    renderSheetPreviewModal('点菜单实时预览（示例排版）', true); // 调用 渲染 点菜单 预览 弹窗
  } // 结束当前代码块
} // 结束当前代码块
function openPendingLivePreview() { // 定义函数 打开 待收款 实时 预览
  let d = null; // 定义变量 d，值为 null
  for (const o of db.orders) { // 遍历 const o of db.订单列表
    if (o.status === 'pending') { // 如果 o.status 等于 pending 则执行
      d = groupReceiptData(orderGroupKey(o), true); // 更新 d：订单分组 收款单 数据
      if (d) break; // 如果 d 存在 则执行
    } // 结束当前代码块
  } // 结束当前代码块
  if (!d) { // 如果 d 不存在 则执行
    const day = dateKey(addDays(new Date(), 1)); // 定义常量 日，值为 日期 键
    const o = { id: 'sample_1', orderNo: '示例', customerId: db.customers[0] ? db.customers[0].id : 's', customerName: db.customers[0] ? db.customers[0].name : '示例顾客', // 定义常量 o 对象
      items: [{ name: '鲜肉水饺', price: 8, qty: 2, remark: '不辣' }], total: 16, deliverAt: day + 'T06:20', status: 'pending', createdAt: bjISO() }; // 处理 菜品条目: [{ 名称: '鲜肉水饺', 价格: 8, 份数:…
    d = { customerId: o.customerId, name: o.customerName, range: { start: day, end: day, isCustom: true }, orders: [o], due: o.total, received: 0, tip: 0, disc: 0, pending: true, receiptNo: 'DS-SAMPLE', issued: dateKey(new Date()) }; // 更新 d：对象数据
  } // 结束当前代码块
  showReceiptModal(d); // 调用 显示 收款单 弹窗
} // 结束当前代码块

