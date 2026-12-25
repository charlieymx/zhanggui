/* 订单视图与口味选择弹窗 */
/* =========================================================
   视图：订单
   ========================================================= */
function viewOrders() { // 定义函数 视图 订单列表
  const dates = deliveryDates(); // 定义常量 dates，值为 配送 Dates
  const trashCount = (db.trashOrders || []).length; // 定义常量 回收站 统计，值为 (db.回收站订单列表 || []).length
  if (ui.ordersDate && !dates.includes(ui.ordersDate)) ui.ordersDate = ''; // 如果 ui.orders 日期 存在，且 !dates.includes ui.订单列表日期 则执行
  const dateOpts = (ui.ordersDate && !dates.includes(ui.ordersDate)) ? [ui.ordersDate, ...dates] : dates; // 定义常量 日期 Opts，值为 (ui.订单列表日期 && !dates.includes…
  /* 以下多行模板生成「视图 订单列表」的页面 HTML 结构 */
  return `
  <div class="page-head">
    <h1>订单</h1>
  </div>
  <div class="toolbar">
    <div class="seg">
      ${[['card', '卡片视图'], ['list', '列表视图']].map(([k, l]) => `<button type="button" class="${ui.ordersView === k ? 'active' : ''}" data-v="${k}" onclick="setOrdersView(this.dataset.v)">${l}</button>`).join('')}
    </div>
    <div class="seg">
      ${[['all', '全部'], ['pending', '待收款'], ['paid', '已收款']].map(([k, l]) => `<button type="button" class="${ui.ordersFilter === k ? 'active' : ''}" data-k="${k}" onclick="setOrdersFilter(this.dataset.k)">${l}</button>`).join('')}
    </div>
    <div class="search" style="max-width:300px">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <input type="text" placeholder="搜索顾客、菜品、口味或单号" value="${esc(ui.ordersQuery)}" oninput="onOrdersQuery(this.value)">
    </div>
  </div>
  <div class="toolbar deliver-bar">
    <span class="deliver-bar-label">配送日期</span>
    <select onchange="setOrdersDate(this.value)">
      <option value="">全部日期</option>
      ${dateOpts.map((d) => `<option value="${d}" ${ui.ordersDate === d ? 'selected' : ''}>${deliverText(d + 'T00:00').replace(' 00:00', '')}</option>`).join('')}
    </select>
    <button type="button" class="btn btn-primary btn-sm" onclick="openDeliverySheet()">导出点菜单</button>
    <button type="button" class="btn btn-amber btn-sm" onclick="exportAllDelivery()">导出全部点菜单（一条长清单）</button>
    <button type="button" class="btn ${bulkOn('orders') ? 'btn-primary' : 'btn-ghost'} btn-sm" onclick="bulkToggleMode('orders')">${bulkOn('orders') ? '退出批量' : '批量管理'}</button>
    <button type="button" class="btn btn-ghost btn-sm" onclick="openTrashModal()">回收站${trashCount ? '（' + trashCount + '）' : ''}</button>
    
  </div>
  <div id="ordersBulkBar">${bulkOn('orders') ? bulkBarHTML('orders', filteredOrders().map((o) => o.id), ``) : ''}</div>
  <div id="ordersList">${ordersListHTML()}</div>`;
} // 结束当前代码块

function setOrdersFilter(k) { ui.ordersFilter = k; render(); } // 定义函数 设置 订单列表 筛选
function setOrdersView(v) { // 定义函数 设置 订单列表 视图
  ui.ordersView = (v === 'list') ? 'list' : 'card'; // 更新 ui.orders 视图：(v === '列表') ? '列表' : 'card'
  try { localStorage.setItem('amazing_orders_view', ui.ordersView); } catch (e) {} // 异常保护：尝试执行
  render(); // 重新渲染当前视图
} // 结束当前代码块
function setOrdersDate(d) { ui.ordersDate = d; render(); } // 定义函数 设置 订单列表 日期
function onOrdersQuery(v) { ui.ordersQuery = v; const el = document.getElementById('ordersList'); if (el) el.innerHTML = ordersListHTML(); } // 定义函数 on 订单列表 Query

function deliveryDates() { // 定义函数 配送 Dates
  const set = new Set(); // 定义常量 设置，值为 新建 设置()
  db.orders.forEach((o) => { if (o.deliverAt) set.add(String(o.deliverAt).split('T')[0]); }); // 遍历数组逐项处理
  return Array.from(set).sort(); // 返回 from
} // 结束当前代码块

function filteredOrders() { // 定义函数 filtered 订单列表
  const q = ui.ordersQuery.trim().toLowerCase(); // 定义常量 q，值为 trim
  return db.orders.filter((o) => { // 返回 筛选
    if (ui.ordersFilter !== 'all' && o.status !== ui.ordersFilter) return false; // 如果 ui.orders 筛选 不等于 all，且 o.status 不等于 ui.orders 筛选 则执行
    if (ui.ordersDate) { // 如果 ui.orders 日期 存在 则执行
      const dk = o.deliverAt ? String(o.deliverAt).split('T')[0] : ''; // 定义常量 dk，值为 o.配送At ? String(o.配送At).split…
      if (dk !== ui.ordersDate) return false; // 如果 dk 不等于 ui.orders 日期 则执行
    } // 结束当前代码块
    if (q) { // 如果 q 存在 则执行
      const hay = [o.customerName, o.remark || '', o.orderNo || '', ...(o.items || []).map((i) => itemLabel(i))].join(' ').toLowerCase(); // 定义常量 hay（箭头函数）
      if (!hay.includes(q)) return false; // 如果 !hay.includes q 则执行
    } // 结束当前代码块
    return true; // 返回 true
  }).sort((a, b) => { // 对数组排序
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0; // 定义常量 ta，值为 a.createdAt ? 新建 日期(a.created…
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0; // 定义常量 tb，值为 b.createdAt ? 新建 日期(b.created…
    if (tb !== ta) return tb - ta; // 如果 tb 不等于 ta 则执行
    return String(b.orderNo || '').localeCompare(String(a.orderNo || '')); // 返回 String
  }); // 结束回调或链式调用
} // 结束当前代码块

function ordersListHTML() { // 定义函数 订单列表 列表 HTML
  const list = filteredOrders(); // 定义常量 列表，值为 filtered 订单列表
  if (!list.length) { // 如果 列表 为空 则执行
    const hint = ui.ordersDate === dateKey(new Date(Date.now() + 86400000)) // 定义常量 hint，值为 ui.订单列表日期 === 日期键(新建 日期(日期.no…
      ? '明天还没有订单；可以在上面「配送日期」切到「全部日期」看其他天。' // 处理 ? '明天还没有订单；可以在上面「配送日期」切到「全部日期」看…
      : '换个筛选条件或关键词试试。'; // 处理 : '换个筛选条件或关键词试试。';
    return `<div class="empty"><strong>暂无订单</strong>${db.orders.length ? hint : '到「点单」页选择顾客与菜品，就能开始记账。'}</div>`; // 返回 `<div class="empty"><strong>暂…
  } // 结束当前代码块
  const groups = groupOrders(list); // 定义常量 groups，值为 订单分组 订单列表
  if (ui.ordersView === 'list') return ordersTableHTML(groups); // 如果 ui.orders 视图 等于 'list') return orders Table HTML(gr… 则执行
  return groups.map((g) => orderGroupCardHTML(g)).join(''); // 返回 map
} // 结束当前代码块

/* 订单：列表视图（表格，一行一张合并账单） */
function ordersTableHTML(groups) { // 定义函数 订单列表 Table HTML
  const bulk = bulkOn('orders'); // 定义常量 bulk，值为 bulk On
  const rows = groups.map((g) => { // 定义常量 行（箭头函数）
    const ids = g.orders.map((o) => o.id); // 定义常量 ID 列表（箭头函数）
    const idsArg = JSON.stringify(ids).replace(/"/g, '&quot;'); // 定义常量 ID 列表 Arg，值为 转成 JSON 字符串
    const selIds = bulk ? bulkIds('orders') : []; // 定义常量 sel ID 列表，值为 bulk ? bulkID 列表('订单列表') : []
    const picked = bulk && ids.length > 0 && ids.every((id) => selIds.includes(id)); // 定义常量 picked（箭头函数）
    const allPaid = g.pendingOrders.length === 0; // 定义常量 全部 已收款，值为 g.待收款订单列表.length === 0
    const needAccept = g.orders.some((o) => o.status === 'pending' && !o.acceptedAt); // 定义常量 need 接单（箭头函数）
    const badge = allPaid // 定义常量 badge，值为 全部已收款
      ? '<span class="badge paid">已收款</span>' // 处理 ? '<span class="badge 已收款">已收款<…
      : (g.paidOrders.length ? '<span class="badge pending">部分待收</span>' : '<span class="badge pending">待收款</span>'); // 处理 : (g.已收款订单列表.length ? '<span cl…
    const selfTag = g.orders.some((o) => o.selfOrder) ? '<span class="badge self-order">自助点单</span>' : ''; // 定义常量 self 标签（箭头函数）
    const whoOrder = g.orders.find((o) => orderWhoTagHTML(o)); // 定义常量 谁 订单（箭头函数）
    const whoTag = whoOrder ? orderWhoTagHTML(whoOrder) : ''; // 定义常量 谁 标签，值为 谁订单 ? 订单谁标签HTML(谁订单) : ''
    const fbCount = g.orders.reduce((s, o) => s + orderFeedbacks(o).length, 0); // 定义常量 fb 统计（箭头函数）
    const fbTag = fbCount ? `<button type="button" class="badge fb-badge" onclick="openGroupFeedbackModal(${keyArg(g.key)})">❗ 反馈${fbCount > 1 ? ' ' + fbCount : ''}</button>` : ''; // 定义常量 fb 标签，值为 fb统计 ? `<button type="button"…
    const deliverTxt = (g.orders[0] && g.orders[0].deliverAt) ? esc(deliverText(g.orders[0].deliverAt)) : '—'; // 定义常量 配送 Txt，值为 (g.订单列表[0] && g.订单列表[0].配送At)…
    const kArg = keyArg(g.key); // 定义常量 k Arg，值为 键 Arg
    /* 以下多行模板生成「订单列表 Table HTML」的页面 HTML 结构 */
    return `<tr class="${picked ? 'sel' : ''}">
      ${bulk ? `<td><label class="order-check"><input type="checkbox" class="bulk-check" ${picked ? 'checked' : ''} onchange="bulkToggleOrderIds(${idsArg})"></label></td>` : ''}
      <td><div class="ot-cust">${esc(g.customerName)}</div><div class="ot-tags">${selfTag}${whoTag}${fbTag}</div></td>
      <td style="white-space:nowrap">${deliverTxt}</td>
      <td class="ot-items">${esc(mergedGroupItemsText(g))}</td>
      <td class="ot-num">${fmt(g.total)}</td>
      <td><div class="ot-badges">${badge}${needAccept ? '<span class="badge pending">待接单</span>' : ''}</div></td>
      <td><div class="ot-ops">
        ${needAccept ? `<button type="button" class="btn btn-primary btn-sm" onclick="acceptOrderGroup(${kArg})">接单</button>` : ''}
        <button type="button" class="btn btn-ghost btn-sm" onclick="openOrderGroupDetail(${kArg})">详情 ›</button>
      </div></td>
    </tr>`;
  }).join(''); // 处理 }).join('');
  /* 以下多行模板生成「订单列表 Table HTML」的页面 HTML 结构 */
  return `<div class="orders-table-wrap"><table class="orders-table">
    <thead><tr>${bulk ? '<th></th>' : ''}<th>顾客</th><th>配送</th><th>菜品 / 口味</th><th>应收</th><th>状态</th><th>操作</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
} // 结束当前代码块

/* ===== 同一顾客 + 同一配送日 → 合并成一张账单 ===== */
function orderDayKey(o) { // 定义函数 订单 日 键
  if (o.deliverAt) return String(o.deliverAt).split('T')[0]; // 如果 o.配送At return String o.配送At .spli… 则执行
  if (o.createdAt) return dateKey(new Date(o.createdAt)); // 如果 o.createdAt return 日期键 新建 日期 o.cr… 则执行
  return ''; // 返回 
} // 结束当前代码块
function orderGroupKey(o) { // 定义函数 订单 订单分组 键
  return (o.customerId || ('name:' + (o.customerName || '顾客'))) + '|' + orderDayKey(o); // 返回 (o.顾客ID || ('名称:' + (o.顾客名称 |…
} // 结束当前代码块
function groupOrders(list) { // 定义函数 订单分组 订单列表
  const map = new Map(); // 定义常量 map，值为 新建 Map()
  list.forEach((o) => { // 遍历数组逐项处理
    const k = orderGroupKey(o); // 定义常量 k，值为 订单 订单分组 键
    if (!map.has(k)) map.set(k, { key: k, customerId: o.customerId || '', customerName: o.customerName || '顾客', dayKey: orderDayKey(o), orders: [] }); // 如果 !map.是否包含 k map.设置 k, 键: k, 顾客ID:…，或 '', 顾客名称: o.顾客… 则执行
    map.get(k).orders.push(o); // 向数组追加元素
  }); // 结束回调或链式调用
  return Array.from(map.values()).map((g) => { // 返回 from
    g.orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); // 对数组排序
    const pendingOrders = g.orders.filter((o) => o.status === 'pending'); // 定义常量 待收款 订单列表（箭头函数）
    const paidOrders = g.orders.filter((o) => o.status === 'paid'); // 定义常量 已收款 订单列表（箭头函数）
    const sum = (arr, f) => r2(arr.reduce((s, o) => s + Number(f(o) || 0), 0)); // 定义常量 sum（箭头函数）
    return Object.assign(g, { // 返回 assign
      pendingOrders, paidOrders, // 处理 待收款订单列表, 已收款订单列表,
      total: sum(g.orders, (o) => o.total), // 处理 合计: sum(g.订单列表, (o) => o.合计),
      pendingTotal: sum(pendingOrders, (o) => o.total), // 处理 待收款合计: sum(待收款订单列表, (o) => o.合计…
      due: sum(paidOrders, (o) => o.total), // 处理 应收: sum(已收款订单列表, (o) => o.合计),
      received: sum(paidOrders, (o) => o.received), // 处理 实收: sum(已收款订单列表, (o) => o.实收),
      tip: sum(paidOrders, (o) => Math.max(0, r2((o.received || 0) - o.total))), // 处理 小费: sum(已收款订单列表, (o) => Math.ma…
      disc: sum(paidOrders, (o) => Math.max(0, r2(o.total - (o.received || 0)))) // 处理 优惠: sum(已收款订单列表, (o) => Math.ma…
    }); // 结束回调或链式调用
  }); // 结束回调或链式调用
} // 结束当前代码块

function mergedGroupItemsText(g) { // 定义函数 merged 订单分组 菜品条目 文本
  const map = new Map(); // 定义常量 map，值为 新建 Map()
  g.orders.forEach((o) => (o.items || []).forEach((it) => { // 遍历数组逐项处理
    const f = itemFlavorOf(it, o); // 定义常量 f，值为 菜品条目 口味 Of
    const k = itemLabel({ name: it.name, remark: f }); // 定义常量 k，值为 菜品条目 Label
    map.set(k, (map.get(k) || 0) + (Number(it.qty) || 0)); // 调用 设置
  })); // 处理 }));
  const arr = Array.from(map.entries()).map(([k, q]) => `${k}×${q}`); // 定义常量 arr（箭头函数）
  return arr.slice(0, 8).join('、') + (arr.length > 8 ? ` 等 ${arr.length} 种` : ''); // 返回 slice
} // 结束当前代码块
function keyArg(k) { return `decodeURIComponent('${encodeURIComponent(k)}')`; } // 定义函数 键 Arg

function orderGroupCardHTML(g) { // 定义函数 订单 订单分组 Card HTML
  const bulk = bulkOn('orders'); // 定义常量 bulk，值为 bulk On
  const ids = g.orders.map((o) => o.id); // 定义常量 ID 列表（箭头函数）
  const selIds = bulk ? bulkIds('orders') : []; // 定义常量 sel ID 列表，值为 bulk ? bulkID 列表('订单列表') : []
  const picked = bulk && ids.length > 0 && ids.every((id) => selIds.includes(id)); // 定义常量 picked（箭头函数）
  const allPaid = g.pendingOrders.length === 0; // 定义常量 全部 已收款，值为 g.待收款订单列表.length === 0
  const badge = allPaid // 定义常量 badge，值为 全部已收款
    ? `<span class="badge paid">已收款</span>` // 处理 ? `<span class="badge 已收款">已收款<…
    : (g.paidOrders.length ? `<span class="badge pending">部分待收</span>` : `<span class="badge pending">待收款</span>`); // 处理 : (g.已收款订单列表.length ? `<span cl…
  const selfTag = g.orders.some((o) => o.selfOrder) ? '<span class="badge self-order">自助点单</span>' : ''; // 定义常量 self 标签（箭头函数）
  const whoOrder = g.orders.find((o) => orderWhoTagHTML(o)); // 定义常量 谁 订单（箭头函数）
  const whoTag = whoOrder ? orderWhoTagHTML(whoOrder) : ''; // 定义常量 谁 标签，值为 谁订单 ? 订单谁标签HTML(谁订单) : ''
  const needAccept = g.orders.some((o) => o.status === 'pending' && !o.acceptedAt); // 定义常量 need 接单（箭头函数）
  const acceptTag = needAccept ? '<span class="badge pending">待接单</span>' : ''; // 定义常量 接单 标签，值为 need接单 ? '<span class="badge …
  const fbCount = g.orders.reduce((s, o) => s + orderFeedbacks(o).length, 0); // 定义常量 fb 统计（箭头函数）
  const fbTag = fbCount ? `<button type="button" class="badge fb-badge" onclick="openGroupFeedbackModal(${keyArg(g.key)})" title="查看客户反馈">❗ 反馈${fbCount > 1 ? ' ' + fbCount : ''}</button>` : ''; // 定义常量 fb 标签，值为 fb统计 ? `<button type="button"…

  const deliverTxt = (g.orders[0] && g.orders[0].deliverAt) ? `配送 ${esc(deliverText(g.orders[0].deliverAt))}` : ''; // 定义常量 配送 Txt，值为 (g.订单列表[0] && g.订单列表[0].配送At)…
  const idsArg = JSON.stringify(ids).replace(/"/g, '&quot;'); // 定义常量 ID 列表 Arg，值为 转成 JSON 字符串
  const kArg = keyArg(g.key); // 定义常量 k Arg，值为 键 Arg

  /* 以下多行模板生成「订单 订单分组 Card HTML」的页面 HTML 结构 */
  return `<article class="order-card bill-card bill-row-card ${picked ? 'sel' : ''}">
    <div class="bill-main">
      <div class="bill-topline">
        ${bulk ? `<label class="order-check"><input type="checkbox" class="bulk-check" ${picked ? 'checked' : ''} onchange="bulkToggleOrderIds(${idsArg})"></label>` : ''}
        <span class="avatar" style="width:30px;height:30px;font-size:13px">${esc(initial(g.customerName))}</span>
        <span class="order-cust" style="font-size:15px">${esc(g.customerName)}</span>
        ${badge}${acceptTag}${selfTag}${whoTag}${fbTag}
        <span class="summary-hint">共 ${g.orders.length} 笔</span>
      </div>
      <div class="bill-inline-info">
        ${deliverTxt ? `<span class="bi-deliver">${deliverTxt}</span>` : ''}
        <span class="bi-items">${esc(mergedGroupItemsText(g))}</span>
      </div>
      <div class="bill-inline-nums">
        ${g.pendingOrders.length ? `<span class="warn">待收<b>${fmt(g.pendingTotal)}</b></span>` : `<span class="ok">已收<b>${fmt(g.received)}</b></span>`}
        ${g.tip > 0.004 ? `<span class="ok">小费 +${fmt(g.tip)}</span>` : ''}
        <span class="bi-total">总金额<b>${fmt(g.total)}</b></span>
      </div>
    </div>
    <div class="bill-side-btns">
      ${needAccept ? `<button type="button" class="btn btn-primary btn-side-accept" onclick="acceptOrderGroup(${kArg})">接单</button>` : `<button type="button" class="btn btn-ghost btn-side-accept" disabled>${g.pendingOrders.length ? '已接单' : '已收清'}</button>`}
      <button type="button" class="btn btn-danger-ghost btn-side-del" onclick="deleteOrderGroup(${kArg})">删除</button>
      <button type="button" class="btn btn-ghost btn-side-detail" onclick="openOrderGroupDetail(${kArg})">详情 ›</button>
    </div>
  </article>`;
} // 结束当前代码块

/* 删除某位顾客这一天的整张合并账单：先弹系统确认框，再移入回收站 */
function deleteOrderGroup(groupKey) { // 定义函数 删除 订单 订单分组
  const list = db.orders.filter((o) => orderGroupKey(o) === groupKey); // 定义常量 列表（箭头函数）
  if (!list.length) return; // 如果 列表 为空 则执行
  const n = list.length; // 定义常量 n，值为 列表.length
  const sum = r2(list.reduce((s, o) => s + o.total, 0)); // 定义常量 sum（箭头函数）
  if (!confirm(`确定删除 ${list[0].customerName} 的这 ${n} 笔订单（共 ${fmt(sum)}）吗？\n删除后会移入订单回收站，之后还可以恢复。`)) return; // 如果 !确认 `确定删除 列表[0].顾客名称 的这 n 笔订单（共 格… 则执行
  moveOrdersToTrash(list.map((o) => o.id)); // 逐项转换生成新数组
  if (orderDetailKey === groupKey) closeModal(); // 如果 订单 详情 键 等于 订单分组 Key) close Modal( 则执行
  toast(`已将 ${n} 笔订单移入回收站（可恢复）`); // 提示用户：已将 ${n} 笔订单移入回收站（可恢复）
} // 结束当前代码块

/* 右上角「详情 ›」弹窗：订单号、单笔明细、改口味、收款单都在这里面 */
let orderDetailKey = ''; // 定义变量 订单 详情 键，值为 
function openOrderGroupDetail(groupKey) { // 定义函数 打开 订单 订单分组 详情
  const list = db.orders.filter((o) => orderGroupKey(o) === groupKey) // 定义常量 列表（箭头函数）
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); // 对数组排序
  if (!list.length) { closeModal(); render(); return; } // 如果 !列表.length 关闭弹窗 ; 渲染 则执行
  orderDetailKey = groupKey; // 更新 订单 详情 键：订单分组键
  const groups = groupOrders(list); // 定义常量 groups，值为 订单分组 订单列表
  const g = groups[0]; // 定义常量 g，值为 groups[0]
  const kArg = keyArg(groupKey); // 定义常量 k Arg，值为 键 Arg
  const blocks = list.map((o) => { // 定义常量 blocks（箭头函数）
    /* 以下多行模板生成「打开 订单 订单分组 详情」的页面 HTML 结构 */
    const items = (o.items || []).map((it, idx) => { const f = itemFlavorOf(it, o); return `<div class="bdi-row">
        <div class="bdi-name">${esc(it.name)} ×${it.qty}</div>
        <button type="button" class="bdi-flavor ${f ? 'on' : ''}" onclick="openOrderItemFlavor('${o.id}',${idx})">${f ? esc(f) : '＋ 口味'}</button>
      </div>`; }).join('');
    const amt = o.status === 'paid' ? `${fmt(o.total)}（实收 ${fmt(o.received || 0)}）` : fmt(o.total); // 定义常量 amt，值为 o.状态 === '已收款' ? `{格式化(o.合计)}…
    /* 以下多行模板生成「打开 订单 订单分组 详情」的页面 HTML 结构 */
    return `<div class="bill-order bill-detail-order">
      <div class="bill-order-top">
        <span class="order-no">订单号 #${esc(o.orderNo || '')}</span>
        ${orderFeedbacks(o).length ? `<button type="button" class="badge fb-badge" onclick="openGroupFeedbackModal(${kArg})">❗ 反馈</button>` : ''}
        <span class="badge ${o.status === 'paid' ? 'paid' : 'pending'}">${o.status === 'paid' ? '已收款' : '待收款'}</span>
        ${o.selfOrder ? '<span class="badge self-order">自助点单</span>' : ''}${o.acceptedAt ? '<span class="badge accepted">已接单</span>' : '<span class="badge pending">待接单</span>'}${orderWhoTagHTML(o)}
        <span class="order-time">下单 ${fmtDateTime(o.createdAt)}</span>
      </div>
      <div class="bill-detail-items">${items || '<div class="summary-hint">这一笔没有菜品明细</div>'}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <span style="font-weight:700;color:#2d3b35">${amt}</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-ghost btn-sm" onclick="startEditOrder('${o.id}')">✎ 修改此单</button>
          <button type="button" class="btn btn-danger-ghost btn-sm" onclick="deleteOrder('${o.id}')">删除此笔</button>
        </div>
      </div>
    </div>`;
  }).join(''); // 处理 }).join('');

  /* 以下多行模板生成「打开 订单 订单分组 详情」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="订单详情" style="max-width:640px">
      <div class="modal-head"><h3>订单详情 · ${esc(g.customerName)}</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div class="pay-cust">${g.orders[0] && g.orders[0].deliverAt ? '配送 ' + esc(deliverText(g.orders[0].deliverAt)) + ' · ' : ''}共 ${list.length} 笔 · 应收 ${fmt(g.total)}${g.pendingOrders.length ? ' · 待收 ' + fmt(g.pendingTotal) : ' · 已全部收清'} · 点每份菜右边的口味按钮可直接改</div>
      <div style="max-height:52vh;overflow:auto;margin-top:6px">${blocks}</div>
      <div class="modal-actions" style="margin-top:12px;flex-wrap:wrap">
        ${list.some((o) => o.selfOrder && o.status === 'pending' && o.acceptedAt) ? `<button type="button" class="btn btn-amber" onclick="withdrawAcceptGroup(${kArg})">重新允许修改（撤回接单）</button>` : ''}
        ${g.pendingOrders.length ? `<button type="button" class="btn btn-amber" onclick="openGroupPendingReceipt(${kArg})">待收款单</button>` : ''}
        ${g.paidOrders.length ? `<button type="button" class="btn btn-ghost" onclick="openGroupPaidReceipt(${kArg})">收款单</button>` : ''}
        <button type="button" class="btn btn-ghost" onclick="closeModal()">关闭</button>
      </div>
    </div>
  </div>`;
} // 结束当前代码块

/* 撤回接单：让已接单的自助订单重新变成「待接单」，客户又可以修改自己的订单 */
function withdrawAcceptGroup(groupKey) { // 定义函数 withdraw 接单 订单分组
  const list = db.orders.filter((o) => orderGroupKey(o) === groupKey && o.selfOrder && o.status === 'pending' && o.acceptedAt); // 定义常量 列表（箭头函数）
  if (!list.length) { toast('这单没有已接单的自助订单'); return; } // 如果 !列表.length 轻提示 '这单没有已接单的自助订单' 则执行
  if (!confirm(`确定撤回接单，让客户重新可以修改这 ${list.length} 笔订单吗？`)) return; // 如果 !确认 `确定撤回接单，让客户重新可以修改这 列表.length … 则执行
  list.forEach((o) => { delete o.acceptedAt; }); // 遍历数组逐项处理
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
  if (orderDetailKey === groupKey) openOrderGroupDetail(groupKey); // 如果 订单 详情 键 等于 订单分组 Key) open 订单 订单分组 Detail(group 键 则执行
  toast('已撤回接单，客户现在可以重新修改订单'); // 提示用户：已撤回接单，客户现在可以重新修改订单
  if (cloudConfigured()) { try { cloudPush(false); } catch (e) {} } // 如果 云端Configured try 云端推送 false ; cat… 则执行
} // 结束当前代码块

function deleteOrder(id) { // 定义函数 删除 订单
  const o = db.orders.find((x) => x.id === id); // 定义常量 o（箭头函数）
  if (!o) return; // 如果 o 不存在 则执行
  if (!confirm(`确定删除订单 #${o.orderNo || ''}（${o.customerName} · ${fmt(o.total)}）吗？\n删除后会移入订单回收站，之后还可以恢复。`)) return; // 如果 !确认 `确定删除订单 # o.订单编号，或 '' （ o.顾客名称 · 格式化 o.合计 ）吗？\n… 则执行
  moveOrdersToTrash([id]); // 调用 移动 订单列表 To 回收站
  if (orderDetailKey) { // 如果 订单 详情 键 存在 则执行
    if (db.orders.some((x) => orderGroupKey(x) === orderDetailKey)) openOrderGroupDetail(orderDetailKey); // 如果 db.订单列表.some x => 订单订单分组键 x === 订… 则执行
    else closeModal(); // 关闭当前弹窗
  } // 结束当前代码块
  toast('订单已移入回收站（可恢复）'); // 提示用户：订单已移入回收站（可恢复）
} // 结束当前代码块

/* ---------- 口味跟着每份菜走：多选口味弹窗（不弹输入框） ---------- */
let editOrderCtx = null; // 定义变量 编辑 订单 上下文，值为 null
let editOrderPicked = []; // 定义变量 编辑 订单 Picked 列表
let flavorCtx = null; // 定义变量 口味 上下文，值为 null

function flavorPickerHTML() { // 定义函数 口味 Picker HTML
  const opts = flavorOptsAll(); // 定义常量 opts，值为 口味 Opts 全部
  editOrderPicked.forEach((t) => { if (!opts.includes(t)) opts.push(t); }); // 遍历数组逐项处理
  if (!opts.length) return `<div class="summary-hint">口味列表是空的，先到「口味」页添加（如辣、不辣、海鲜酱）。</div>`; // 如果 opts 为空 则执行
  return `<div class="remark-chips">${opts.map((t) => {
    const on = editOrderPicked.includes(t);
    return `<button type="button" class="remark-chip ${on ? 'active' : ''}" data-text="${esc(t)}" onclick="toggleEditFlavor(this.dataset.text)">${on ? '✓ ' : ''}${esc(pricedFlavorLabel(t))}</button>`;
  }).join('')}</div>`;
} // 结束当前代码块

function toggleEditFlavor(text) { // 定义函数 切换 编辑 口味
  const i = editOrderPicked.indexOf(text); // 定义常量 i，值为 index Of
  if (i >= 0) editOrderPicked.splice(i, 1); else editOrderPicked.push(text); // 如果 i 不小于 0) edit 订单 Picked.splice(i, 1); else edit 订单 … 则执行
  const box = document.getElementById('editFlavorChips'); // 定义常量 box，值为 获取 id 为 editFlavorChips 的元素
  if (box) box.innerHTML = flavorPickerHTML(); // 如果 box box.innerHTML = 口味PickerHTML 则执行
} // 结束当前代码块

/* 点单页「本单汇总」里某一份菜的「选口味」按钮 */
function openCartFlavor(lid) { // 定义函数 打开 购物车 口味
  const line = cartLines().find((l) => l.lid === lid); // 定义常量 line（箭头函数）
  if (!line) return; // 如果 line 不存在 则执行
  const d = db.dishes.find((x) => x.id === line.dishId); // 定义常量 d（箭头函数）
  if (!d) return; // 如果 d 不存在 则执行
  flavorCtx = { mode: 'cart', lid }; // 更新 口味 上下文：对象数据
  editOrderPicked = splitRemark(line.remark); // 更新 编辑 订单 Picked：split 备注
  renderFlavorModal(d.name, line.qty); // 调用 渲染 口味 弹窗
} // 结束当前代码块

/* 订单页「改口味」→ 给某一单里的某一份菜选口味 */
function openOrderItemFlavor(orderId, idx) { // 定义函数 打开 订单 菜品条目 口味
  const o = db.orders.find((x) => x.id === orderId); // 定义常量 o（箭头函数）
  const it = o && (o.items || [])[idx]; // 定义常量 it，值为 o && (o.菜品条目 || [])[idx]
  if (!it) return; // 如果 it 不存在 则执行
  flavorCtx = { mode: 'order', orderId, idx }; // 更新 口味 上下文：对象数据
  editOrderPicked = splitRemark(itemFlavorOf(it, o)); // 更新 编辑 订单 Picked：split 备注
  renderFlavorModal(it.name, it.qty); // 调用 渲染 口味 弹窗
} // 结束当前代码块

function renderFlavorModal(name, qty) { // 定义函数 渲染 口味 弹窗
  const isCart = flavorCtx && flavorCtx.mode === 'cart'; // 定义常量 是否为 购物车，值为 口味上下文 && 口味上下文.mode === '购物车'
  /* 以下多行模板生成「渲染 口味 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeFlavorModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="选口味">
      <div class="modal-head"><h3>选口味 · ${esc(name)}</h3><button type="button" class="modal-close" onclick="closeFlavorModal()">✕</button></div>
      <div class="pay-cust">这一份 ×${qty}${isCart ? '' : ''}　·　口味只对这一份菜生效</div>
      <div class="field">
        <label>口味（可多选）</label>
        <div id="editFlavorChips">${flavorPickerHTML()}</div>
      </div>
      <div class="modal-actions">
        ${isCart ? `<button type="button" class="btn btn-ghost" onclick="dupCartLine()">＋ 再加一份（另选口味）</button>` : ''}
        <button type="button" class="btn btn-ghost" onclick="closeFlavorModal()">取消</button>
        <button type="button" class="btn btn-primary btn-lg" onclick="saveFlavorPick()">确定</button>
      </div>
    </div>
  </div>`;
} // 结束当前代码块

function closeFlavorModal() { // 定义函数 关闭 口味 弹窗
  const backOrder = (flavorCtx && flavorCtx.mode === 'order') ? flavorCtx.orderId : null; // 定义常量 back 订单，值为 (口味上下文 && 口味上下文.mode === '订单'…
  const backGroup = (flavorCtx && flavorCtx.mode === 'order' && orderDetailKey) ? orderDetailKey : ''; // 定义常量 back 订单分组，值为 (口味上下文 && 口味上下文.mode === '订单'…
  flavorCtx = null; editOrderPicked = []; // 更新 口味 上下文：null; 编辑订单Picked = []
  if (backGroup) { openOrderGroupDetail(backGroup); return; } // 如果 back订单分组 打开订单订单分组详情 back订单分组 则执行
  if (backOrder) { editOrderRemark(backOrder); return; } // 如果 back订单 编辑订单备注 back订单 则执行
  closeModal(); // 关闭当前弹窗
} // 结束当前代码块

function saveFlavorPick() { // 定义函数 保存 口味 选择
  if (!flavorCtx) return; // 如果 口味 上下文 不存在 则执行
  const text = editOrderPicked.join('；'); // 定义常量 文本，值为 join
  const ctx = flavorCtx; // 定义常量 上下文，值为 口味上下文
  if (ctx.mode === 'cart') { // 如果 ctx.mode 等于 cart 则执行
    const line = cartLines().find((l) => l.lid === ctx.lid); // 定义常量 line（箭头函数）
    if (line) line.remark = text; // 如果 line 存在 则执行
    flavorCtx = null; editOrderPicked = []; // 更新 口味 上下文：null; 编辑订单Picked = []
    closeModal(); // 关闭当前弹窗
    renderDishArea(); renderSummary(); // 调用 渲染 菜品 Area
    toast(text ? '口味已选：' + text : '已清空这一份的口味'); // 调用 轻提示
    return; // 直接返回，结束当前函数
  } // 结束当前代码块
  const o = db.orders.find((x) => x.id === ctx.orderId); // 定义常量 o（箭头函数）
  const it = o && (o.items || [])[ctx.idx]; // 定义常量 it，值为 o && (o.菜品条目 || [])[上下文.idx]
  if (it && o) { // 如果 it 存在，且 o 存在 则执行
    const oldRemark = itemFlavorOf(it, o); // 定义常量 old 备注，值为 菜品条目 口味 Of
    const base = r2((Number(it.price) || 0) - flavorExtra(oldRemark)); // 定义常量 base，值为 r2
    it.remark = text; // 更新 it.remark：文本
    it.price = r2(base + flavorExtra(text)); // 更新 it.price：r2
    o.total = r2((o.items || []).reduce((s, x) => s + (Number(x.price) || 0) * (Number(x.qty) || 0), 0)); // 归并计算数组
  } // 结束当前代码块
  if (o) save(); // 如果 o 保存 则执行
  const backGroup = orderDetailKey; // 定义常量 back 订单分组，值为 订单详情键
  flavorCtx = null; editOrderPicked = []; // 更新 口味 上下文：null; 编辑订单Picked = []
  render(); // 重新渲染当前视图
  if (backGroup) openOrderGroupDetail(backGroup); else editOrderRemark(ctx.orderId); // 如果 back订单分组 打开订单订单分组详情 back订单分组 ; el… 则执行
  toast('口味已更新'); // 提示用户：口味已更新
} // 结束当前代码块

/* 同一道菜再来一份、换个口味 */
function dupCartLine() { // 定义函数 dup 购物车 Line
  if (!flavorCtx || flavorCtx.mode !== 'cart') return; // 如果 口味 上下文 不存在，或 口味 Ctx.mode 不等于 cart 则执行
  const lines = cartLines(); // 定义常量 lines，值为 购物车 Lines
  const i = lines.findIndex((l) => l.lid === flavorCtx.lid); // 定义常量 i（箭头函数）
  if (i < 0) return; // 如果 i 小于 0 则执行
  const src = lines[i]; // 定义常量 src，值为 lines[i]
  const nl = { lid: newLineId(), dishId: src.dishId, qty: 1, remark: '' }; // 定义常量 nl 对象
  lines.splice(i + 1, 0, nl); // 删除或插入数组元素
  flavorCtx = { mode: 'cart', lid: nl.lid }; // 更新 口味 上下文：对象数据
  editOrderPicked = []; // 更新 编辑 订单 Picked：列表数据
  const d = db.dishes.find((x) => x.id === nl.dishId); // 定义常量 d（箭头函数）
  renderDishArea(); renderSummary(); // 调用 渲染 菜品 Area
  renderFlavorModal(d ? d.name : '', 1); // 调用 渲染 口味 弹窗
  toast('已再加一份，接着选这一份的口味'); // 提示用户：已再加一份，接着选这一份的口味
} // 结束当前代码块

/* 订单页：列出这一单的每份菜，点某道菜改它的口味（多选） */
function editOrderRemark(orderId) { // 定义函数 编辑 订单 备注
  const o = db.orders.find((x) => x.id === orderId); // 定义常量 o（箭头函数）
  if (!o) return; // 如果 o 不存在 则执行
  editOrderCtx = o; // 更新 编辑 订单 上下文：o
  /* 旧订单的整单口味（remark）→ 先分到每份菜上，之后就能逐份单独改 */
  if (o.remark && (o.items || []).length) { // 如果 o.remark 存在，且 o.菜品条目，或 [] .length 则执行
    (o.items || []).forEach((it) => { if (!it.remark) it.remark = String(o.remark); }); // 遍历数组逐项处理
    o.remark = ''; // 更新 o.remark：
    save(); // 保存数据到本地并安排同步
  } // 结束当前代码块
  /* 以下多行模板生成「编辑 订单 备注」的页面 HTML 结构 */
  const rows = (o.items || []).map((it, idx) => `<div class="row-item">
      <div class="row-main"><div class="row-title">${esc(it.name)}<span style="color:#8b948d;font-size:12px;margin-left:5px">×${it.qty}</span></div></div>
      <button type="button" class="btn btn-ghost btn-sm" style="${it.remark ? 'border-color:#e3c88f;background:#fdf3e1;color:#8a5a0d' : ''}" onclick="openOrderItemFlavor('${o.id}',${idx})">${it.remark ? '口味：' + esc(it.remark) : '＋ 选口味'}</button>
    </div>`).join('');
  /* 以下多行模板生成「编辑 订单 备注」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="修改口味">
      <div class="modal-head"><h3>修改口味 · ${esc(o.customerName)}</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div class="pay-cust">${o.deliverAt ? '配送 ' + esc(deliverText(o.deliverAt)) + ' · ' : ''}口味跟着每一份菜走，点右边按钮单独选（可多选）</div>
      <div class="table-card" style="max-height:48vh;overflow:auto">${rows || '<div class="empty" style="margin:10px">这一单没有菜品明细</div>'}</div>
      <div class="modal-actions" style="margin-top:14px">
        <button type="button" class="btn btn-ghost" onclick="closeModal()">完成</button>
      </div>
    </div>
  </div>`;
} // 结束当前代码块

