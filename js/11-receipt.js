/* 收款单与预览 */
/* =========================================================
   收款单
   ========================================================= */
function receiptData(customerId) { // 定义函数 收款单 数据
  const range = currentRange(); // 定义常量 区间，值为 当前 区间
  const paid = db.orders.filter((o) => o.status === 'paid' && o.customerId === customerId && o.paidAt && inRange(dateKey(new Date(o.paidAt)), range)) // 定义常量 已收款（箭头函数）
    .sort((a, b) => new Date(a.paidAt) - new Date(b.paidAt)); // 对数组排序
  if (!paid.length) return null; // 如果 已收款 为空 则执行
  const cust = db.customers.find((c) => c.id === customerId); // 定义常量 顾客（箭头函数）
  const name = (cust && cust.name) || paid[0].customerName || '顾客'; // 定义常量 名称，值为 (顾客 && 顾客.名称) || 已收款[0].顾客名称 …
  const due = r2(paid.reduce((s, o) => s + o.total, 0)); // 定义常量 应收（箭头函数）
  const received = r2(paid.reduce((s, o) => s + (o.received || 0), 0)); // 定义常量 实收（箭头函数）
  const tip = r2(paid.reduce((s, o) => s + Math.max(0, r2((o.received || 0) - o.total)), 0)); // 定义常量 小费（箭头函数）
  const disc = r2(paid.reduce((s, o) => s + Math.max(0, r2(o.total - (o.received || 0))), 0)); // 定义常量 优惠（箭头函数）
  const receiptNo = 'SK-' + range.start.replace(/-/g, '') + '-' + String(customerId).replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase(); // 定义常量 收款单 编号，值为 'SK-' + 区间.开始.replace(/-/g, '…
  return { customerId, name, range, orders: paid, due, received, tip, disc, receiptNo, issued: dateKey(new Date()) }; // 返回 对象数据
} // 结束当前代码块

function pendingReceiptData(customerId) { // 定义函数 待收款 收款单 数据
  const range = currentRange(); // 定义常量 区间，值为 当前 区间
  const pending = db.orders.filter((o) => o.status === 'pending' && o.customerId === customerId && inRange(dateKey(new Date(o.createdAt)), range)) // 定义常量 待收款（箭头函数）
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); // 对数组排序
  if (!pending.length) return null; // 如果 待收款 为空 则执行
  const cust = db.customers.find((c) => c.id === customerId); // 定义常量 顾客（箭头函数）
  const name = (cust && cust.name) || pending[0].customerName || '顾客'; // 定义常量 名称，值为 (顾客 && 顾客.名称) || 待收款[0].顾客名称 …
  const due = r2(pending.reduce((s, o) => s + o.total, 0)); // 定义常量 应收（箭头函数）
  const receiptNo = 'DS-' + range.start.replace(/-/g, '') + '-' + String(customerId).replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase(); // 定义常量 收款单 编号，值为 'DS-' + 区间.开始.replace(/-/g, '…
  return { customerId, name, range, orders: pending, due, received: 0, tip: 0, disc: 0, pending: true, receiptNo, issued: dateKey(new Date()) }; // 返回 对象数据
} // 结束当前代码块

function pendingOrderReceiptData(orderId) { // 定义函数 待收款 订单 收款单 数据
  const o = db.orders.find((x) => x.id === orderId && x.status === 'pending'); // 定义常量 o（箭头函数）
  if (!o) return null; // 如果 o 不存在 则执行
  const dlDay = o.deliverAt ? String(o.deliverAt).split('T')[0] : ''; // 定义常量 dl 日，值为 o.配送At ? String(o.配送At).split…
  const day = /^\d{4}-\d{2}-\d{2}$/.test(dlDay) ? dlDay : dateKey(new Date(o.createdAt)); // 定义常量 日，值为 /^\d{4}-\d{2}-\d{2}/.test(dl日…
  const range = { start: day, end: day, isCustom: true }; // 定义常量 区间 对象
  const receiptNo = 'DS-' + day.replace(/-/g, '') + '-' + String(o.id).replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase(); // 定义常量 收款单 编号，值为 'DS-' + 日.replace(/-/g, '') +…
  return { customerId: o.customerId, name: o.customerName || '顾客', range, orders: [o], due: r2(o.total), received: 0, tip: 0, disc: 0, pending: true, receiptNo, issued: dateKey(new Date()) }; // 返回 对象数据
} // 结束当前代码块

/* 合并收款单：同一位顾客 + 同一配送日 的全部订单合成一张（pending=true 出待收款单，否则出已收的收款单） */
function groupReceiptData(groupKey, pending) { // 定义函数 订单分组 收款单 数据
  const list = db.orders.filter((o) => orderGroupKey(o) === groupKey && (pending ? o.status === 'pending' : o.status === 'paid')) // 定义常量 列表（箭头函数）
    .sort((a, b) => new Date(pending ? a.createdAt : (a.paidAt || a.createdAt)) - new Date(pending ? b.createdAt : (b.paidAt || b.createdAt))); // 对数组排序
  if (!list.length) return null; // 如果 列表 为空 则执行
  const dayKey = String(groupKey).split('|').pop(); // 定义常量 日 键，值为 String
  const cust = db.customers.find((c) => c.id === list[0].customerId); // 定义常量 顾客（箭头函数）
  const name = (cust && cust.name) || list[0].customerName || '顾客'; // 定义常量 名称，值为 (顾客 && 顾客.名称) || 列表[0].顾客名称 |…
  const due = r2(list.reduce((s, o) => s + o.total, 0)); // 定义常量 应收（箭头函数）
  const received = pending ? 0 : r2(list.reduce((s, o) => s + (o.received || 0), 0)); // 定义常量 实收，值为 待收款 ? 0 : r2(列表.reduce((s, o)…
  const tip = pending ? 0 : r2(list.reduce((s, o) => s + Math.max(0, r2((o.received || 0) - o.total)), 0)); // 定义常量 小费，值为 待收款 ? 0 : r2(列表.reduce((s, o)…
  const disc = pending ? 0 : r2(list.reduce((s, o) => s + Math.max(0, r2(o.total - (o.received || 0))), 0)); // 定义常量 优惠，值为 待收款 ? 0 : r2(列表.reduce((s, o)…
  const range = { start: dayKey, end: dayKey, isCustom: true }; // 定义常量 区间 对象
  const cid = String(list[0].customerId || list[0].customerName || 'X').replace(/[^a-zA-Z0-9]/g, ''); // 定义常量 cid，值为 String
  const receiptNo = (pending ? 'DS-' : 'SK-') + dayKey.replace(/-/g, '') + '-' + (cid.slice(-4).toUpperCase() || '0000'); // 定义常量 收款单 编号，值为 (待收款 ? 'DS-' : 'SK-') + 日键.re…
  return { customerId: list[0].customerId, name, range, orders: list, due, received, tip, disc, pending: !!pending, receiptNo, issued: dateKey(new Date()) }; // 返回 对象数据
} // 结束当前代码块

function tipThanksHTML(tip) { // 定义函数 小费 Thanks HTML
  if (r2(tip || 0) <= 0.004) return ''; // 如果 r2 小费，或 0 <= 0.004 则执行
  const st = ensureSettings(); // 定义常量 st，值为 确保 设置
  const custom = String(st.tipThanksText || '').trim(); // 定义常量 custom，值为 String
  const text = custom || '感谢您多给小费！'; // 定义常量 文本，值为 custom || '感谢您多给小费！'
  const mainText = esc(text).replace(/\{小费\}/g, esc(fmt(tip))); // 定义常量 main 文本，值为 esc
  return `<div class="rc-thanks"><b>${mainText}</b></div>`; // 返回 `<div class="rc-thanks"><b>{m…
} // 结束当前代码块

function receiptHTML(d) { // 定义函数 收款单 HTML
  const fsCls = docFontPx() !== 14 ? ` rc-fs-${docFontPx()}` : ''; // 定义常量 fs Cls，值为 文档 字号 Px
  const s = bjParts(parseKey(d.range.start)); // 定义常量 s，值为 bj Parts
  const e = bjParts(parseKey(d.range.end)); // 定义常量 e，值为 bj Parts
  const dayText = (dd) => `${dd.y}.${pad(dd.mo)}.${pad(dd.d)}`; // 定义常量 日 文本（箭头函数）
  const rangeText = d.range.start === d.range.end ? dayText(s) : `${dayText(s)} – ${dayText(e)}`; // 定义常量 区间 文本，值为 d.区间.开始 === d.区间.end ? 日文本(s)…
  const issued = d.issued.split('-'); // 定义常量 issued，值为 split
  const rows = d.orders.map((o, i) => { // 定义常量 行（箭头函数）
    const dt = bjParts(d.pending ? o.createdAt : o.paidAt); // 定义常量 dt，值为 bj Parts
    const time = d.pending // 定义常量 时间，值为 d.待收款
      ? (o.deliverAt ? fmtShortWithWeek(o.deliverAt) : `${dt.mo}-${pad(dt.d)} 周${'日一二三四五六'[dt.wd]} ${pad(dt.hh)}:${pad(dt.mi)}`) // 处理 ? (o.配送At ? 格式化ShortWith周(o.配送A…
      : `${dt.mo}-${pad(dt.d)} ${pad(dt.hh)}:${pad(dt.mi)}`; // 处理 : `{dt.mo}-{pad(dt.d)} {pad(dt.…
    const itemsText = (o.items || []).map((it) => `${esc(itemLabel(it))} ×${it.qty}`).join('、') || '—'; // 定义常量 菜品条目 文本（箭头函数）
    const detailHTML = `<tr class="rc-detail"><td></td><td colspan="5"><span class="rc-detail-label">明细</span>${itemsText}${o.remark ? `<span class="rc-detail-remark">口味：${esc(o.remark)}</span>` : ''}</td></tr>`; // 定义常量 详情 HTML，值为 `<tr class="rc-详情"><td></td><…
    if (d.pending) { // 如果 d.pending 存在 则执行
      /* 以下多行模板生成「收款单 HTML」的页面 HTML 结构 */
      return `<tr class="rc-main">
      <td>${i + 1}</td>
      <td>#${esc(o.orderNo || '')}</td>
      <td>${time}</td>
      <td class="r">${fmt(o.total)}</td>
      <td class="r">待收</td>
      <td class="r">未收款</td>
    </tr>${detailHTML}`;
    } // 结束当前代码块
    const diff = r2((o.received || 0) - o.total); // 定义常量 diff，值为 r2
    const diffText = diff > 0.004 ? `+${fmt(diff)}` : diff < -0.004 ? `-${fmt(-diff)}` : '—'; // 定义常量 diff 文本，值为 diff > 0.004 ? `+{格式化(diff)}`…
    /* 以下多行模板生成「收款单 HTML」的页面 HTML 结构 */
    return `<tr class="rc-main">
      <td>${i + 1}</td>
      <td>#${esc(o.orderNo || '')}</td>
      <td>${time}</td>
      <td class="r">${fmt(o.total)}</td>
      <td class="r">${fmt(o.received || 0)}</td>
      <td class="r">${diffText}</td>
    </tr>${detailHTML}`;
  }).join(''); // 处理 }).join('');

  const totalsHTML = d.pending // 定义常量 totals HTML，值为 d.待收款
    /* 以下多行模板生成「收款单 HTML」的页面 HTML 结构 */
    ? `<div class="rc-total-row"><span>应收合计</span><strong>${fmt(d.due)}</strong></div>
       <div class="rc-total-row grand"><span>待收合计</span><strong>${fmt(d.due)}</strong></div>`
    /* 以下多行模板生成「收款单 HTML」的页面 HTML 结构 */
    : `<div class="rc-total-row"><span>应收合计</span><strong>${fmt(d.due)}</strong></div>
       ${d.disc > 0 ? `<div class="rc-total-row"><span style="color:#b94336">少收 / 折扣</span><strong style="color:#b94336">-${fmt(d.disc)}</strong></div>` : ''}
       <div class="rc-total-row tip-strong"><span>小费合计</span><strong>${fmt(d.tip)}</strong></div>
       <div class="rc-total-row grand"><span>实收合计</span><strong>${fmt(d.received)}</strong></div>`;

  /* 以下多行模板生成「收款单 HTML」的页面 HTML 结构 */
  return `<div class="receipt${fsCls}">
    <div class="rc-top">
      <div>
        <div class="rc-sub">${d.pending ? 'PAYMENT RECEIPT · 待收款' : 'PAYMENT RECEIPT · 收款凭证'}</div>
      </div>
      <div class="rc-meta">${d.pending ? '待收单号' : '收款单号'}<br><strong>NO. ${esc(d.receiptNo)}</strong></div>
    </div>
    <div class="rc-title">${d.pending ? '待 收 款 单' : '收 款 单'}</div>
    <div class="rc-info">
      <div class="rc-info-item"><span>顾客</span><strong>${esc(d.name)}</strong></div>
      <div class="rc-info-item"><span>${d.pending ? '点单周期' : '收款周期'}</span><strong>${rangeText}</strong></div>
      <div class="rc-info-item"><span>${d.pending ? '待收笔数' : '收款笔数'}</span><strong>${d.orders.length} 笔</strong></div>
      <div class="rc-info-item"><span>出具日期</span><strong>${issued[0]}年${Number(issued[1])}月${Number(issued[2])}日</strong></div>
    </div>
    <table class="rc-table">
      <thead>
        <tr><th style="width:44px">序号</th><th>订单号</th><th>${d.pending ? '配送时间' : '收款时间'}</th><th class="r">应收</th><th class="r">实收</th><th class="r">${d.pending ? '状态' : '小费/差额'}</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="rc-totals">${totalsHTML}</div>
    ${d.pending ? '' : tipThanksHTML(d.tip)}
    <div class="rc-foot">
      <span>${d.pending ? '本收款单为待收款对账凭证，尚未收款。' : '本收款单为款项收讫凭证，供对账参考。'}</span>
      <span>${esc(d.name)} · ${rangeText}</span>
    </div>
  </div>`;
} // 结束当前代码块

let receiptModalCtx = null; // 定义变量 收款单 弹窗 上下文，值为 null
function rcLiveBarHTML(d) { // 定义函数 rc 实时 Bar HTML
  const st = ensureSettings(); // 定义常量 st，值为 确保 设置
  const chip = (active, label, fn) => `<button type="button" class="dv-chip ${active ? 'active' : ''}" onclick="${fn}">${label}</button>`; // 定义常量 chip（箭头函数）
  const html = `<span style="font-weight:700;color:#4b5a51;font-size:13px">字号</span>` // 定义常量 HTML，值为 `<span style="字号-weight:700;c…
    + chip(st.docFontSize === '14', '标准', "previewDocPref('docFontSize','14')") // 处理 + chip(st.文档字号尺寸 === '14', '标准'…
    + chip(st.docFontSize === '16', '大', "previewDocPref('docFontSize','16')") // 处理 + chip(st.文档字号尺寸 === '16', '大',…
    + chip(st.docFontSize === '18', '特大', "previewDocPref('docFontSize','18')") // 处理 + chip(st.文档字号尺寸 === '18', '特大'…
    + chip(st.docFontSize === '20', '超大', "previewDocPref('docFontSize','20')"); // 处理 + chip(st.文档字号尺寸 === '20', '超大'…
  return `<div class="rc-live-bar" style="margin-bottom:10px">${html}</div>`; // 返回 `<div class="rc-实时-bar" style…
} // 结束当前代码块
function refreshLiveReceiptPreview() { // 定义函数 刷新 实时 收款单 预览
  if (!receiptModalCtx) return; // 如果 收款单 弹窗 上下文 不存在 则执行
  const bar = document.getElementById('rcLiveBar'); // 定义常量 bar，值为 获取 id 为 rcLiveBar 的元素
  if (bar) bar.innerHTML = rcLiveBarHTML(receiptModalCtx); // 如果 bar bar.innerHTML = rc实时BarHTML 收… 则执行
  const sc = document.getElementById('receiptScale'); // 定义常量 sc，值为 获取 id 为 receiptScale 的元素
  if (sc) { sc.innerHTML = receiptHTML(receiptModalCtx); fitReceiptPreview(); } // 如果 sc sc.innerHTML = 收款单HTML 收款单弹窗上下… 则执行
} // 结束当前代码块
function previewDocPref(key, val) { // 定义函数 预览 文档 Pref
  ensureSettings()[key] = val; // 补齐并规范化设置项
  save(); // 保存数据到本地并安排同步
  refreshLiveReceiptPreview(); // 调用 刷新 实时 收款单 预览
} // 结束当前代码块
function previewDocToggle(key) { // 定义函数 预览 文档 切换
  const st = ensureSettings(); // 定义常量 st，值为 确保 设置
  st[key] = !st[key]; // 更新 st[key]：!st[键]
  previewDocPref(key, st[key]); // 调用 预览 文档 Pref
} // 结束当前代码块

function openReceiptModal(customerId) { // 定义函数 打开 收款单 弹窗
  const d = receiptData(customerId); // 定义常量 d，值为 收款单 数据
  if (!d) { toast('该顾客在所选区间暂无收款记录'); return; } // 如果 !d 轻提示 '该顾客在所选区间暂无收款记录' 则执行
  showReceiptModal(d); // 调用 显示 收款单 弹窗
} // 结束当前代码块

function openPendingReceiptModal(customerId) { // 定义函数 打开 待收款 收款单 弹窗
  const d = pendingReceiptData(customerId); // 定义常量 d，值为 待收款 收款单 数据
  if (!d) { toast('该顾客在所选区间暂无待收款'); return; } // 如果 !d 轻提示 '该顾客在所选区间暂无待收款' 则执行
  showReceiptModal(d); // 调用 显示 收款单 弹窗
} // 结束当前代码块

function openPendingOrderReceipt(orderId) { // 定义函数 打开 待收款 订单 收款单
  const d = pendingOrderReceiptData(orderId); // 定义常量 d，值为 待收款 订单 收款单 数据
  if (!d) { toast('该订单不是待收款状态'); return; } // 如果 !d 轻提示 '该订单不是待收款状态' 则执行
  showReceiptModal(d); // 调用 显示 收款单 弹窗
} // 结束当前代码块

/* 订单页合并账单卡：同一位顾客同一天的待收款单 / 收款单，只出一张 */
function openGroupPendingReceipt(groupKey) { // 定义函数 打开 订单分组 待收款 收款单
  const d = groupReceiptData(groupKey, true); // 定义常量 d，值为 订单分组 收款单 数据
  if (!d) { toast('这位顾客暂无待收款'); return; } // 如果 !d 轻提示 '这位顾客暂无待收款' 则执行
  showReceiptModal(d); // 调用 显示 收款单 弹窗
} // 结束当前代码块
function openGroupPaidReceipt(groupKey) { // 定义函数 打开 订单分组 已收款 收款单
  const d = groupReceiptData(groupKey, false); // 定义常量 d，值为 订单分组 收款单 数据
  if (!d) { toast('这位顾客暂无已收款'); return; } // 如果 !d 轻提示 '这位顾客暂无已收款' 则执行
  showReceiptModal(d); // 调用 显示 收款单 弹窗
} // 结束当前代码块

function showReceiptModal(d) { // 定义函数 显示 收款单 弹窗
  receiptModalCtx = d; // 更新 收款单 弹窗 上下文：d
  /* 以下多行模板生成「显示 收款单 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal wide" role="dialog" aria-modal="true" aria-label="${d.pending ? '待收款单' : '收款单'}预览">
      <div class="modal-head">
        <h3>${d.pending ? '待收款单' : '收款单'}预览 · ${esc(d.name)}</h3>
        <div>
          <button type="button" class="btn btn-ghost btn-sm" onclick="exportCurrentReceipt('png')">下载图片</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="exportCurrentReceipt('pdf')">下载 PDF</button>
          <button type="button" class="modal-close" onclick="closeModal()">✕</button>
        </div>
      </div>
      <div class="rc-live-bar" id="rcLiveBar">${rcLiveBarHTML(d)}</div>
      <div class="receipt-wrap">
        <div class="receipt-scale" id="receiptScale">${receiptHTML(d)}</div>
      </div>
    </div>
  </div>`;
  fitReceiptPreview(); // 调用 fit 收款单 预览
  window.addEventListener('resize', fitReceiptPreview); // 注册事件监听器
} // 结束当前代码块

function fitReceiptPreview() { // 定义函数 fit 收款单 预览
  const wrap = document.querySelector('.receipt-wrap'); // 定义常量 wrap，值为 query Selector
  const sc = document.getElementById('receiptScale'); // 定义常量 sc，值为 获取 id 为 receiptScale 的元素
  if (!wrap || !sc) return; // 如果 wrap 不存在，或 sc 不存在 则执行
  const node = sc.querySelector('.receipt'); // 定义常量 node，值为 query Selector
  if (!node) return; // 如果 node 不存在 则执行
  wrap.style.width = ''; // 调整元素内联样式
  wrap.style.margin = ''; // 调整元素内联样式
  const avail = wrap.clientWidth || 720; // 定义常量 avail，值为 wrap.client宽度 || 720
  const scale = Math.min(1, avail / 720); // 定义常量 scale，值为 min
  sc.style.transform = `scale(${scale})`; // 调整元素内联样式
  wrap.style.height = (node.offsetHeight * scale) + 'px'; // 调整元素内联样式
  wrap.style.width = Math.round(720 * scale) + 'px'; // 调整元素内联样式
  wrap.style.margin = '0 auto'; // 调整元素内联样式
} // 结束当前代码块

function stageRenderReceipt(d) { // 定义函数 舞台 渲染 收款单
  const stage = document.getElementById('receiptStage'); // 定义常量 舞台，值为 获取 id 为 receiptStage 的元素
  stage.style.width = '720px'; // 调整元素内联样式
  stage.innerHTML = receiptHTML(d); // 更新元素内部 HTML
  return stage.querySelector('.receipt'); // 返回 query Selector
} // 结束当前代码块

async function captureReceipt(d) { // 定义异步函数 capture 收款单
  if (typeof html2canvas === 'undefined') throw new Error('导出组件未加载，请检查网络后刷新重试'); // 如果 typeof html2canvas === 'undefined… 则执行
  try { await document.fonts.ready; } catch (e) {} // 异常保护：尝试执行
  const node = stageRenderReceipt(d); // 定义常量 node，值为 舞台 渲染 收款单
  await new Promise((r) => setTimeout(r, 40)); // 等待异步操作 新建 Promise((r) => 设置Timeout(r…
  return await html2canvas(node, { scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true }); // 返回 html2canvas
} // 结束当前代码块

function fileBase(d) { return `${d.pending ? '待收款单' : '收款单'}_${sanitizeFileName(d.name)}_${d.range.start}_${d.range.end}`; } // 定义函数 文件 Base

/* 多文件一起走系统分享面板（iPad 可一次「存储图像」到相册），不支持则逐个下载 */
