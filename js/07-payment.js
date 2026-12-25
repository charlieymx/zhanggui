/* 收款流程 */
/* =========================================================
   收款流程
   ========================================================= */
let payCtx = null; // 定义变量 收款 上下文，值为 null

function startPaymentNew() { // 定义函数 开始 收款 新建
  const drafts = currentDrafts(); // 定义常量 drafts，值为 当前 Drafts
  if (!drafts.length) { toast('请先选择顾客和菜品'); return; } // 如果 !drafts.length 轻提示 '请先选择顾客和菜品' 则执行
  // 多人同时点单：不批量填实收，先生成待收款单，之后一单一单收
  if (drafts.length > 1) { savePendingOrder(); return; } // 如果 drafts.length 大于 1) { save 待收款 Order( 则执行
  openPayModal({ mode: 'new', drafts, unitTotal: drafts[0].total, count: 1 }); // 调用 打开 收款 弹窗
} // 结束当前代码块
function payPending(orderId) { // 定义函数 收款 待收款
  const o = db.orders.find((x) => x.id === orderId); // 定义常量 o（箭头函数）
  if (!o) return; // 如果 o 不存在 则执行
  if (o.status !== 'pending') { toast('这笔订单已收款'); return; } // 如果 o.status 不等于 'pending') { toast('这笔订单已收款' 则执行
  openPayModal({ mode: 'pending', order: o, unitTotal: o.total, count: 1 }); // 调用 打开 收款 弹窗
} // 结束当前代码块
/* 同一顾客同一天的多笔待收款，按一个人的账单一次收清 */
function payPendingGroup(groupKey) { // 定义函数 收款 待收款 订单分组
  const list = db.orders.filter((o) => orderGroupKey(o) === groupKey && o.status === 'pending') // 定义常量 列表（箭头函数）
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); // 对数组排序
  if (!list.length) { toast('这张账单没有待收款了'); return; } // 如果 !列表.length 轻提示 '这张账单没有待收款了' 则执行
  const total = r2(list.reduce((s, o) => s + o.total, 0)); // 定义常量 合计（箭头函数）
  openPayModal({ mode: 'group', groupKey, orders: list, unitTotal: total, count: 1 }); // 调用 打开 收款 弹窗
} // 结束当前代码块

/* 周结算卡片：把这位顾客在当前区间内的待收款一次收清 */
function payPendingSettle(customerId) { // 定义函数 收款 待收款 结算
  const range = currentRange(); // 定义常量 区间，值为 当前 区间
  const list = db.orders.filter((o) => o.status === 'pending' && o.customerId === customerId && inRange(dateKey(new Date(o.createdAt)), range)) // 定义常量 列表（箭头函数）
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); // 对数组排序
  if (!list.length) { toast('这位顾客没有待收款了'); return; } // 如果 !列表.length 轻提示 '这位顾客没有待收款了' 则执行
  const total = r2(list.reduce((s, o) => s + o.total, 0)); // 定义常量 合计（箭头函数）
  openPayModal({ mode: 'group', groupKey: 'settle_' + customerId, orders: list, unitTotal: total, count: 1 }); // 调用 打开 收款 弹窗
} // 结束当前代码块

function openPayModal(ctx) { // 定义函数 打开 收款 弹窗
  payCtx = ctx; // 更新 收款 上下文：上下文
  const count = ctx.count || 1; // 定义常量 统计，值为 上下文.统计 || 1
  const unit = ctx.unitTotal; // 定义常量 unit，值为 上下文.unit合计
  const total = r2(unit * count); // 定义常量 合计，值为 r2
  const isGroup = ctx.mode === 'group'; // 定义常量 是否为 订单分组，值为 上下文.mode === '订单分组'
  const items = ctx.mode === 'new' ? ctx.drafts[0].items : isGroup ? ctx.orders.flatMap((o) => o.items || []) : ctx.order.items; // 定义常量 菜品条目，值为 上下文.mode === '新建' ? 上下文.draft…
  const remark = ctx.mode === 'new' ? itemsFlavorText(ctx.drafts[0].items, ctx.drafts[0].remark) : isGroup ? ctx.orders.map((o) => itemsFlavorText(o.items, o.remark)).filter(Boolean).join('｜') : itemsFlavorText(ctx.order.items, ctx.order.remark); // 定义常量 备注，值为 上下文.mode === '新建' ? 菜品条目口味文本(…
  const custName = ctx.mode === 'new' // 定义常量 顾客 名称，值为 上下文.mode === '新建'
    ? (count > 1 ? `${ctx.drafts[0].customerName} 等 ${count} 位顾客` : ctx.drafts[0].customerName) // 处理 ? (统计 > 1 ? `{上下文.drafts[0].顾客名…
    : isGroup ? `${ctx.orders[0].customerName}（共 ${ctx.orders.length} 笔合在一起）` : ctx.order.customerName; // 处理 : 是否为订单分组 ? `{上下文.订单列表[0].顾客名称}…
  const deliverAt = ctx.mode === 'new' ? ctx.drafts[0].deliverAt : isGroup ? ctx.orders[0].deliverAt : ctx.order.deliverAt; // 定义常量 配送 At，值为 上下文.mode === '新建' ? 上下文.draft…
  const itemCount = items.reduce((s, i) => s + i.qty, 0); // 定义常量 菜品条目 统计（箭头函数）

  /* 以下多行模板生成「打开 收款 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="确认收款">
      <div class="modal-head"><h3>确认收款</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div class="pay-cust">${esc(custName)} · 共 ${itemCount} 件菜品${remark ? ' · 口味：' + esc(remark) : ''}</div>
      ${deliverAt ? `<div class="pay-deliver">配送时间：<strong>${esc(deliverText(deliverAt))}</strong></div>` : ''}
      <div class="pay-due"><span>应收金额${count > 1 ? `（每人 ${fmt(unit)} × ${count} 人）` : ''}</span><strong>${fmt(total)}</strong></div>
      <div class="field">
        <label>实收金额（${count > 1 ? '每位顾客' : '实际到账'}）</label>
        <input id="payInput" class="big" type="number" inputmode="decimal" min="0" step="0.01" value="${unit.toFixed(2)}" oninput="updatePayDiff()" onkeydown="if(event.key==='Enter'){event.preventDefault();confirmPay();}">
      </div>
      <div class="pay-quick">
        <button type="button" class="pay-chip" onclick="addPay(0.5)">＋ 0.5 元</button>
        <button type="button" class="pay-chip" onclick="addPay(1)">＋ 1 元</button>
      </div>
      <div class="pay-diff even" id="payDiff"></div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button>
        <button type="button" class="btn btn-primary btn-lg" onclick="confirmPay()">确认收款${count > 1 ? `（${count} 单）` : ''}</button>
      </div>
    </div>
  </div>`;
  updatePayDiff(); // 调用 更新 收款 Diff
  /* 不自动聚焦，避免 iPad 上直接弹出键盘 */
} // 结束当前代码块

function addPay(delta) { // 定义函数 添加 收款
  const input = document.getElementById('payInput'); // 定义常量 input，值为 获取 id 为 payInput 的元素
  if (!input) return; // 如果 input 不存在 则执行
  const raw = String(input.value).trim(); // 定义常量 raw，值为 String
  const cur = Number(raw); // 定义常量 cur，值为 Number
  const base = (raw === '' || !isFinite(cur) || cur < 0) ? 0 : cur; // 定义常量 base，值为 (raw === '' || !是否为Finite(cur…
  input.value = r2(base + delta).toFixed(2); // 更新输入框的值
  updatePayDiff(); // 调用 更新 收款 Diff
} // 结束当前代码块

function updatePayDiff() { // 定义函数 更新 收款 Diff
  if (!payCtx) return; // 如果 收款 上下文 不存在 则执行
  const total = payCtx.unitTotal; // 定义常量 合计，值为 收款上下文.unit合计
  const count = payCtx.count || 1; // 定义常量 统计，值为 收款上下文.统计 || 1
  const el = document.getElementById('payDiff'); // 定义常量 el，值为 获取 id 为 payDiff 的元素
  const input = document.getElementById('payInput'); // 定义常量 input，值为 获取 id 为 payInput 的元素
  if (!el || !input) return; // 如果 el 不存在，或 input 不存在 则执行
  const raw = String(input.value).trim(); // 定义常量 raw，值为 String
  const val = Number(raw); // 定义常量 值，值为 Number
  el.className = 'pay-diff'; // 更新 el.class 名称：pay-diff
  if (raw === '' || !isFinite(val) || val < 0) { // 如果 raw 等于 ，或 !是否为Finite 值，或 值 小于 0 则执行
    el.innerHTML = '<span>请输入实收金额</span><strong>—</strong>'; // 更新元素内部 HTML
    return; // 直接返回，结束当前函数
  } // 结束当前代码块
  const diff = r2(val - total); // 定义常量 diff，值为 r2
  const sumLine = count > 1 ? `　合计实收 ${fmt(r2(val * count))}` : ''; // 定义常量 sum Line，值为 统计 > 1 ? ` 合计实收 {格式化(r2(值 * 统…
  if (diff > 0.004) { // 如果 diff 大于 0.004 则执行
    el.classList.add('tip'); // 添加元素样式类
    el.innerHTML = `<span>差额计入小费${count > 1 ? '（每人）' : ''}${sumLine}</span><strong>+${fmt(diff)}</strong>`; // 更新元素内部 HTML
  } else if (diff < -0.004) { // 否则当 diff 小于 0.004 时执行
    el.classList.add('disc'); // 添加元素样式类
    el.innerHTML = `<span>少收（计入折扣）${count > 1 ? '（每人）' : ''}${sumLine}</span><strong>−${fmt(-diff)}</strong>`; // 更新元素内部 HTML
  } else { // 否则执行以下分支
    el.classList.add('even'); // 添加元素样式类
    el.innerHTML = `<span>实收与应收一致${sumLine}</span><strong>无小费</strong>`; // 更新元素内部 HTML
  } // 结束当前代码块
} // 结束当前代码块

function confirmPay() { // 定义函数 确认 收款
  if (!payCtx) return; // 如果 收款 上下文 不存在 则执行
  const input = document.getElementById('payInput'); // 定义常量 input，值为 获取 id 为 payInput 的元素
  if (!input) return; // 如果 input 不存在 则执行
  const raw = String(input.value).trim(); // 定义常量 raw，值为 String
  const val = Number(raw); // 定义常量 值，值为 Number
  if (raw === '' || !isFinite(val) || val < 0) { toast('请填写正确的实收金额'); return; } // 如果 raw 等于 ，或 !是否为Finite 值，或 值 小于 0) { toast('请填写正确的实收金… 则执行
  const received = r2(val); // 定义常量 实收，值为 r2
  const now = bjISO(); // 定义常量 now，值为 bj ISO
  const ctx = payCtx; // 定义常量 上下文，值为 收款上下文

  if (ctx.mode === 'new') { // 如果 ctx.mode 等于 new 则执行
    ctx.drafts.forEach((d) => { // 遍历数组逐项处理
      db.orders.push({ // 向数组追加元素
        id: uid('o_'), orderNo: nextOrderNo(), // 处理 ID: uid('o'), 订单编号: next订单编号(),
        customerId: d.customerId, customerName: d.customerName, // 属性 顾客 ID：d.顾客ID, 顾客名称: d.顾客名称
        items: d.items, total: d.total, remark: d.remark, // 属性 菜品条目：d.菜品条目, 合计: d.合计, 备注: d.备注
        deliverAt: d.deliverAt || defaultDeliverAt(), // 处理 配送At: d.配送At || default配送At(),
        status: 'paid', received: received, createdAt: now, paidAt: now, acceptedAt: now // 属性 状态：'已收款', 实收: 实收, createdAt: now…
      }); // 结束回调或链式调用
    }); // 结束回调或链式调用
    save(); // 保存数据到本地并安排同步
    clearOrderForm(); // 清空点单表单
    payCtx = null; // 更新 收款 上下文：null
    closeModal(); // 关闭当前弹窗
    render(); // 重新渲染当前视图
    /* 收完款留在点单页，清空表单接着点下一单 */
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} // 异常保护：尝试执行
    if (ctx.drafts.length > 1) { // 如果 ctx.drafts.length 大于 1 则执行
      const sum = r2(received * ctx.drafts.length); // 定义常量 sum，值为 r2
      toast(`已收款 ${ctx.drafts.length} 单，合计 ${fmt(sum)}`); // 提示用户：已收款 ${ctx.drafts.length} …
    } else { // 否则执行以下分支
      toastTip(ctx.unitTotal, received, '已收款'); // 调用 轻提示 小费
    } // 结束当前代码块
  } else if (ctx.mode === 'group') { // 否则当 ctx.mode 等于 group 时执行
    /* 同一顾客同一天的多笔待收款：一次收清，多收的记小费，少收的从最后一笔往前扣 */
    const list = (ctx.orders || []).map((x) => db.orders.find((o) => o.id === x.id)) // 定义常量 列表（箭头函数）
      .filter((o) => o && o.status === 'pending') // 按条件过滤数组
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); // 对数组排序
    if (!list.length) { payCtx = null; closeModal(); toast('这些订单已经收过款了'); return; } // 如果 !列表.length 收款上下文 = null; 关闭弹窗 ; 轻… 则执行
    const total = r2(list.reduce((s, o) => s + o.total, 0)); // 定义常量 合计（箭头函数）
    list.forEach((o) => { o.status = 'paid'; o.received = r2(o.total); o.paidAt = now; o.acceptedAt = o.acceptedAt || now; }); // 遍历数组逐项处理
    let rest = r2(received - total); // 定义变量 rest，值为 r2
    for (let i = list.length - 1; i >= 0 && Math.abs(rest) > 0.004; i--) { // 遍历 let i = 列表.length - 1; i >= 0 && …
      if (rest > 0) { list[i].received = r2(list[i].received + rest); rest = 0; } // 如果 rest 大于 0) { list[i].received = r2(list[i].received… 则执行
      else { const cut = Math.min(list[i].received, -rest); list[i].received = r2(list[i].received - cut); rest = r2(rest + cut); } // 否则执行以下分支
    } // 结束当前代码块
    save(); // 保存数据到本地并安排同步
    payCtx = null; // 更新 收款 上下文：null
    closeModal(); // 关闭当前弹窗
    render(); // 重新渲染当前视图
    toastTip(total, received, `已确认 ${list.length} 笔`); // 调用 轻提示 小费
  } else { // 否则执行以下分支
    const o = db.orders.find((x) => x.id === ctx.order.id); // 定义常量 o（箭头函数）
    if (!o) { payCtx = null; closeModal(); return; } // 如果 !o 收款上下文 = null; 关闭弹窗 则执行
    o.status = 'paid'; // 更新 o.status：paid
    o.received = received; // 更新 o.received：实收
    o.paidAt = now; // 更新 o.paid At：now
    o.acceptedAt = o.acceptedAt || now; // 更新 o.accepted At：o.acceptedAt || now
    save(); // 保存数据到本地并安排同步
    payCtx = null; // 更新 收款 上下文：null
    closeModal(); // 关闭当前弹窗
    render(); // 重新渲染当前视图
    toastTip(o.total, received, '已确认收款'); // 调用 轻提示 小费
  } // 结束当前代码块
} // 结束当前代码块

function toastTip(total, received, prefix) { // 定义函数 轻提示 小费
  const diff = r2(received - total); // 定义常量 diff，值为 r2
  if (diff > 0.004) toast(`${prefix} ${fmt(received)} · 小费 ${fmt(diff)}`); // 如果 diff 大于 0.004) toast(` {prefix} {fmt(received)} · 小… 则执行
  else if (diff < -0.004) toast(`${prefix} ${fmt(received)} · 少收 ${fmt(-diff)}`); // 处理 else if (diff < -0.004) 轻提示(`{p…
  else toast(`${prefix} ${fmt(received)}`); // 处理 else 轻提示(`{prefix} {格式化(实收)}`);
} // 结束当前代码块

