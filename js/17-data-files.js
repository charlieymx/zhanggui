/* 本地数据文件、备份与 CSV 转换 */
/* =========================================================
   本地数据文件与备份
   ========================================================= */
let fileHandle = null; // 定义变量 文件 Handle，值为 null
let filePermGranted = false; // 定义变量 文件 权限 Granted，值为 false
let fileWriteTimer = null; // 定义变量 文件 Write Timer，值为 null

function fsaSupported() { // 定义函数 fsa Supported
  return typeof window.showSaveFilePicker === 'function' && typeof window.showOpenFilePicker === 'function' && !!window.isSecureContext; // 返回 typeof window.显示保存文件Picker ==…
} // 结束当前代码块
function updateDataDot() { // 定义函数 更新 数据 Dot
  const dot = document.getElementById('dataDot'); // 定义常量 dot，值为 获取 id 为 dataDot 的元素
  if (dot) dot.classList.toggle('on', !!(fileHandle && filePermGranted)); // 如果 dot dot.class列表.切换 'on', !! 文件Han…，且 文件权限Granted 则执行
} // 结束当前代码块
function exportPayload() { // 定义函数 导出 数据载荷
  return { app: 'myapplication20261225', version: 1, exportedAt: bjISO(), customers: db.customers, dishes: db.dishes, flavors: db.flavors, orders: db.orders, expenses: db.expenses || [], trashOrders: db.trashOrders || [], superPerms: db.superPerms || {} }; // 返回 对象数据
} // 结束当前代码块
/* ---------- CSV 数据存储：按 设置/顾客/菜品/口味/订单/订单明细 分区的关系型 CSV（带 BOM，Excel 可直接打开） ---------- */
function csvCell(v) { // 定义函数 CSV Cell
  const s = (v === null || v === undefined) ? '' : String(v); // 定义常量 s，值为 (v === null || v === undefine…
  if (/[",\r\n]/.test(s) || /^\s|\s$/.test(s)) return '"' + s.replace(/"/g, '""') + '"'; // 如果 /[",\r\n]/.test s，或 /^\s|\s/.test s return '"' + s.… 则执行
  return s; // 返回 s
} // 结束当前代码块
function csvRow(arr) { return arr.map(csvCell).join(','); } // 定义函数 CSV 行
function csvWrapSections(bodyLines) { // 定义函数 CSV Wrap Sections
  return '\uFEFF' + [csvRow(['Amazing!CSV数据', '版本1', '导出时间', bjISO()]), ''].concat(bodyLines).join('\r\n'); // 返回 '\uFEFF' + [CSV行(['Amazing!CS…
} // 结束当前代码块
const CSV_PART_HEADERS = { // 定义常量 CSV PART HEADERS 对象
  settings: ['键', '值'], // 属性 设置：列表数据
  customers: ['编号', '姓名', '备注', '电话', '账号', '密码'], // 属性 顾客列表：列表数据
  dishes: ['编号', '菜名', '单价', '分类', '常用(1是0否)'], // 处理 菜品列表: ['编号', '菜名', '单价', '分类', …
  flavors: ['编号', '口味名称'], // 属性 口味列表：列表数据
  orders: ['订单ID', '订单号', '顾客ID', '顾客姓名', '状态', '应收', '实收', '下单时间', '收款时间', '配送时间', '整单备注', '自助点单(1是0否)', '下单账号', '反馈', '接单时间', '炊事员修改时间'], // 处理 订单列表: ['订单ID', '订单号', '顾客ID', '…
  items: ['订单ID', '顺序', '菜品ID', '菜名', '单价', '数量', '口味', '购买商家'], // 属性 菜品条目：列表数据
  expenses: ['编号', '支出日期', '配送日期', '商家', '预计金额', '实付金额', '支付方式', '备注'], // 属性 支出记录：列表数据
  trash: ['订单ID', '订单号', '顾客ID', '顾客姓名', '状态', '应收', '实收', '下单时间', '收款时间', '配送时间', '整单备注', '自助点单(1是0否)', '删除时间', '下单账号', '反馈', '接单时间', '炊事员修改时间'], // 处理 回收站: ['订单ID', '订单号', '顾客ID', '顾…
  superPerms: ['账号', '顾客ID', '顾客姓名'] // 属性 super 账号 权限：列表数据
}; // 结束回调或链式调用
const CSV_HEAD_TO_KEY = { // 定义常量 CSV HEAD TO 键 对象
  '键':'key', '值':'value', '编号':'id', 'ID':'id', 'id':'id', 'key':'key', 'value':'value', 'text':'text', // 处理 '键':'键', '值':'值', '编号':'ID', 'I…
  '姓名':'name', '菜名':'name', '口味名称':'text', '口味':'remark', '备注':'note', '整单备注':'remark', '电话':'phone', '密码':'password', // 处理 '姓名':'名称', '菜名':'名称', '口味名称':'文…
  '购买商家':'shop', 'shop':'shop', '自助点单(1是0否)':'selfOrder', '自助点单':'selfOrder', '下单账号':'orderBy', '账号':'account', '反馈':'feedback', '接单时间':'acceptedAt', '炊事员修改时间':'ownerEditedAt', // 处理 '购买商家':'商家', '商家':'商家', '自助点单(1…
  '支出日期':'payDate', '配送日期':'deliverDate', '商家':'shop', '预计金额':'expected', '实付金额':'amount', '支付方式':'method', '删除时间':'deletedAt', // 处理 '支出日期':'收款日期', '配送日期':'配送日期', '…
  '单价':'price', '分类':'category', '常用(1是0否)':'star', 'star':'star', 'price':'price', 'category':'category', // 处理 '单价':'价格', '分类':'category', '常用…
  'orderId':'orderId', '订单ID':'orderId', '顺序':'seq', 'seq':'seq', '菜品ID':'dishId', 'dishId':'dishId', // 属性 订单 ID：'订单ID', '订单ID':'订单ID', '顺序':'…
  '数量':'qty', 'qty':'qty', 'name':'name', 'remark':'remark', 'note':'note', 'phone':'phone', // 处理 '数量':'份数', '份数':'份数', '名称':'名称'…
  'orderNo':'orderNo', '订单号':'orderNo', 'customerId':'customerId', '顾客ID':'customerId', // 属性 订单 编号：'订单编号', '订单号':'订单编号', '顾客ID':…
  'customerName':'customerName', '顾客姓名':'customerName', 'status':'status', '状态':'status', // 属性 顾客 名称：'顾客名称', '顾客姓名':'顾客名称', '状态':'…
  'total':'total', '应收':'total', 'received':'received', '实收':'received', // 属性 合计：'合计', '应收':'合计', '实收':'实收', '…
  'createdAt':'createdAt', '下单时间':'createdAt', 'paidAt':'paidAt', '收款时间':'paidAt', 'deliverAt':'deliverAt', '配送时间':'deliverAt' // 属性 created At：'createdAt', '下单时间':'createdA…
}; // 结束回调或链式调用

/* parts: {settings, customers, dishes, flavors, orders} 默认全 true；orders 含订单主表和订单明细 */
function dataToCSV(data, parts) { // 定义函数 数据 To CSV
  const d = data || exportPayload(); // 定义常量 d，值为 数据 || 导出数据载荷()
  const p = Object.assign({ settings: true, customers: true, dishes: true, flavors: true, orders: true, expenses: !parts, trashOrders: !parts, superPerms: !parts }, parts || {}); // 定义常量 p，值为 assign
  const settings = (d.settings && typeof d.settings === 'object') ? d.settings : (db.settings || {}); // 定义常量 设置，值为 (d.设置 && typeof d.设置 === 'obj…
  const lines = []; // 定义常量 lines 列表
  if (p.settings) { // 如果 p.settings 存在 则执行
    lines.push('#设置'); // 向数组追加元素
    lines.push(csvRow(CSV_PART_HEADERS.settings)); // 向数组追加元素
    Object.keys(settings || {}).forEach((k) => { const v = settings[k]; if (v === null || typeof v !== 'object') lines.push(csvRow([k, v === undefined ? '' : String(v)])); }); // 遍历数组逐项处理
    lines.push(''); // 向数组追加元素
  } // 结束当前代码块
  if (p.customers) { // 如果 p.customers 存在 则执行
    lines.push('#顾客'); // 向数组追加元素
    lines.push(csvRow(CSV_PART_HEADERS.customers)); // 向数组追加元素
    (d.customers || []).forEach((c) => lines.push(csvRow([c.id, c.name, c.note || '', c.phone || '', c.account || '', c.password || '']))); // 遍历数组逐项处理
    lines.push(''); // 向数组追加元素
  } // 结束当前代码块
  if (p.dishes) { // 如果 p.dishes 存在 则执行
    lines.push('#菜品'); // 向数组追加元素
    lines.push(csvRow(CSV_PART_HEADERS.dishes)); // 向数组追加元素
    (d.dishes || []).forEach((x) => lines.push(csvRow([x.id, x.name, x.price, x.category || '', x.star ? 1 : 0]))); // 遍历数组逐项处理
    lines.push(''); // 向数组追加元素
  } // 结束当前代码块
  if (p.flavors) { // 如果 p.flavors 存在 则执行
    lines.push('#口味'); // 向数组追加元素
    lines.push(csvRow(CSV_PART_HEADERS.flavors)); // 向数组追加元素
    (d.flavors || []).forEach((f) => lines.push(csvRow([f.id, f.text]))); // 遍历数组逐项处理
    lines.push(''); // 向数组追加元素
  } // 结束当前代码块
  if (p.orders) { // 如果 p.orders 存在 则执行
    lines.push('#订单'); // 向数组追加元素
    lines.push(csvRow(CSV_PART_HEADERS.orders)); // 向数组追加元素
    (d.orders || []).forEach((o) => lines.push(csvRow([o.id, o.orderNo || '', o.customerId || '', o.customerName || '', o.status === 'paid' ? '已收款' : '待收款', o.total, o.received === null || o.received === undefined ? '' : o.received, bjISOfy(o.createdAt || ''), bjISOfy(o.paidAt || ''), o.deliverAt || '', o.remark || '', o.selfOrder ? 1 : 0, o.orderBy || '', bjFeedbackJSON(o.feedback), bjISOfy(o.acceptedAt || ''), bjISOfy(o.ownerEditedAt || '')]))); // 遍历数组逐项处理
    lines.push(''); // 向数组追加元素
    lines.push('#订单明细'); // 向数组追加元素
    lines.push(csvRow(CSV_PART_HEADERS.items)); // 向数组追加元素
    (d.orders || []).forEach((o) => { // 遍历数组逐项处理
      (o.items || []).forEach((it, idx) => lines.push(csvRow([o.id, idx + 1, it.dishId || '', it.name || '', it.price, it.qty, itemFlavorOf(it, o), it.shop || '']))); // 遍历数组逐项处理
    }); // 结束回调或链式调用
    lines.push(''); // 向数组追加元素
  } // 结束当前代码块
  if (p.expenses) { // 如果 p.expenses 存在 则执行
    lines.push('#支出'); // 向数组追加元素
    lines.push(csvRow(CSV_PART_HEADERS.expenses)); // 向数组追加元素
    (d.expenses || []).forEach((e) => lines.push(csvRow([e.id, e.payDate || '', e.deliverDate || '', e.shop || '', e.expected === null || e.expected === undefined ? '' : e.expected, e.amount, e.method || '', e.note || '']))); // 遍历数组逐项处理
    lines.push(''); // 向数组追加元素
  } // 结束当前代码块
  if (p.trashOrders) { // 如果 p.trash 订单列表 存在 则执行
    lines.push('#回收站'); // 向数组追加元素
    lines.push(csvRow(CSV_PART_HEADERS.trash)); // 向数组追加元素
    (d.trashOrders || []).forEach((o) => lines.push(csvRow([o.id, o.orderNo || '', o.customerId || '', o.customerName || '', o.status === 'paid' ? '已收款' : '待收款', o.total, o.received === null || o.received === undefined ? '' : o.received, bjISOfy(o.createdAt || ''), bjISOfy(o.paidAt || ''), o.deliverAt || '', o.remark || '', o.selfOrder ? 1 : 0, bjISOfy(o.deletedAt || ''), o.orderBy || '', bjFeedbackJSON(o.feedback), bjISOfy(o.acceptedAt || ''), bjISOfy(o.ownerEditedAt || '')]))); // 遍历数组逐项处理
    lines.push(''); // 向数组追加元素
    lines.push('#回收站明细'); // 向数组追加元素
    lines.push(csvRow(CSV_PART_HEADERS.items)); // 向数组追加元素
    (d.trashOrders || []).forEach((o) => { // 遍历数组逐项处理
      (o.items || []).forEach((it, idx) => lines.push(csvRow([o.id, idx + 1, it.dishId || '', it.name || '', it.price, it.qty, itemFlavorOf(it, o), it.shop || '']))); // 遍历数组逐项处理
    }); // 结束回调或链式调用
    lines.push(''); // 向数组追加元素
  } // 结束当前代码块
  if (p.superPerms) { // 如果 p.super 权限 存在 则执行
    lines.push('#super账号'); // 向数组追加元素
    lines.push(csvRow(CSV_PART_HEADERS.superPerms)); // 向数组追加元素
    const sp = (d.superPerms && typeof d.superPerms === 'object' && !Array.isArray(d.superPerms)) ? d.superPerms : {}; // 定义常量 sp，值为 (d.super 账号权限 && typeof d.sup…
    Object.keys(sp).forEach((sid) => { // 遍历数组逐项处理
      if (!isSuperAccountId(sid)) return; // 如果 !是否为super 账号AccountID sid 则执行
      const ids = sp[sid]; // 定义常量 ID 列表，值为 sp[sid]
      if (!Array.isArray(ids)) { lines.push(csvRow([sid, '*', '全部'])); return; } // 如果 ids)) { lines.push(csv Row([sid, '*', '全部'] 不是数组 则执行
      if (!ids.length) { lines.push(csvRow([sid, '-', '（无）'])); return; } // 如果 !ID 列表.length lines.推送 CSV行 [sid,… 则执行
      ids.forEach((cid) => { const c = (d.customers || []).find((x) => x.id === cid); lines.push(csvRow([sid, cid, c ? c.name : ''])); }); // 遍历数组逐项处理
    }); // 结束回调或链式调用
    lines.push(''); // 向数组追加元素
  } // 结束当前代码块
  return csvWrapSections(lines); // 返回 CSV Wrap Sections
} // 结束当前代码块

function parseCSVRows(text) { // 定义函数 解析 CSV 行
  const src = String(text || '').replace(/^\uFEFF/, ''); // 定义常量 src，值为 String
  const rows = []; // 定义常量 行 列表
  let row = [], cur = '', inQ = false; // 定义变量 行 列表
  for (let i = 0; i < src.length; i++) { // 遍历 let i = 0; i < src.length; i++
    const ch = src[i]; // 定义常量 ch，值为 src[i]
    if (inQ) { // 如果 in Q 存在 则执行
      if (ch === '"') { if (src[i + 1] === '"') { cur += '"'; i++; } else inQ = false; } // 如果 ch 等于 '"') { if (src[i + 1] === '"' 则执行
      else cur += ch; // 处理 else cur += ch;
    } else { // 否则执行以下分支
      if (ch === '"') inQ = true; // 如果 ch 等于 " 则执行
      else if (ch === ',') { row.push(cur); cur = ''; } // 向数组追加元素
      else if (ch === '\r') { /* skip */ } // 处理 else if (ch === '\r') { /* skip…
      else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } // 向数组追加元素
      else cur += ch; // 处理 else cur += ch;
    } // 结束当前代码块
  } // 结束当前代码块
  if (cur.length || row.length) { row.push(cur); rows.push(row); } // 如果 cur 有数据，或 行.length 行.推送 cur ; 行.推送 行 则执行
  return rows; // 返回 行
} // 结束当前代码块

function csvToData(text) { // 定义函数 CSV To 数据
  const rows = parseCSVRows(text); // 定义常量 行，值为 解析 CSV 行
  const sections = {}; // 定义常量 sections 对象
  let sec = ''; // 定义变量 sec，值为 
  rows.forEach((r) => { // 遍历数组逐项处理
    const first = (r[0] || '').trim(); // 定义常量 first，值为 (r[0] || '').trim()
    if (first.startsWith('#')) { sec = first.slice(1).trim(); if (!sections[sec]) sections[sec] = []; return; } // 如果 first.startsWith '#' sec = first.… 则执行
    if (!sec || r.every((c) => c === '')) return; // 如果 sec 不存在，或 r.every c => c === '' 则执行
    sections[sec].push(r); // 向数组追加元素
  }); // 结束回调或链式调用
  const toObjs = (arr, secName) => { // 定义常量 to Objs（箭头函数）
    if (!arr || !arr.length) return null; // 如果 arr 不存在，或 arr 为空 则执行
    const head = arr[0].map((h) => { // 定义常量 head（箭头函数）
      const hs = String(h).trim(); // 定义常量 hs，值为 String
      if (hs === '订单ID') return secName === '订单明细' ? 'orderId' : 'id'; // 如果 hs 等于 订单ID 则执行
      return CSV_HEAD_TO_KEY[hs] || hs; // 返回 CSVHEADTO键[hs] || hs
    }); // 结束回调或链式调用
    return arr.slice(1).filter((r) => r.some((c) => String(c).trim() !== '')).map((r) => { // 返回 slice
      const o = {}; // 定义常量 o 对象
      head.forEach((h, i) => { o[h] = (r[i] === undefined ? '' : r[i]); }); // 遍历数组逐项处理
      return o; // 返回 o
    }); // 结束回调或链式调用
  }; // 结束回调或链式调用
  const hasAny = ['设置', '顾客', '菜品', '口味', '订单', '支出', '回收站'].some((k) => Object.prototype.hasOwnProperty.call(sections, k)); // 定义常量 是否包含 Any（箭头函数）
  if (!hasAny) return null; // 如果 是否包含 Any 不存在 则执行
  const payload = { app: 'myapplication20261225', version: 1, exportedAt: bjISO() }; // 定义常量 数据载荷 对象
  const present = []; // 定义常量 present 列表
  if (sections['设置']) { // 如果 sections['设置'] 则执行
    present.push('设置'); // 向数组追加元素
    const settings = {}; // 定义常量 设置 对象
    (toObjs(sections['设置'], '设置') || []).forEach((kv) => { // 遍历数组逐项处理
      if (!kv.key) return; // 如果 kv.key 不存在 则执行
      settings[kv.key] = kv.value === 'true' ? true : (kv.value === 'false' ? false : kv.value); // 更新输入框的值
    }); // 结束回调或链式调用
    payload.settings = settings; // 更新 payload.settings：设置
  } // 结束当前代码块
  if (sections['顾客']) { // 如果 sections['顾客'] 则执行
    present.push('顾客'); // 向数组追加元素
    payload.customers = (toObjs(sections['顾客'], '顾客') || []).map((r) => { const o = { id: r.id, name: r.name, note: r.note || '', phone: r.phone || '' }; if (r.account) o.account = String(r.account).trim(); if (r.password) o.password = String(r.password).trim().toLowerCase(); return o; }); // 逐项转换生成新数组
  } // 结束当前代码块
  if (sections['菜品']) { // 如果 sections['菜品'] 则执行
    present.push('菜品'); // 向数组追加元素
    payload.dishes = (toObjs(sections['菜品'], '菜品') || []).map((r) => { // 逐项转换生成新数组
      const d = { id: r.id, name: r.name, price: Number(r.price) || 0, category: r.category || '' }; // 定义常量 d 对象
      if (r.star === '1' || r.star === 'true' || r.star === 'TRUE' || r.star === '是') d.star = true; // 如果 r.star 等于 1，或 r.star 等于 true，或 r.star 等于 TRUE，或 r.s… 则执行
      return d; // 返回 d
    }); // 结束回调或链式调用
  } // 结束当前代码块
  if (sections['口味']) { // 如果 sections['口味'] 则执行
    present.push('口味'); // 向数组追加元素
    payload.flavors = (toObjs(sections['口味'], '口味') || []).map((r) => ({ id: r.id, text: r.text || '' })); // 逐项转换生成新数组
  } // 结束当前代码块
  if (sections['订单']) { // 如果 sections['订单'] 则执行
    present.push('订单'); // 向数组追加元素
    const detailByOrder = {}; // 定义常量 详情 By 订单 对象
    (toObjs(sections['订单明细'], '订单明细') || []).forEach((r) => { // 遍历数组逐项处理
      if (!detailByOrder[r.orderId]) detailByOrder[r.orderId] = []; // 如果 !详情By订单[r.订单ID] 则执行
      const it = { dishId: r.dishId || '', name: r.name || '', price: Number(r.price) || 0, qty: Number(r.qty) || 0 }; // 定义常量 it 对象
      if (r.remark) it.remark = r.remark; // 如果 r.remark 存在 则执行
      if (r.shop) it.shop = r.shop; // 如果 r.shop 存在 则执行
      detailByOrder[r.orderId].push({ seq: Number(r.seq) || 0, it }); // 向数组追加元素
    }); // 结束回调或链式调用
    Object.keys(detailByOrder).forEach((k) => { detailByOrder[k].sort((a, b) => a.seq - b.seq); }); // 遍历数组逐项处理
    payload.orders = (toObjs(sections['订单'], '订单') || []).map((r) => { // 逐项转换生成新数组
      const o = { // 定义常量 o 对象
        id: r.id, orderNo: r.orderNo || '', customerId: r.customerId || '', customerName: r.customerName || '', // 属性 ID：r.ID, 订单编号: r.订单编号 || '', 顾客I…
        status: (r.status === 'paid' || r.status === '已收款') ? 'paid' : 'pending', // 处理 状态: (r.状态 === '已收款' || r.状态 ===…
        total: Number(r.total) || 0, // 处理 合计: Number(r.合计) || 0,
        received: (r.received === '' || r.received === undefined || r.received === null) ? null : Number(r.received), // 处理 实收: (r.实收 === '' || r.实收 === un…
        createdAt: r.createdAt || '', paidAt: r.paidAt || null, deliverAt: r.deliverAt || '', // 属性 created At：r.createdAt || '', 已收款At: r.已…
        remark: r.remark || '', items: (detailByOrder[r.id] || []).map((x) => x.it) // 逐项转换生成新数组
      }; // 结束回调或链式调用
      if (r.selfOrder === '1' || r.selfOrder === 'true' || r.selfOrder === 'TRUE' || r.selfOrder === '是') o.selfOrder = true; // 如果 r.self 订单 等于 1，或 r.self 订单 等于 true，或 r.self 订单 等于 T… 则执行
      if (r.orderBy) o.orderBy = String(r.orderBy).trim(); // 如果 r.订单By o.订单By = String r.订单By .tr… 则执行
      if (r.feedback) { try { const fb = JSON.parse(r.feedback); if (Array.isArray(fb) && fb.length) o.feedback = fb; } catch (e) {} } // 如果 r.反馈 try const fb = JSON.解析 r.反馈 …，且 fb.length o.反馈… 则执行
      if (r.acceptedAt) o.acceptedAt = r.acceptedAt; // 如果 r.accepted At 存在 则执行
      if (r.ownerEditedAt) o.ownerEditedAt = r.ownerEditedAt; // 如果 r.owner Edited At 存在 则执行
      return o; // 返回 o
    }); // 结束回调或链式调用
  } // 结束当前代码块
  if (sections['支出']) { // 如果 sections['支出'] 则执行
    present.push('支出'); // 向数组追加元素
    payload.expenses = (toObjs(sections['支出'], '支出') || []).filter((r) => r.id || r.shop).map((r) => ({ // 逐项转换生成新数组
      id: r.id || uid('exp_'), payDate: r.payDate || '', deliverDate: r.deliverDate || '', shop: r.shop || '', // 处理 ID: r.ID || uid('exp'), 收款日期: r…
      expected: (r.expected === '' || r.expected === undefined || r.expected === null) ? null : Number(r.expected), // 处理 expected: (r.expected === '' ||…
      amount: Number(r.amount) || 0, method: r.method || '微信', note: r.note || '' // 处理 金额: Number(r.金额) || 0, method: …
    })); // 处理 }));
  } // 结束当前代码块
  if (sections['回收站']) { // 如果 sections['回收站'] 则执行
    present.push('回收站'); // 向数组追加元素
    const detailByOrder = {}; // 定义常量 详情 By 订单 对象
    (toObjs(sections['回收站明细'], '订单明细') || []).forEach((r) => { // 遍历数组逐项处理
      if (!detailByOrder[r.orderId]) detailByOrder[r.orderId] = []; // 如果 !详情By订单[r.订单ID] 则执行
      const it = { dishId: r.dishId || '', name: r.name || '', price: Number(r.price) || 0, qty: Number(r.qty) || 0 }; // 定义常量 it 对象
      if (r.remark) it.remark = r.remark; // 如果 r.remark 存在 则执行
      if (r.shop) it.shop = r.shop; // 如果 r.shop 存在 则执行
      detailByOrder[r.orderId].push({ seq: Number(r.seq) || 0, it }); // 向数组追加元素
    }); // 结束回调或链式调用
    Object.keys(detailByOrder).forEach((k) => { detailByOrder[k].sort((a, b) => a.seq - b.seq); }); // 遍历数组逐项处理
    payload.trashOrders = (toObjs(sections['回收站'], '回收站') || []).map((r) => { // 逐项转换生成新数组
      const o = { // 定义常量 o 对象
        id: r.id, orderNo: r.orderNo || '', customerId: r.customerId || '', customerName: r.customerName || '', // 属性 ID：r.ID, 订单编号: r.订单编号 || '', 顾客I…
        status: (r.status === 'paid' || r.status === '已收款') ? 'paid' : 'pending', // 处理 状态: (r.状态 === '已收款' || r.状态 ===…
        total: Number(r.total) || 0, // 处理 合计: Number(r.合计) || 0,
        received: (r.received === '' || r.received === undefined || r.received === null) ? null : Number(r.received), // 处理 实收: (r.实收 === '' || r.实收 === un…
        createdAt: r.createdAt || '', paidAt: r.paidAt || null, deliverAt: r.deliverAt || '', // 属性 created At：r.createdAt || '', 已收款At: r.已…
        remark: r.remark || '', deletedAt: r.deletedAt || '', items: (detailByOrder[r.id] || []).map((x) => x.it) // 逐项转换生成新数组
      }; // 结束回调或链式调用
      if (r.selfOrder === '1' || r.selfOrder === 'true' || r.selfOrder === 'TRUE' || r.selfOrder === '是') o.selfOrder = true; // 如果 r.self 订单 等于 1，或 r.self 订单 等于 true，或 r.self 订单 等于 T… 则执行
      if (r.orderBy) o.orderBy = String(r.orderBy).trim(); // 如果 r.订单By o.订单By = String r.订单By .tr… 则执行
      if (r.feedback) { try { const fb = JSON.parse(r.feedback); if (Array.isArray(fb) && fb.length) o.feedback = fb; } catch (e) {} } // 如果 r.反馈 try const fb = JSON.解析 r.反馈 …，且 fb.length o.反馈… 则执行
      if (r.acceptedAt) o.acceptedAt = r.acceptedAt; // 如果 r.accepted At 存在 则执行
      if (r.ownerEditedAt) o.ownerEditedAt = r.ownerEditedAt; // 如果 r.owner Edited At 存在 则执行
      return o; // 返回 o
    }); // 结束回调或链式调用
  } // 结束当前代码块
  if (sections['super账号']) { // 如果 sections['super 账号账号'] 则执行
    present.push('super账号'); // 向数组追加元素
    const sp = {}; // 定义常量 sp 对象
    (toObjs(sections['super账号'], 'super账号') || []).forEach((r) => { // 遍历数组逐项处理
      const sid = String(r.account || '').trim().toLowerCase(); // 定义常量 sid，值为 String
      if (!isSuperAccountId(sid)) return; // 如果 !是否为super 账号AccountID sid 则执行
      const cid = String(r.customerId || '').trim(); // 定义常量 cid，值为 String
      if (!cid) return; // 如果 cid 不存在 则执行
      if (cid === '*') { sp[sid] = null; return; } // 如果 cid 等于 * 则执行
      if (cid === '-') { if (!Array.isArray(sp[sid])) sp[sid] = []; return; } // 如果 cid 等于 ' ') { if (!Array.is Array(sp[sid]) 则执行
      if (!Array.isArray(sp[sid])) sp[sid] = []; // 如果 sp[sid] 不是数组 则执行
      if (sp[sid].indexOf(cid) < 0) sp[sid].push(cid); // 如果 sp[sid].indexOf cid < 0 sp[sid].推… 则执行
    }); // 结束回调或链式调用
    const clean = {}; // 定义常量 clean 对象
    Object.keys(sp).forEach((sid) => { if (Array.isArray(sp[sid])) clean[sid] = sp[sid]; }); // 遍历数组逐项处理
    payload.superPerms = clean; // 更新 payload.super 权限：clean
  } // 结束当前代码块
  Object.defineProperty(payload, '_csvSections', { value: present, enumerable: false }); // 调用 define Property
  return payload; // 返回 数据载荷
} // 结束当前代码块

/* 同时兼容导入旧版 .json 备份与新版 .csv 数据文件（含部分表 CSV） */
function parseDataFileText(text) { // 定义函数 解析 数据 文件 文本
  const clean = String(text || '').replace(/^\uFEFF/, '').trim(); // 定义常量 clean，值为 String
  if (!clean) return null; // 如果 clean 不存在 则执行
  if (clean.startsWith('{')) { try { return JSON.parse(clean); } catch (e) { return null; } } // 如果 clean.startsWith ' ' try return J… 则执行
  try { return csvToData(text); } catch (e) { return null; } // 异常保护：尝试执行
} // 结束当前代码块
function normalizeCloudPayload(d) { // 定义函数 normalize 云端 数据载荷
  if (typeof d === 'string') { // 如果 d 是 string 类型 则执行
    const t = d.replace(/^\uFEFF/, '').trim(); // 定义常量 t，值为 replace
    if (!t) return null; // 如果 t 不存在 则执行
    if (t.charAt(0) === '{') { try { return JSON.parse(t); } catch (e) { return null; } } // 如果 t.charAt 0 === ' ' try return JSO… 则执行
    try { return csvToData(d); } catch (e) { return null; } // 异常保护：尝试执行
  } // 结束当前代码块
  return (d && typeof d === 'object') ? d : null; // 返回 (d && typeof d === 'object') …
} // 结束当前代码块
function cloudDataToCSVText(obj) { // 定义函数 云端 数据 To CSV 文本
  ensureSettings(); // 补齐并规范化设置项
  const src = obj || cloudPayload(); // 定义常量 src，值为 obj || 云端数据载荷()
  return dataToCSV(src, { settings: true, customers: true, dishes: true, flavors: true, orders: true, expenses: true, trashOrders: true, superPerms: true }); // 返回 数据 To CSV
} // 结束当前代码块
function isValidBackup(p) { // 定义函数 是否为 Valid Backup
  const d = normalizeCloudPayload(p); // 定义常量 d，值为 normalize 云端 数据载荷
  return !!d && typeof d === 'object' && Array.isArray(d.customers) && Array.isArray(d.dishes) && (Array.isArray(d.flavors) || Array.isArray(d.remarks)) && Array.isArray(d.orders); // 返回 !!d && typeof d === 'object' …
} // 结束当前代码块
function isImportableData(p) { // 定义函数 是否为 Importable 数据
  if (isValidBackup(p)) return true; // 如果 是否为ValidBackup p 则执行
  return !!(p && Array.isArray(p._csvSections) && p._csvSections.some((s) => s !== '设置')); // 返回 !!(p && Array.是否为Array(p.CSVS…
} // 结束当前代码块
function importScopeText(p) { // 定义函数 导入 Scope 文本
  if (p && Array.isArray(p._csvSections) && !(Array.isArray(p.customers) && Array.isArray(p.dishes) && Array.isArray(p.flavors) && Array.isArray(p.orders) && p._csvSections.length >= 5)) { // 如果 p 存在，且 p. CSV Sections 是数组，且 ! Array.是否为Array p.顾客列… 则执行
    const names = p._csvSections.filter((x) => x !== '设置'); // 定义常量 names（箭头函数）
    return names.length ? `仅替换 CSV 中包含的「${names.join('、')}」数据（其他表保持不变）` : '仅合并设置项（其他数据保持不变）'; // 返回 names.length ? `仅替换 CSV 中包含的「…
  } // 结束当前代码块
  return '将替换当前全部数据'; // 返回 将替换当前全部数据
} // 结束当前代码块
function applyImportedData(p) { // 定义函数 应用 Imported 数据
  const secs = Array.isArray(p._csvSections) ? p._csvSections : null; // 定义常量 secs，值为 是否为 Array
  const partial = secs && !(secs.includes('顾客') && secs.includes('菜品') && secs.includes('订单')); // 定义常量 partial，值为 secs && !(secs.includes('顾客')…
  if (!partial) { applyData(p); return; } // 如果 !partial 应用数据 p 则执行
  const keep = { customers: db.customers, dishes: db.dishes, flavors: db.flavors, orders: db.orders, expenses: db.expenses || [], trashOrders: db.trashOrders || [], superPerms: db.superPerms || {}, settings: db.settings || {} }; // 定义常量 keep 对象
  if (secs.includes('顾客') && Array.isArray(p.customers)) keep.customers = p.customers; // 如果 secs.includes '顾客'，且 p.customers 是数组 则执行
  if (secs.includes('菜品') && Array.isArray(p.dishes)) keep.dishes = p.dishes; // 如果 secs.includes '菜品'，且 p.dishes 是数组 则执行
  if (secs.includes('口味') && Array.isArray(p.flavors)) keep.flavors = p.flavors; // 如果 secs.includes '口味'，且 p.flavors 是数组 则执行
  if (secs.includes('订单') && Array.isArray(p.orders)) keep.orders = p.orders; // 如果 secs.includes '订单'，且 p.orders 是数组 则执行
  if (secs.includes('支出') && Array.isArray(p.expenses)) keep.expenses = p.expenses; // 如果 secs.includes '支出'，且 p.expenses 是数组 则执行
  if (secs.includes('回收站') && Array.isArray(p.trashOrders)) keep.trashOrders = p.trashOrders; // 如果 secs.includes '回收站'，且 p.trash 订单列表 是数组 则执行
  if (secs.includes('super账号') && p.superPerms && typeof p.superPerms === 'object') keep.superPerms = p.superPerms; // 如果 secs.includes 'super 账号账号'，且 p.super 权限 存在，且 p.supe… 则执行
  if (secs.includes('设置') && p.settings) keep.settings = Object.assign({}, keep.settings, p.settings); // 如果 secs.includes '设置'，且 p.设置 keep.设置 = Object.assign ,… 则执行
  applyData(Object.assign({}, keep, { settings: keep.settings })); // 调用 应用 数据
} // 结束当前代码块

function applyData(parsed) { // 定义函数 应用 数据
  const flavors = Array.isArray(parsed.flavors) ? parsed.flavors : (Array.isArray(parsed.remarks) ? parsed.remarks : []); // 定义常量 口味列表，值为 是否为 Array
  const keepSettings = (parsed.settings && typeof parsed.settings === 'object') ? parsed.settings : (db && db.settings ? db.settings : null); // 定义常量 keep 设置，值为 (parsed.设置 && typeof parsed.设…
  const keepSuperPerms = (parsed.superPerms && typeof parsed.superPerms === 'object' && !Array.isArray(parsed.superPerms)) ? parsed.superPerms : (db && db.superPerms && typeof db.superPerms === 'object' ? db.superPerms : {}); // 定义常量 keep super 账号 权限，值为 (parsed.super 账号权限 && typeof …
  db = { // 更新 db：对象数据
    customers: parsed.customers, dishes: parsed.dishes, flavors: flavors, orders: parsed.orders, // 属性 顾客列表：parsed.顾客列表, 菜品列表: parsed.菜品列…
    expenses: Array.isArray(parsed.expenses) ? parsed.expenses : (Array.isArray(db.expenses) ? db.expenses : []), // 处理 支出记录: Array.是否为Array(parsed.支出记…
    trashOrders: Array.isArray(parsed.trashOrders) ? parsed.trashOrders : (Array.isArray(db.trashOrders) ? db.trashOrders : []), // 处理 回收站订单列表: Array.是否为Array(parsed.…
    superPerms: keepSuperPerms // 属性 super 账号 权限：keepsuper 账号权限
  }; // 结束回调或链式调用
  if (keepSettings) db.settings = keepSettings; // 如果 keep 设置 存在 则执行
  normalizeEntityIds(); // 应用数据后统一按规范修正顾客 / 口味 ID，并迁移引用
  ui.form = { customerIds: [], custMulti: false, cart: [], chips: [], note: '', dishSearch: '', category: '', deliverAt: '' }; // 更新 ui.form：对象数据
  ui.ordersFilter = 'all'; // 更新 ui.orders 筛选：all
  ui.ordersQuery = ''; // 更新 ui.orders Query：
  ui.ordersDate = ''; // 更新 ui.orders 日期：
  ui.weekOffset = 0; // 更新 ui.week Offset：数值 0
  ui.customRange = null; // 更新 ui.custom 区间：null
} // 结束当前代码块

