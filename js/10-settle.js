/* 周区间与周结算视图 */
/* =========================================================
   周区间
   ========================================================= */function currentRange() {
  if (ui.customRange && ui.customRange.start && ui.customRange.end) { // 如果 ui.custom 区间 存在，且 ui.custom Range.start 存在，且 ui.cus… 则执行
    return { start: ui.customRange.start, end: ui.customRange.end, isCustom: true }; // 返回 对象数据
  } // 结束当前代码块
  const mon = addDays(mondayOf(new Date()), ui.weekOffset * 7); // 定义常量 mon，值为 添加 Days
  const sun = addDays(mon, 6); // 定义常量 sun，值为 添加 Days
  return { start: dateKey(mon), end: dateKey(sun), isCustom: false }; // 返回 对象数据
} // 结束当前代码块
function fmtRange(range) { // 定义函数 格式化 区间
  const s = bjParts(parseKey(range.start)); // 定义常量 s，值为 bj Parts
  const e = bjParts(parseKey(range.end)); // 定义常量 e，值为 bj Parts
  const left = `${s.y}年${s.mo}月${s.d}日`; // 定义常量 left，值为 `{s.y}年{s.mo}月{s.d}日`
  const right = s.y === e.y // 定义常量 right，值为 s.y === e.y
    ? `${e.mo}月${e.d}日` // 处理 ? `{e.mo}月{e.d}日`
    : `${e.y}年${e.mo}月${e.d}日`; // 处理 : `{e.y}年{e.mo}月{e.d}日`;
  return `${left} – ${right}`; // 返回 `{left} – {right}`
} // 结束当前代码块
function rangeTag(range) { // 定义函数 区间 标签
  if (range.isCustom) return '自定义区间'; // 如果 range.is Custom 存在 则执行
  if (ui.weekOffset === 0) return '本周'; // 如果 ui.week Offset 等于 0 则执行
  if (ui.weekOffset === -1) return '上周'; // 如果 ui.week Offset 等于 1 则执行
  if (ui.weekOffset === 1) return '下周'; // 如果 ui.week Offset 等于 1 则执行
  return ui.weekOffset < 0 ? `${-ui.weekOffset} 周前` : `${ui.weekOffset} 周后`; // 返回 ui.周Offset < 0 ? `{-ui.周Offse…
} // 结束当前代码块
function weekStep(n) { ui.customRange = null; ui.weekOffset += n; render(); } // 定义函数 周 Step
function gotoThisWeek() { ui.customRange = null; ui.weekOffset = 0; render(); } // 定义函数 goto This 周
function toggleCustomRange() { // 定义函数 切换 Custom 区间
  if (ui.customRange) { ui.customRange = null; ui.weekOffset = 0; } // 如果 ui.custom 区间 存在 则执行
  else { const r = currentRange(); ui.customRange = { start: r.start, end: r.end }; } // 否则执行以下分支
  render(); // 重新渲染当前视图
} // 结束当前代码块
function applyCustomRange() { // 定义函数 应用 Custom 区间
  const sEl = document.getElementById('customStart'); // 定义常量 s El，值为 获取 id 为 customStart 的元素
  const eEl = document.getElementById('customEnd'); // 定义常量 e El，值为 获取 id 为 customEnd 的元素
  if (!sEl || !eEl) return; // 如果 s El 不存在，或 e El 不存在 则执行
  const s = sEl.value, e = eEl.value; // 定义常量 s，值为 sEl.值, e = eEl.值
  if (!s || !e) { toast('请选择完整的起止日期'); return; } // 如果 s 不存在，或 !e 轻提示 '请选择完整的起止日期' 则执行
  if (s > e) { toast('开始日期不能晚于结束日期'); return; } // 如果 s 大于 e) { toast('开始日期不能晚于结束日期' 则执行
  ui.customRange = { start: s, end: e }; // 更新 ui.custom 区间：对象数据
  render(); // 重新渲染当前视图
} // 结束当前代码块

/* =========================================================
   视图：周结算
   ========================================================= */
function settleData(range) { // 定义函数 结算 数据
  const paid = db.orders.filter((o) => o.status === 'paid' && o.paidAt && inRange(dateKey(new Date(o.paidAt)), range)); // 定义常量 已收款（箭头函数）
  const pending = db.orders.filter((o) => o.status === 'pending' && inRange(dateKey(new Date(o.createdAt)), range)); // 定义常量 待收款（箭头函数）
  const map = new Map(); // 定义常量 map，值为 新建 Map()
  const ensure = (id, name) => { // 定义常量 确保（箭头函数）
    if (!map.has(id)) map.set(id, { customerId: id, name: name || '未知顾客', orders: [], pending: [] }); // 如果 !map.是否包含 ID map.设置 ID, 顾客ID: ID,…，或 '未知顾客', 订单列表: … 则执行
    return map.get(id); // 返回 获取
  }; // 结束回调或链式调用
  paid.forEach((o) => ensure(o.customerId, o.customerName).orders.push(o)); // 遍历数组逐项处理
  pending.forEach((o) => ensure(o.customerId, o.customerName).pending.push(o)); // 遍历数组逐项处理

  const cards = Array.from(map.values()).map((g) => { // 定义常量 cards（箭头函数）
    const pendingTotalTmp = r2(g.pending.reduce((s, o) => s + o.total, 0)); // 定义常量 待收款 合计 Tmp（箭头函数）
    const due = r2(r2(g.orders.reduce((s, o) => s + o.total, 0)) + pendingTotalTmp); // 定义常量 应收（箭头函数）
    const received = r2(g.orders.reduce((s, o) => s + (o.received || 0), 0)); // 定义常量 实收（箭头函数）
    const tip = r2(g.orders.reduce((s, o) => s + Math.max(0, r2((o.received || 0) - o.total)), 0)); // 定义常量 小费（箭头函数）
    const disc = r2(g.orders.reduce((s, o) => s + Math.max(0, r2(o.total - (o.received || 0))), 0)); // 定义常量 优惠（箭头函数）
    const pendingTotal = r2(g.pending.reduce((s, o) => s + o.total, 0)); // 定义常量 待收款 合计（箭头函数）
    return Object.assign({}, g, { due, received, tip, disc, pendingTotal, count: g.orders.length }); // 返回 assign
  }).sort((a, b) => { // 对数组排序
    const pa = (a.pending.length === 0 && a.orders.length > 0) ? 1 : 0; // 定义常量 pa，值为 (a.待收款.length === 0 && a.订单列表…
    const pb = (b.pending.length === 0 && b.orders.length > 0) ? 1 : 0; // 定义常量 pb，值为 (b.待收款.length === 0 && b.订单列表…
    if (pa !== pb) return pa - pb; // 如果 pa 不等于 pb 则执行
    return (b.received - a.received) || a.name.localeCompare(b.name, 'zh'); // 返回 (b.实收 - a.实收) || a.名称.localeC…
  }); // 结束回调或链式调用

  const totals = { // 定义常量 totals 对象
    customers: cards.length, // 属性 顾客列表：cards.length
    count: paid.length, // 属性 统计：已收款.length
    due: r2(paid.reduce((s, o) => s + o.total, 0) + pending.reduce((s, o) => s + o.total, 0)), // 归并计算数组
    received: r2(paid.reduce((s, o) => s + (o.received || 0), 0)), // 归并计算数组
    tip: r2(cards.reduce((s, c) => s + c.tip, 0)), // 归并计算数组
    disc: r2(cards.reduce((s, c) => s + c.disc, 0)) // 归并计算数组
  }; // 结束回调或链式调用
  return { cards, totals }; // 返回 对象数据
} // 结束当前代码块

function viewSettle() { // 定义函数 视图 结算
  const range = currentRange(); // 定义常量 区间，值为 当前 区间
  const { cards, totals } = settleData(range); // 解构取出 cards, totals
  const receiptCards = cards.filter((c) => c.count > 0); // 定义常量 收款单 Cards（箭头函数）
  const pendingCards = cards.filter((c) => c.pending.length > 0); // 定义常量 待收款 Cards（箭头函数）
  /* 已收顾客 = 这段时间的单全部收完（没有待收）的顾客 */
  const paidDoneCards = cards.filter((c) => c.count > 0 && c.pending.length === 0); // 定义常量 已收款 Done Cards（箭头函数）
  const paidDoneOrders = paidDoneCards.reduce((s, c) => s + c.count, 0); // 定义常量 已收款 Done 订单列表（箭头函数）
  const customActive = !!ui.customRange; // 定义常量 custom Active，值为 !!ui.custom区间

  /* 以下多行模板生成「视图 结算」的页面 HTML 结构 */
  return `
  <div class="page-head">
    <h1>结算</h1>
  </div>
  <div class="week-bar">
    ${customActive
      ? `<div class="custom-range">
           <input type="date" id="customStart" value="${range.start}" onchange="applyCustomRange()">
           <span style="color:#8b948d">至</span>
           <input type="date" id="customEnd" value="${range.end}" onchange="applyCustomRange()">
         </div>`
      : `<button type="button" class="icon-btn" onclick="weekStep(-1)" title="上一周">‹</button>
         <div>
           <div class="week-label">${rangeTag(range)}<span class="week-tag">周一至周日</span></div>
           <div class="week-range">${fmtRange(range)}</div>
         </div>
         <button type="button" class="icon-btn" onclick="weekStep(1)" title="下一周">›</button>`}
    <div class="week-right">
      ${!customActive && ui.weekOffset !== 0 ? `<button type="button" class="btn btn-ghost btn-sm" onclick="gotoThisWeek()">回到本周</button>` : ''}
      <button type="button" class="btn btn-ghost btn-sm" onclick="toggleCustomRange()">${customActive ? '按周查看' : '自定义区间'}</button>
      ${pendingCards.length > 0 ? `<button type="button" class="btn btn-ghost btn-sm" onclick="batchPending('png')">待收款单 图片（${pendingCards.length} 人）</button>
      <button type="button" class="btn btn-ghost btn-sm" onclick="batchPending('pdf')">待收款单 PDF（${pendingCards.length} 人）</button>` : ''}
      ${receiptCards.length > 0 ? `<button type="button" class="btn btn-amber btn-sm" onclick="batchPaid('png')">收款单 图片（${receiptCards.length} 人）</button>
      <button type="button" class="btn btn-amber btn-sm" onclick="batchPaid('pdf')">收款单 PDF（${receiptCards.length} 人）</button>
      <button type="button" class="btn btn-primary btn-sm" onclick="exportSettleReceiptAck()">导出收款回执</button>` : ''}
    </div>
  </div>

  <div class="stat-row">
    <div class="stat"><div class="k">结算顾客</div><div class="v">${totals.customers} 位</div></div>
    <div class="stat"><div class="k">已收顾客</div><div class="v">${paidDoneCards.length} 位</div><span class="stat-note">（${paidDoneOrders} 单）</span></div>
    <div class="stat accent"><div class="k">实收合计</div><div class="v">${fmt(totals.received)}</div></div>
    <div class="stat"><div class="k">应收合计${totals.tip > 0 ? ` · <span style="color:#b46f14">小费 ${fmt(totals.tip)}</span>` : ''}${totals.disc > 0 ? ` · <span style="color:#b94336">少收 ${fmt(totals.disc)}</span>` : ''}</div><div class="v">${fmt(totals.due)}</div></div>
  </div>

  ${cards.length
    ? `<div class="settle-grid">${cards.map((c) => settleCardHTML(c)).join('')}</div>`
    : `<div class="empty"><strong>这个区间还没有收款记录</strong>到「点单」页完成收款后，这里会自动按顾客汇总；也可以切换其他周查看。</div>`}
  `;
} // 结束当前代码块

function settleCustomerOrders(customerId, range) { // 定义函数 结算 顾客 订单列表
  const paid = db.orders.filter((o) => o.customerId === customerId && o.status === 'paid' && o.paidAt && inRange(dateKey(new Date(o.paidAt)), range)); // 定义常量 已收款（箭头函数）
  const pending = db.orders.filter((o) => o.customerId === customerId && o.status === 'pending' && inRange(dateKey(new Date(o.createdAt)), range)); // 定义常量 待收款（箭头函数）
  return pending.concat(paid).sort((a, b) => { // 返回 concat
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1; // 如果 a.status 不等于 b.status 则执行
    return new Date(b.createdAt) - new Date(a.createdAt); // 返回 新建 日期(b.createdAt) - 新建 日期(a.…
  }); // 结束回调或链式调用
} // 结束当前代码块

/* 周结算「详情」：查看此顾客在当前区间的全部订单，并支持撤回/修改每一项操作 */
let settleDetailCustomerId = ''; // 定义变量 结算 详情 顾客 ID，值为 
function openSettleDetail(customerId) { // 定义函数 打开 结算 详情
  const range = currentRange(); // 定义常量 区间，值为 当前 区间
  const list = settleCustomerOrders(customerId, range); // 定义常量 列表，值为 结算 顾客 订单列表
  if (!list.length) { toast('当前区间没有这位顾客的订单'); closeModal(); return; } // 如果 !列表.length 轻提示 '当前区间没有这位顾客的订单' ; … 则执行
  settleDetailCustomerId = customerId; // 更新 结算 详情 顾客 ID：顾客ID
  const name = list[0].customerName || '顾客'; // 定义常量 名称，值为 列表[0].顾客名称 || '顾客'
  const paid = list.filter((o) => o.status === 'paid'); // 定义常量 已收款（箭头函数）
  const pending = list.filter((o) => o.status === 'pending'); // 定义常量 待收款（箭头函数）
  const accepted = pending.filter((o) => o.acceptedAt); // 定义常量 accepted（箭头函数）
  const blocks = list.map((o) => { // 定义常量 blocks（箭头函数）
    const items = (o.items || []).map((it) => { // 定义常量 菜品条目（箭头函数）
      const f = itemFlavorOf(it, o); // 定义常量 f，值为 菜品条目 口味 Of
      return `<div>${esc(it.name)} ×${it.qty}${f ? `（${esc(f)}）` : ''}</div>`; // 返回 `<div>{esc(it.名称)} ×{it.份数}{f…
    }).join('') || '<div class="summary-hint">这一笔没有菜品明细</div>'; // 处理 }).join('') || '<div class="汇总-…
    const actionBtns = []; // 定义常量 action Btns 列表
    if (o.status === 'paid') actionBtns.push(`<button type="button" class="btn btn-amber btn-sm" onclick="undoPaidOrder('${o.id}')">撤回收款</button>`); // 如果 o.status 等于 'paid') action Btns.push(`<button type=… 则执行
    if (o.acceptedAt) actionBtns.push(`<button type="button" class="btn btn-ghost btn-sm" onclick="undoAcceptOrder('${o.id}')">撤回接单</button>`); // 如果 o.acceptedAt actionBtns.推送 `<butt… 则执行
    actionBtns.push(`<button type="button" class="btn btn-ghost btn-sm" onclick="startEditOrder('${o.id}')">✎ 修改此单</button>`); // 向数组追加元素
    actionBtns.push(`<button type="button" class="btn btn-danger-ghost btn-sm" onclick="deleteOrder('${o.id}')">删除</button>`); // 向数组追加元素
    /* 以下多行模板生成「打开 结算 详情」的页面 HTML 结构 */
    return `<div class="settle-detail-order">
      <div class="settle-detail-top">
        <span class="order-no">订单号 #${esc(o.orderNo || '')}</span>
        <span class="badge ${o.status === 'paid' ? 'paid' : 'pending'}">${o.status === 'paid' ? '已收款' : '待收款'}</span>
        ${o.acceptedAt ? '<span class="badge accepted">已接单</span>' : '<span class="badge pending">待接单</span>'}
        ${o.selfOrder ? '<span class="badge self-order">自助点单</span>' : ''}
        <span class="order-time">下单 ${fmtDateTime(o.createdAt)}</span>
      </div>
      <div class="settle-detail-items">${items}</div>
      <div class="settle-detail-foot">
        <span class="settle-detail-amt">${o.status === 'paid'
          ? `${fmt(o.total)}（实收 ${fmt(o.received || 0)}${(o.received || 0) - o.total > 0.004 ? ` · 小费 ${fmt((o.received || 0) - o.total)}` : ''}）`
          : `应收 ${fmt(o.total)}`}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${actionBtns.join('')}</div>
      </div>
    </div>`;
  }).join(''); // 处理 }).join('');
  /* 以下多行模板生成「打开 结算 详情」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="结算详情" style="max-width:640px">
      <div class="modal-head"><h3>结算详情 · ${esc(name)}</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div class="pay-cust">${esc(fmtRange(range))} · 共 ${list.length} 笔（已收 ${paid.length} 笔 / 待收 ${pending.length} 笔）· 所有操作都可在这里撤回或修改</div>
      <div style="max-height:52vh;overflow:auto;margin-top:8px">${blocks}</div>
      <div class="modal-actions" style="margin-top:12px;flex-wrap:wrap">
        ${paid.length ? `<button type="button" class="btn btn-amber" onclick="undoPaidSettle('${esc(customerId)}')">撤回本周期全部收款（${paid.length} 笔）</button>` : ''}
        ${accepted.length ? `<button type="button" class="btn btn-ghost" onclick="undoAcceptSettle('${esc(customerId)}')">撤回本周期全部接单（${accepted.length} 笔）</button>` : ''}
        <button type="button" class="btn btn-ghost" onclick="closeModal()">关闭</button>
      </div>
    </div>
  </div>`;
} // 结束当前代码块

function reopenSettleDetailIfOpen() { // 定义函数 reopen 结算 详情 If 打开
  if (settleDetailCustomerId) { // 如果 结算 详情 顾客 ID 存在 则执行
    const range = currentRange(); // 定义常量 区间，值为 当前 区间
    if (settleCustomerOrders(settleDetailCustomerId, range).length) openSettleDetail(settleDetailCustomerId); // 如果 结算顾客订单列表 结算详情顾客ID, 区间 .length 打开结… 则执行
    else { settleDetailCustomerId = ''; closeModal(); } // 否则执行以下分支
  } // 结束当前代码块
} // 结束当前代码块

function undoPaidOrder(orderId) { // 定义函数 撤销 已收款 订单
  const o = db.orders.find((x) => x.id === orderId); // 定义常量 o（箭头函数）
  if (!o || o.status !== 'paid') { toast('这笔订单当前不是已收款'); return; } // 如果 o 不存在，或 o.status 不等于 'paid') { toast('这笔订单当前不是已收款' 则执行
  if (!confirm(`确定撤回订单 #${o.orderNo || ''} 的收款吗？\n撤回后订单会回到待收款，实收金额清空。`)) return; // 如果 !确认 `确定撤回订单 # o.订单编号，或 '' 的收款吗？\n撤回后订单会回到待收款，实收金额清空… 则执行
  o.status = 'pending'; // 更新 o.status：pending
  delete o.received; // 删除旧字段 o.received
  delete o.paidAt; // 删除旧字段 o.paid At
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
  reopenSettleDetailIfOpen(); // 调用 reopen 结算 详情 If 打开
  toast('已撤回收款，订单回到待收款，可以修改后重新收款'); // 提示用户：已撤回收款，订单回到待收款，可以修改后重新收款
  if (cloudConfigured()) { try { cloudPush(false); } catch (e) {} } // 如果 云端Configured try 云端推送 false ; cat… 则执行
} // 结束当前代码块

function undoPaidSettle(customerId) { // 定义函数 撤销 已收款 结算
  const range = currentRange(); // 定义常量 区间，值为 当前 区间
  const list = db.orders.filter((o) => o.customerId === customerId && o.status === 'paid' && o.paidAt && inRange(dateKey(new Date(o.paidAt)), range)); // 定义常量 列表（箭头函数）
  if (!list.length) { toast('当前区间没有已收款订单'); return; } // 如果 !列表.length 轻提示 '当前区间没有已收款订单' 则执行
  if (!confirm(`确定撤回 ${list[0].customerName} 本周期全部 ${list.length} 笔收款吗？\n撤回后这些订单都会回到待收款，实收金额清空。`)) return; // 如果 !确认 `确定撤回 列表[0].顾客名称 本周期全部 列表.len… 则执行
  list.forEach((o) => { // 遍历数组逐项处理
    o.status = 'pending'; // 更新 o.status：pending
    delete o.received; // 删除旧字段 o.received
    delete o.paidAt; // 删除旧字段 o.paid At
  }); // 结束回调或链式调用
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
  reopenSettleDetailIfOpen(); // 调用 reopen 结算 详情 If 打开
  toast(`已撤回 ${list.length} 笔收款，订单回到待收款`); // 提示用户：已撤回 ${list.length} 笔收款，订单…
  if (cloudConfigured()) { try { cloudPush(false); } catch (e) {} } // 如果 云端Configured try 云端推送 false ; cat… 则执行
} // 结束当前代码块

function undoAcceptOrder(orderId) { // 定义函数 撤销 接单 订单
  const o = db.orders.find((x) => x.id === orderId); // 定义常量 o（箭头函数）
  if (!o || !o.acceptedAt) { toast('这笔订单没有已接单状态'); return; } // 如果 o 不存在，或 !o.acceptedAt 轻提示 '这笔订单没有已接单状态' 则执行
  if (!confirm(`确定撤回订单 #${o.orderNo || ''} 的接单吗？\n撤回后订单会变成待接单，顾客可以重新修改。`)) return; // 如果 !确认 `确定撤回订单 # o.订单编号，或 '' 的接单吗？\n撤回后订单会变成待接单，顾客可以重新… 则执行
  delete o.acceptedAt; // 删除旧字段 o.accepted At
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
  reopenSettleDetailIfOpen(); // 调用 reopen 结算 详情 If 打开
  toast('已撤回接单，顾客现在可以重新修改订单'); // 提示用户：已撤回接单，顾客现在可以重新修改订单
  if (cloudConfigured()) { try { cloudPush(false); } catch (e) {} } // 如果 云端Configured try 云端推送 false ; cat… 则执行
} // 结束当前代码块

function undoAcceptSettle(customerId) { // 定义函数 撤销 接单 结算
  const range = currentRange(); // 定义常量 区间，值为 当前 区间
  const list = db.orders.filter((o) => o.customerId === customerId && o.status === 'pending' && o.acceptedAt && inRange(dateKey(new Date(o.createdAt)), range)); // 定义常量 列表（箭头函数）
  if (!list.length) { toast('当前区间没有已接单订单'); return; } // 如果 !列表.length 轻提示 '当前区间没有已接单订单' 则执行
  if (!confirm(`确定撤回 ${list[0].customerName} 本周期全部 ${list.length} 笔接单吗？\n撤回后顾客可以重新修改这些订单。`)) return; // 如果 !确认 `确定撤回 列表[0].顾客名称 本周期全部 列表.len… 则执行
  list.forEach((o) => { delete o.acceptedAt; }); // 遍历数组逐项处理
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
  reopenSettleDetailIfOpen(); // 调用 reopen 结算 详情 If 打开
  toast(`已撤回 ${list.length} 笔接单`); // 提示用户：已撤回 ${list.length} 笔接单
  if (cloudConfigured()) { try { cloudPush(false); } catch (e) {} } // 如果 云端Configured try 云端推送 false ; cat… 则执行
} // 结束当前代码块

function settleCardHTML(c) { // 定义函数 结算 Card HTML
  /* 以下多行模板生成「结算 Card HTML」的页面 HTML 结构 */
  return `<article class="settle-card">
    <div class="settle-head">
      <span class="avatar" style="width:36px;height:36px;font-size:14px;background:#1f6f54;color:#fff">${esc(initial(c.name))}</span>
      <div>
        <div class="settle-name">${esc(c.name)}</div>
        <div class="settle-count">${c.count} 笔已收${c.pending.length ? ` · ${c.pending.length} 笔待收` : ''}</div>
      </div>
      <button type="button" class="btn btn-ghost btn-sm settle-detail-btn" onclick="openSettleDetail('${c.customerId}')">详情 ›</button>
    </div>
    <div class="settle-nums">
      <div class="settle-num"><span>应收</span><strong>${fmt(c.due)}</strong></div>
      <div class="settle-num hl"><span>实收</span><strong>${fmt(c.received)}</strong></div>
      <div class="settle-num tip"><span>小费</span><strong>${fmt(c.tip)}</strong></div>
    </div>
    ${c.disc > 0 ? `<div class="settle-pending" style="background:#fbeae6;color:#b94336">少收 / 折扣：${fmt(c.disc)}</div>` : ''}
    ${c.pending.length ? `<div class="settle-pending">含待收款 ${c.pending.length} 笔，合计 ${fmt(c.pendingTotal)}</div>` : ''}
    <div class="settle-actions">
      ${c.count > 0 ? `<div class="settle-action-row">
        <span class="settle-action-label">已收</span>
        <button type="button" class="btn btn-primary btn-sm" onclick="openReceiptModal('${c.customerId}')">收款单</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="exportCustomer('${c.customerId}','png')">图片</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="exportCustomer('${c.customerId}','pdf')">PDF</button>
      </div>` : ''}
      ${c.pending.length > 0 ? `<div class="settle-action-row">
        <span class="settle-action-label">待收</span>
        <button type="button" class="btn btn-primary btn-sm" onclick="payPendingSettle('${c.customerId}')">确认收款</button>
        <button type="button" class="btn btn-amber btn-sm" onclick="openPendingReceiptModal('${c.customerId}')">待收款单</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="exportPendingCustomer('${c.customerId}','png')">图片</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="exportPendingCustomer('${c.customerId}','pdf')">PDF</button>
      </div>` : ''}
    </div>
  </article>`;
} // 结束当前代码块

