/* 客户模式：登录、我的订单、反馈与修改 */
/* =========================================================
   客户模式（右上角「客户模式」按钮）
   ---------------------------------------------------------
   不显示顾客名单：客户自己输入「名字缩写（拼音首字母小写）+ 数字 6」，
   进入后只能看到点单页、只能给自己点菜，下单后进入「订单」并带「自助点单」标签。
   ========================================================= */
const CUST_LS_KEY = 'myapplication20261225_customer_mode_v1'; // 定义常量 顾客 LS 键，值为 myapplication20261225_customer_mode_v1
const CUSTOMER_MODE_DIGIT = '6'; // 定义常量 顾客 MODE DIGIT，值为 6
/* super 账号：super1 ～ super5，直接输入账号名进入客户模式（和客户一样点单发给炊事员、只看自己的订单） */
const SUPER_ACCOUNTS = ['super1', 'super2', 'super3', 'super4', 'super5']; // 定义常量 super 账号 ACCOUNTS 列表
function isSuperAccountId(id) { return SUPER_ACCOUNTS.indexOf(String(id == null ? '' : id).trim().toLowerCase()) >= 0; } // 定义函数 是否为 super 账号 Account ID
/* super 账号登录名（密码）：默认就是 super1～super5；老板在后台（登录云同步后）可以改，存在 settings.superName_superX，随云同步走 */
function superLoginName(slot) { // 定义函数 super 账号 登录 名称
  const st = (db && db.settings && typeof db.settings === 'object') ? db.settings : {}; // 定义常量 st，值为 (db && db.设置 && typeof db.设置 …
  const n = String(st['superName_' + slot] || '').trim().toLowerCase(); // 定义常量 n，值为 String
  return n || slot; // 返回 n || slot
} // 结束当前代码块
function superAllLoginNames() { return SUPER_ACCOUNTS.map((slot) => ({ slot, name: superLoginName(slot) })); } // 定义函数 super 账号 全部 登录 Names
/* 顾客登录账号与密码：可在「设置 → 账号管理」里单独设置；未设置时沿用 姓名 / 姓名拼音首字母+6 */
function customerLoginAccount(c) { // 定义函数 顾客 登录 账号
  const a = String(c && c.account || '').trim(); // 读取顾客自定义账号
  return a || String(c && c.name || '').trim(); // 未设置时默认用姓名
} // 结束当前代码块
function customerLoginPassword(c) { // 定义函数 顾客 登录 密码
  const p = String(c && c.password || '').trim().toLowerCase(); // 读取顾客自定义密码
  return p || (nameInitials(c && c.name || '') + CUSTOMER_MODE_DIGIT); // 未设置时默认用拼音首字母+6
} // 结束当前代码块
function superSlotFromLogin(raw) { // 定义函数 super 账号 Slot From 登录
  const r = String(raw || '').trim().toLowerCase(); // 定义常量 r，值为 String
  const hit = superAllLoginNames().find((x) => x.name === r); // 定义常量 hit（箭头函数）
  return hit ? hit.slot : ''; // 返回 hit ? hit.slot : ''
} // 结束当前代码块
/* super 账号能替哪些顾客点单：默认全部顾客；后台（云同步登录后）可按账号配置白名单，存 db.superPerms = { super1: [顾客ID,...] } */
function superAllowedIds(sid) { // 定义函数 super 账号 Allowed ID 列表
  const p = (db && db.superPerms && typeof db.superPerms === 'object') ? db.superPerms[sid] : null; // 定义常量 p，值为 (db && db.super 账号权限 && typeo…
  if (Array.isArray(p)) return p.slice(); // 如果 Array.是否为Array p return p.slice 则执行
  return db.customers.map((c) => c.id); // 返回 map
} // 结束当前代码块
function superAllowedCustomers(sid) { // 定义函数 super 账号 Allowed 顾客列表
  const ids = superAllowedIds(sid); // 定义常量 ID 列表，值为 super 账号 Allowed ID 列表
  return db.customers.filter((c) => ids.includes(c.id)); // 返回 筛选
} // 结束当前代码块
function superPermSummary(sid) { // 定义函数 super 账号 权限 汇总
  const p = (db && db.superPerms && typeof db.superPerms === 'object') ? db.superPerms[sid] : null; // 定义常量 p，值为 (db && db.super 账号权限 && typeo…
  const allIds = db.customers.map((c) => c.id); // 定义常量 全部 ID 列表（箭头函数）
  if (!Array.isArray(p)) return { text: `全部顾客（${allIds.length} 位）`, all: true, ids: allIds }; // 如果 p 不是数组 则执行
  const names = db.customers.filter((c) => p.includes(c.id)).map((c) => c.name); // 定义常量 names（箭头函数）
  if (!names.length) return { text: '未允许任何人', all: false, ids: [] }; // 如果 names 为空 则执行
  return { text: `${names.length} 位：${names.join('、')}`, all: names.length === allIds.length, ids: p.slice() }; // 返回 对象数据
} // 结束当前代码块
/* 订单「谁点的」标注：super 账号代点的单带上「from superX」标签 */
function orderWhoTagHTML(o) { // 定义函数 订单 谁 标签 HTML
  if (!o) return ''; // 如果 o 不存在 则执行
  const by = String(o.orderBy || '').trim().toLowerCase(); // 定义常量 by，值为 String
  if (!isSuperAccountId(by)) return ''; // 如果 !是否为super 账号AccountID by 则执行
  return `<span class="badge who-order">from ${esc(superLoginName(by))}</span>`; // 返回 `<span class="badge 谁-订单">fro…
} // 结束当前代码块
const PY_INIT_BOUNDS = ['阿', '八', '擦', '搭', '鹅', '发', '嘎', '哈', '击', '咖', '拉', '妈', '拿', '噢', '趴', '七', '然', '撒', '他', '挖', '夕', '压', '扎']; // 定义常量 PY 初始化 BOUNDS 列表
const PY_INIT_LETTERS = 'abcdefghjklmnopqrstwxyz'; // 定义常量 PY 初始化 LETTERS，值为 abcdefghjklmnop…
let custSession = null; // 定义变量 顾客 Session，值为 null
let editingOrderId = '';   /* 客户模式：正在修改的自助点单 id（炊事员确认收款前可改） */

/* 单个汉字取拼音首字母（用 zh-CN 拼音排序边界汉字比较）；英文字母直接取小写 */
function charInitial(ch) { // 定义函数 char Initial
  const c = String(ch || '').charAt(0); // 定义常量 c，值为 String
  if (!c) return ''; // 如果 c 不存在 则执行
  if (/[a-zA-Z0-9]/.test(c)) return c.toLowerCase(); // 如果 /[a-zA-Z0-9]/.test c return c.toL… 则执行
  const code = c.charCodeAt(0); // 定义常量 code，值为 char Code At
  if (code < 0x3400 || code > 0x9FFF) return ''; // 如果 code 小于 0x3400，或 code 大于 0x9 FFF 则执行
  for (let i = PY_INIT_BOUNDS.length - 1; i >= 0; i--) { // 遍历 let i = PY初始化BOUNDS.length - 1; i…
    try { if (c.localeCompare(PY_INIT_BOUNDS[i], 'zh-CN') >= 0) return PY_INIT_LETTERS[i]; } catch (e) {} // 异常保护：尝试执行
  } // 结束当前代码块
  return ''; // 返回 
} // 结束当前代码块
function nameInitials(name) { // 定义函数 名称 Initials
  return Array.from(String(name || '')).map(charInitial).join(''); // 返回 from
} // 结束当前代码块
function loadCustSession() { // 定义函数 加载 顾客 Session
  try { // 异常保护：尝试执行
    const raw = localStorage.getItem(CUST_LS_KEY); // 读取本地保存的 raw
    if (raw) { const o = JSON.parse(raw); if (o && o.id) custSession = { id: String(o.id), name: String(o.name || ''), super: !!o.super }; } // 如果 raw const o = JSON.解析 raw ; if o，且 o.ID 顾客Session =… 则执行
  } catch (e) {} // 捕获异常，避免流程中断
} // 结束当前代码块
function currentCustSession() { // 定义函数 当前 顾客 Session
  if (!custSession) return null; // 如果 顾客 Session 不存在 则执行
  if (custSession.super) return { id: custSession.id, name: superLoginName(custSession.id), super: true }; // 如果 顾客Session.super 账号 return ID: 顾客S… 则执行
  const c = db.customers.find((x) => x.id === custSession.id); // 定义常量 c（箭头函数）
  if (c) { custSession.name = c.name; return c; } // 如果 c 存在 则执行
  if (db.customers.length) { // 如果 db.customers 有数据 则执行
    custSession = null; // 更新 顾客 Session：null
    try { localStorage.removeItem(CUST_LS_KEY); } catch (e) {} // 异常保护：尝试执行
  } // 结束当前代码块
  return null; // 返回 null
} // 结束当前代码块
function updateCustModeUI(cs) { // 定义函数 更新 顾客 Mode UI
  const btn = document.getElementById('custModeBtn'); // 定义常量 btn，值为 获取 id 为 custModeBtn 的元素
  const who = document.getElementById('custWho'); // 定义常量 谁，值为 获取 id 为 custWho 的元素
  const active = !!(custSession && cs); // 定义常量 active，值为 !!(顾客Session && cs)
  if (btn) { btn.textContent = active ? '退出客户模式' : '客户模式'; btn.classList.toggle('active', active); } // 如果 btn btn.文本Content = active ? '退出客… 则执行
  if (who) { who.textContent = active ? (cs.super ? ('账号：' + cs.name) : ('oi，' + cs.name + '！')) : ''; who.classList.toggle('show', active); } // 如果 谁 谁.文本Content = active ? cs.super… 则执行
} // 结束当前代码块
function onCustModeBtn() { // 定义函数 on 顾客 Mode Btn
  if (custSession && currentCustSession()) { exitCustomerMode(); return; } // 如果 顾客 Session 存在，且 当前顾客Session 退出顾客Mode 则执行
  openCustomerLoginModal(); // 调用 打开 顾客 登录 弹窗
} // 结束当前代码块
function openCustomerLoginModal() { // 定义函数 打开 顾客 登录 弹窗
  /* 以下多行模板生成「打开 顾客 登录 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="客户模式" style="max-width:400px">
      <div class="modal-head"><h3>客户模式</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <form id="custLoginForm" novalidate>
        <div class="field">
          <label>输入你的密码</label>
          <input id="custLoginInput" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="请输入密码">
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button>
          <button type="submit" class="btn btn-primary">进入</button>
        </div>
      </form>
    </div>
  </div>`;
  const form = document.getElementById('custLoginForm'); // 定义常量 表单，值为 获取 id 为 custLoginForm 的元素
  if (form) form.addEventListener('submit', (ev) => { ev.preventDefault(); tryCustomerLogin(); }); // 如果 表单 表单.添加EventListener 'submit', e… 则执行
} // 结束当前代码块
let custLoginBusy = false;
/* 顾客登录：交给 Supabase Edge Function 验证密码，成功后拿签名令牌 + 只属于该顾客的数据 */
async function serverCustomerLogin(raw, acc) {
  const api = normCloudUrl(CLOUD_QUICK.url) + '/functions/v1/myapplication20261225-api?action=login';
  const headers = { 'apikey': CLOUD_QUICK.key, 'Authorization': 'Bearer ' + CLOUD_QUICK.key, 'Content-Type': 'application/json', 'Accept': 'application/json' };
  const res = await fetch(api, { method: 'POST', headers, body: JSON.stringify({ pwd: raw, account: acc || '' }) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.ok) throw new Error(j.error || ('HTTP ' + res.status));
  cloudCfg = { url: normCloudUrl(CLOUD_QUICK.url), key: String(CLOUD_QUICK.key || '').trim(), token: j.token, role: j.user && j.user.super ? 'super' : 'customer' };
  saveCloudCfg();
  const row = { id: CLOUD_ROW_ID, data: j.data, updated_at: j.updated_at || bjISO() };
  return { user: j.user, row: row };
}
async function tryCustomerLogin() {
  if (custLoginBusy) return;
  const el = document.getElementById('custLoginInput');
  let raw = String(el ? el.value : '').trim().toLowerCase();
  raw = raw.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/\s+/g, '');
  if (!raw) { toast('请输入密码'); return; }
  custLoginBusy = true;
  try {
    const r = await serverCustomerLogin(raw, '');
    if (!r.user || !isValidBackup(r.row.data)) throw new Error('云端数据异常，请稍后再试');
    applyCloudData(r.row);
    const cust = { id: r.user.id, name: r.user.name, super: !!r.user.super };
    custSession = cust;
    try { localStorage.setItem(CUST_LS_KEY, JSON.stringify(custSession)); } catch (e) {}
    ui.form.custMulti = false;
    ui.form.customerIds = [cust.id];
    closeModal();
    ui.view = 'order';
    try { if (location.hash !== '#order') history.replaceState(null, '', '#order'); } catch (e) {}
    render();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
    toast('欢迎，' + cust.name + (cust.super ? '（super 账号）' : '（客户模式）'));
  } catch (e) {
    console.error(e);
    toast('登录失败：' + ((e && e.message) || '请检查网络后再试'));
  } finally {
    custLoginBusy = false;
  }
}
/* URL 直达客户模式：支持 ?account=账号&pwd=密码（也兼容 user/username/账号 和 password/pass/密码） */
function autoLoginParams() {
  try {
    const q = new URLSearchParams(location.search || '');
    const acc = String(q.get('account') || q.get('user') || q.get('username') || q.get('u') || q.get('name') || q.get('账号') || q.get('a') || '').trim();
    const pwd = String(q.get('pwd') || q.get('password') || q.get('pass') || q.get('密码') || q.get('p') || '').trim();
    return { acc, pwd };
  } catch (e) { return { acc: '', pwd: '' }; }
}
async function autoLoginFromQuery() {
  const { acc, pwd } = autoLoginParams();
  if (!pwd) return false;
  let raw = pwd.toLowerCase();
  raw = raw.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/\s+/g, '');
  if (!raw) return false;
  try {
    const r = await serverCustomerLogin(raw, acc);
    if (!r.user || !isValidBackup(r.row.data)) throw new Error('云端数据异常');
    applyCloudData(r.row);
    const cust = { id: r.user.id, name: r.user.name, super: !!r.user.super };
    custSession = cust;
    try { localStorage.setItem(CUST_LS_KEY, JSON.stringify(custSession)); } catch (e) {}
    ui.form.custMulti = false;
    ui.form.customerIds = [cust.id];
    ui.view = 'order';
    closeModal();
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
    render();
    toast('欢迎，' + cust.name + (cust.super ? '（super 账号）' : '（客户模式）'));
    return true;
  } catch (e) {
    console.error(e);
    toast('登录失败：' + ((e && e.message) || '请检查链接或网络'));
    return false;
  }
}
function exitCustomerMode() {
  const wasCustomerToken = cloudCfg.role === 'customer' || cloudCfg.role === 'super';
  custSession = null;
  editingOrderId = '';
  try { localStorage.removeItem(CUST_LS_KEY); } catch (e) {}
  clearOrderForm();
  ui.form.customerIds = [];
  if (wasCustomerToken) {
    clearCloudCfg();
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
    location.reload();
    return;
  }
  render();
  toast('已退出客户模式');
}
/* 按 id 找「顾客」：优先顾客表；客户模式下 super 账号不在顾客表里，就用当前登录身份 */
function custByIdLoose(id) { // 定义函数 顾客 By ID Loose
  const c = db.customers.find((x) => x.id === id); // 定义常量 c（箭头函数）
  if (c) return c; // 如果 c 存在 则执行
  if (custSession && custSession.id === id) return { id: custSession.id, name: custSession.name, super: !!custSession.super }; // 如果 顾客 Session 存在，且 顾客 Session.id 等于 ID 则执行
  return null; // 返回 null
} // 结束当前代码块
/* 我的订单：普通客户看自己的单；super 账号看自己代点的单（orderBy = superX） */
function myOrderMatch(o) { // 定义函数 my 订单 Match
  if (!custSession || !o) return false; // 如果 顾客 Session 不存在，或 o 不存在 则执行
  if (custSession.super) return String(o.orderBy || '').toLowerCase() === custSession.id; // 如果 顾客Session.super 账号 return String …，或 '' .toLowerCase 则执行
  return o.customerId === custSession.id; // 返回 o.顾客ID === 顾客Session.ID
} // 结束当前代码块
function viewMyOrders() {
  if (!custSession) return '';
  const cs = currentCustSession();
  if (!cs) return '';
  const list = db.orders.filter(myOrderMatch).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const rows = list.map((o) => {
    const items = (o.items || []).map((it) => { const f = itemFlavorOf(it, o); return `<span class="mo-item">${esc(it.name)}${f ? `<em>（${esc(f)}）</em>` : ''} ×${it.qty}</span>`; }).join('');
    const badge = o.status === 'paid' ? '<span class="badge paid">已收款</span>' : (o.acceptedAt ? '<span class="badge accepted">已接单</span><span class="badge pending">待收款</span>' : '<span class="badge pending">待收款</span>');
    const when = o.deliverAt ? `配送 ${esc(deliverText(o.deliverAt))}` : '';
    const forWhom = cs.super ? `给 ${esc(o.customerName || '')}` : '';
    return `<div class="mo-row">
      <div class="mo-top">${badge}${o.selfOrder ? '<span class="badge self-order">自助点单</span>' : ''}${orderWhoTagHTML(o)}<span class="order-time">下单 ${fmtDateTime(o.createdAt)}</span></div>
      ${(forWhom || when) ? `<div class="mo-when">${[forWhom, when].filter(Boolean).join(' · ')}</div>` : ''}
      <div class="mo-items">${items || '<span class="summary-hint">没有菜品明细</span>'}</div>
      <div class="mo-total">合计 <b>${fmt(o.total)}</b></div>
      ${orderFeedbacks(o).length ? `<div class="fb-existing">❗ 已反馈：${esc(orderFeedbacks(o)[orderFeedbacks(o).length - 1].text || '')}</div>` : ''}
      ${o.ownerEditedAt ? `<div class="owner-edited-tip">✎ 订单已被炊事员修改（${fmtDateTime(o.ownerEditedAt)}），请查看最新内容</div>` : ''}
      ${o.status === 'pending' && !o.selfOrder ? '<div class="mo-lock">这单是炊事员帮你点的，要修改请点「请求修改」；其他问题可以点「反馈」</div>' : ''}
      ${o.status === 'pending' && o.selfOrder && o.acceptedAt ? '<div class="mo-lock">炊事员已接单，要修改请点「请求修改」；其他问题可以点「反馈」</div>' : ''}
      ${o.status !== 'pending' ? '<div class="mo-lock">炊事员已确认收款，要修改请点「请求修改」；要取消请点「反馈」联系炊事员</div>' : ''}
      <div class="mo-actions">
        ${myOrderEditable(o) ? `<button type="button" class="btn btn-ghost btn-sm" onclick="startEditOrder('${o.id}')">✎ 修改订单</button>` : `<button type="button" class="btn btn-ghost btn-sm" onclick="openOrderModifyRequestModal('${o.id}')">✎ 请求修改</button>`}
        ${myOrderCancellable(o) ? `<button type="button" class="btn btn-danger-ghost btn-sm" onclick="cancelMyOrder('${o.id}')">取消订单</button>` : ''}
        <button type="button" class="btn btn-ghost btn-sm btn-fb" onclick="openOrderFeedbackModal('${o.id}')">❗ 反馈</button>
      </div>
    </div>`;
  }).join('');
  return `
  <div class="page-head"><h1>我的订单<span class="cust-mode-tag">客户模式</span></h1><button type="button" class="btn btn-primary btn-sm" onclick="goView('order')">＋ 去点单</button></div>
  <div class="panel">${list.length ? rows : '<div class="empty"><strong>还没有点过单</strong>去「点单」页选好菜品，提交给炊事员。</div>'}</div>`;
}

function openMyOrdersModal() {
  if (!custSession) return;
  const cs = currentCustSession();
  if (!cs) return;
  const list = db.orders.filter(myOrderMatch).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const rows = list.map((o) => {
    const items = (o.items || []).map((it) => { const f = itemFlavorOf(it, o); return `<span class="mo-item">${esc(it.name)}${f ? `<em>（${esc(f)}）</em>` : ''} ×${it.qty}</span>`; }).join('');
    const badge = o.status === 'paid' ? '<span class="badge paid">已收款</span>' : (o.acceptedAt ? '<span class="badge accepted">已接单</span><span class="badge pending">待收款</span>' : '<span class="badge pending">待收款</span>');
    const when = o.deliverAt ? `配送 ${esc(deliverText(o.deliverAt))}` : '';
    const forWhom = cs.super ? `给 ${esc(o.customerName || '')}` : '';
    return `<div class="mo-row">
      <div class="mo-top">${badge}${o.selfOrder ? '<span class="badge self-order">自助点单</span>' : ''}${orderWhoTagHTML(o)}<span class="order-time">下单 ${fmtDateTime(o.createdAt)}</span></div>
      ${(forWhom || when) ? `<div class="mo-when">${[forWhom, when].filter(Boolean).join(' · ')}</div>` : ''}
      <div class="mo-items">${items || '<span class="summary-hint">没有菜品明细</span>'}</div>
      <div class="mo-total">合计 <b>${fmt(o.total)}</b></div>
      ${orderFeedbacks(o).length ? `<div class="fb-existing">❗ 已反馈：${esc(orderFeedbacks(o)[orderFeedbacks(o).length - 1].text || '')}</div>` : ''}
      ${o.ownerEditedAt ? `<div class="owner-edited-tip">✎ 订单已被炊事员修改（${fmtDateTime(o.ownerEditedAt)}），请查看最新内容</div>` : ''}
      ${o.status === 'pending' && !o.selfOrder ? '<div class="mo-lock">这单是炊事员帮你点的，要修改请点「请求修改」；其他问题可以点「反馈」</div>' : ''}
      ${o.status === 'pending' && o.selfOrder && o.acceptedAt ? '<div class="mo-lock">炊事员已接单，要修改请点「请求修改」；其他问题可以点「反馈」</div>' : ''}
      ${o.status !== 'pending' ? '<div class="mo-lock">炊事员已确认收款，要修改请点「请求修改」；要取消请点「反馈」联系炊事员</div>' : ''}
      <div class="mo-actions">
        ${myOrderEditable(o) ? `<button type="button" class="btn btn-ghost btn-sm" onclick="startEditOrder('${o.id}')">✎ 修改订单</button>` : `<button type="button" class="btn btn-ghost btn-sm" onclick="openOrderModifyRequestModal('${o.id}')">✎ 请求修改</button>`}
        ${myOrderCancellable(o) ? `<button type="button" class="btn btn-danger-ghost btn-sm" onclick="cancelMyOrder('${o.id}')">取消订单</button>` : ''}
        <button type="button" class="btn btn-ghost btn-sm btn-fb" onclick="openOrderFeedbackModal('${o.id}')">❗ 反馈</button>
      </div>
    </div>`;
  }).join('');
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="我的订单" style="max-width:520px">
      <div class="modal-head"><h3>我的订单 · ${esc(cs.name)}</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div style="max-height:56vh;overflow:auto">${list.length ? rows : '<div class="empty" style="padding:22px 10px">还没有点过单</div>'}</div>
      <div class="modal-actions" style="margin-top:12px"><button type="button" class="btn btn-primary" onclick="closeModal()">关闭</button></div>
    </div>
  </div>`;
}
/* 自助点单：炊事员确认收款前，客户 / super 账号可以修改自己这一单 */
function myOrderEditable(o) {
  if (!custSession || !o) return false;
  if (!o.selfOrder) return false;   /* 只允许改自助点单（客户自己 / super 代点的）；老板（主账号）帮点的不能改，只能提反馈 */
  if (o.status === 'paid') return false;
  if (o.acceptedAt) return false;   /* 炊事员接单之后就不能再改了（不是等收款） */
  const cs = currentCustSession();
  if (!cs) return false;
  return myOrderMatch(o);
}
/* 客户自己取消订单：未收款的单都可以取消（已接单的会提醒并通知炊事员），已收款的不能自己取消 */
function myOrderCancellable(o) {
  if (!custSession || !o) return false;
  if (o.status === 'paid') return false;
  return myOrderMatch(o);
}
function cancelMyOrder(orderId) {
  if (!custSession) return;
  const o = db.orders.find((x) => x.id === orderId);
  if (!o || !myOrderMatch(o)) return;
  if (o.status === 'paid') { toast('这单已经收款，不能自己取消；请点「反馈」联系炊事员'); return; }
  const cs = currentCustSession();
  const acceptedTip = o.acceptedAt ? '\n炊事员已经接单了，取消后会立刻通知炊事员。' : '';
  if (!confirm(`确定取消订单 #${o.orderNo || ''}（合计 ${fmt(o.total)}）吗？\n取消后炊事员会收到通知，这单会移入回收站。${acceptedTip}`)) return;
  const now = bjISO();
  const copy = JSON.parse(JSON.stringify(Object.assign({}, o, {
    deletedAt: now, cancelledAt: now,
    cancelledBy: custSession.id, cancelledByName: (cs && cs.name) || ''
  })));
  if (!Array.isArray(db.trashOrders)) db.trashOrders = [];
  db.trashOrders = [copy].concat(db.trashOrders);
  db.orders = db.orders.filter((x) => x.id !== orderId);
  if (editingOrderId === orderId) {
    editingOrderId = '';
    clearOrderForm();
    const csNow = currentCustSession();
    if (csNow && !csNow.super) ui.form.customerIds = [csNow.id];
  }
  const hadModal = !!document.querySelector('#modalRoot .modal');
  save();
  render();
  if (hadModal) openMyOrdersModal();
  toast('订单已取消，已通知炊事员');
  if (cloudConfigured()) { try { cloudPush(false); } catch (e) {} }
  notifyDingOrderModified(o, '🚫 订单被取消了', '顾客取消了这单，已移入回收站');
  notifyFeishuOrderModified(o, '🚫 订单被取消了', '顾客取消了这单，已移入回收站');
}
/* 炊事员接单：接单后客户就不能再修改自己的自助点单了 */
function acceptOrderGroup(groupKey) { // 定义函数 接单 订单 订单分组
  const list = db.orders.filter((o) => orderGroupKey(o) === groupKey && o.status === 'pending' && !o.acceptedAt); // 定义常量 列表（箭头函数）
  if (!list.length) { toast('这张账单已经接单或收款了'); return; } // 如果 !列表.length 轻提示 '这张账单已经接单或收款了' 则执行
  const now = bjISO(); // 定义常量 now，值为 bj ISO
  list.forEach((o) => { o.acceptedAt = now; }); // 遍历数组逐项处理
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
  toast(`已接单 ${list.length} 笔（客户不能再修改）`); // 提示用户：已接单 ${list.length} 笔（客户不能…
  if (cloudConfigured()) { try { cloudPush(false); } catch (e) {} } // 如果 云端Configured try 云端推送 false ; cat… 则执行
} // 结束当前代码块
/* 订单反馈：客户 / super 对自己不能改的单提问题 → 订单页感叹号标注，老板点开就能看 */
function orderFeedbacks(o) { return (o && Array.isArray(o.feedback)) ? o.feedback : []; } // 定义函数 订单 Feedbacks
function openOrderFeedbackModal(orderId) { // 定义函数 打开 订单 反馈 弹窗
  if (!custSession) return; // 如果 顾客 Session 不存在 则执行
  const o = db.orders.find((x) => x.id === orderId); // 定义常量 o（箭头函数）
  if (!o || !myOrderMatch(o)) return; // 如果 o 不存在，或 !my订单Match o 则执行
  /* 以下多行模板生成「打开 订单 反馈 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="反馈问题" style="max-width:440px">
      <div class="modal-head"><h3>反馈问题 · 订单 #${esc(o.orderNo || '')}</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div class="field">
        <label>要跟炊事员说什么？</label>
        <textarea id="orderFbInput" rows="4" placeholder="比如：这单少写了一个菜 / 想改一下配送时间 / 点错了想取消" style="width:100%;border:1.5px solid #d8d2c4;border-radius:10px;padding:10px 12px;font-size:15px;resize:vertical"></textarea>
      </div>
      <div class="summary-hint"></div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" onclick="openMyOrdersModal()">返回我的订单</button>
        <button type="button" class="btn btn-primary" onclick="saveOrderFeedback('${o.id}')">发送反馈</button>
      </div>
    </div>
  </div>`;
} // 结束当前代码块
function openOrderModifyRequestModal(orderId) { // 定义函数 打开 订单 Modify Request 弹窗
  if (!custSession) return; // 如果 顾客 Session 不存在 则执行
  const o = db.orders.find((x) => x.id === orderId); // 定义常量 o（箭头函数）
  if (!o || !myOrderMatch(o)) return; // 如果 o 不存在，或 !my订单Match o 则执行
  /* 以下多行模板生成「打开 订单 Modify Request 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="请求修改订单" style="max-width:440px">
      <div class="modal-head"><h3>请求修改订单 #${esc(o.orderNo || '')}</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div class="field">
        <label>想怎么改？跟炊事员说一下</label>
        <textarea id="orderFbInput" rows="4" placeholder="比如：鸡蛋饼改成 2 份 / 不要辣 / 配送时间改晚一点" style="width:100%;border:1.5px solid #d8d2c4;border-radius:10px;padding:10px 12px;font-size:15px;resize:vertical"></textarea>
      </div>
      <div class="summary-hint"></div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" onclick="openMyOrdersModal()">返回我的订单</button>
        <button type="button" class="btn btn-primary" onclick="saveOrderModifyRequest('${o.id}')">发送修改请求</button>
      </div>
    </div>
  </div>`;
} // 结束当前代码块
function saveOrderModifyRequest(orderId) {
  if (!custSession) return;
  const o = db.orders.find((x) => x.id === orderId);
  if (!o || !myOrderMatch(o)) return;
  const inp = document.getElementById('orderFbInput');
  const text = String(inp ? inp.value : '').trim();
  if (!text) { toast('请先写一下想怎么改'); return; }
  if (!Array.isArray(o.feedback)) o.feedback = [];
  const cs = currentCustSession();
  o.feedback.push({ text: '【请求修改】' + text.slice(0, 480), at: bjISO(), by: custSession.id, name: cs ? cs.name : '', kind: 'modify' });
  save();
  closeModal();
  openMyOrdersModal();
  toast('已发送给炊事员，让他给你开一下修改权限');
  if (cloudConfigured()) { try { cloudPush(false); } catch (e) {} }
  notifyDingOrderModified(o, '✏️ 收到订单修改请求', '请求内容：' + text.slice(0, 200));
  notifyFeishuOrderModified(o, '✏️ 收到订单修改请求', '请求内容：' + text.slice(0, 200));
}

function saveOrderFeedback(orderId) { // 定义函数 保存 订单 反馈
  if (!custSession) return; // 如果 顾客 Session 不存在 则执行
  const o = db.orders.find((x) => x.id === orderId); // 定义常量 o（箭头函数）
  if (!o || !myOrderMatch(o)) return; // 如果 o 不存在，或 !my订单Match o 则执行
  const inp = document.getElementById('orderFbInput'); // 定义常量 inp，值为 获取 id 为 orderFbInput 的元素
  const text = String(inp ? inp.value : '').trim(); // 定义常量 文本，值为 String
  if (!text) { toast('请先写一下要反馈的内容'); return; } // 如果 !文本 轻提示 '请先写一下要反馈的内容' 则执行
  if (!Array.isArray(o.feedback)) o.feedback = []; // 如果 o.feedback 不是数组 则执行
  const cs = currentCustSession(); // 定义常量 cs，值为 当前 顾客 Session
  o.feedback.push({ text: text.slice(0, 500), at: bjISO(), by: custSession.id, name: cs ? cs.name : '' }); // 向数组追加元素
  save(); // 保存数据到本地并安排同步
  closeModal(); // 关闭当前弹窗
  openMyOrdersModal(); // 调用 打开 My 订单列表 弹窗
  toast('反馈已发给炊事员'); // 提示用户：反馈已发给炊事员
  if (cloudConfigured()) { try { cloudPush(false); } catch (e) {} } // 如果 云端Configured try 云端推送 false ; cat… 则执行
} // 结束当前代码块
function openGroupFeedbackModal(groupKey) { // 定义函数 打开 订单分组 反馈 弹窗
  const list = db.orders.filter((o) => orderGroupKey(o) === groupKey && orderFeedbacks(o).length); // 定义常量 列表（箭头函数）
  if (!list.length) { toast('这单没有反馈'); return; } // 如果 !列表.length 轻提示 '这单没有反馈' 则执行
  /* 以下多行模板生成「打开 订单分组 反馈 弹窗」的页面 HTML 结构 */
  const blocks = list.map((o) => orderFeedbacks(o).map((f) => `<div class="fb-row">
      <div class="fb-meta">订单 #${esc(o.orderNo || '')} · ${esc(o.customerName || '')}${f.name ? '（' + esc(f.name) + '）' : ''} · ${fmtDateTime(f.at)}</div>
      <div class="fb-text">${esc(f.text || '')}</div>
    </div>`).join('')).join('');
  /* 以下多行模板生成「打开 订单分组 反馈 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="订单反馈" style="max-width:480px">
      <div class="modal-head"><h3>❗ 客户反馈</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div style="max-height:56vh;overflow:auto">${blocks}</div>
      <div class="modal-actions" style="margin-top:12px"><button type="button" class="btn btn-primary" onclick="closeModal()">知道了</button></div>
    </div>
  </div>`;
} // 结束当前代码块
function startEditOrder(orderId) { // 定义函数 开始 编辑 订单
  const ownerEdit = !custSession; // 定义常量 owner 编辑，值为 !顾客Session
  const o = db.orders.find((x) => x.id === orderId); // 定义常量 o（箭头函数）
  if (!o) return; // 如果 o 不存在 则执行
  if (!ownerEdit) { // 如果 owner 编辑 不存在 则执行
    if (!myOrderMatch(o)) return; // 如果 !my订单Match o 则执行
    if (!o.selfOrder) { toast('这单是炊事员帮你点的，要修改请点「请求修改」；其他问题可以点「反馈」'); return; } // 如果 !o.self订单 轻提示 '这单是炊事员帮你点的，要修改请点「请… 则执行
    if (o.acceptedAt) { toast('炊事员已接单，这单不能再修改；有问题可以点「反馈」'); return; } // 如果 o.acceptedAt 轻提示 '炊事员已接单，这单不能再修改；… 则执行
    if (o.status === 'paid') { toast('炊事员已确认收款，这单不能再修改'); return; } // 如果 o.status 等于 'paid') { toast('炊事员已确认收款，这单不能再修改' 则执行
  } // 结束当前代码块
  const lines = []; // 定义常量 lines 列表
  (o.items || []).forEach((it) => { // 遍历数组逐项处理
    const d = db.dishes.find((x) => x.id === it.dishId) || db.dishes.find((x) => x.name === it.name); // 定义常量 d（箭头函数）
    if (!d) return; // 如果 d 不存在 则执行
    const line = { lid: newLineId(), dishId: d.id, qty: Number(it.qty) || 1, remark: it.remark || '' }; // 定义常量 line 对象
    if (it.shop) line.shop = it.shop; // 如果 it.shop 存在 则执行
    lines.push(line); // 向数组追加元素
  }); // 结束回调或链式调用
  if (!lines.length) { toast('这单里的菜品已经不在菜单里了，没法修改'); return; } // 如果 !lines.length 轻提示 '这单里的菜品已经不在菜单里了… 则执行
  ui.form.cart = lines; // 更新 ui.form.cart：lines
  ui.form.chips = []; // 更新 ui.form.chips：列表数据
  ui.form.note = ''; // 更新 ui.form.note：
  ui.form.dishSearch = ''; // 更新 ui.form.dish 搜索：
  ui.form.category = ''; // 更新 ui.form.category：
  ui.form.deliverAt = o.deliverAt || defaultDeliverAt(); // 更新 ui.form.deliver At：o.配送At || default配送At()
  ui.form.customerIds = [o.customerId]; // 更新 ui.form.customer ID 列表：列表数据
  editingOrderId = o.id; // 更新 editing 订单 ID：o.ID
  closeModal(); // 关闭当前弹窗
  ui.view = 'order'; // 更新 ui.view：order
  try { if (location.hash !== '#order') history.replaceState(null, '', '#order'); } catch (e) {} // 异常保护：尝试执行
  render(); // 重新渲染当前视图
  try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} // 异常保护：尝试执行
  toast(ownerEdit ? '正在修改订单，改完点「保存修改」' : '正在修改订单，改完点「发给炊事员」'); // 调用 轻提示
} // 结束当前代码块
function cancelEditOrder() { // 定义函数 取消 编辑 订单
  editingOrderId = ''; // 更新 editing 订单 ID：
  clearOrderForm(); // 清空点单表单
  const cs = currentCustSession(); // 定义常量 cs，值为 当前 顾客 Session
  if (cs && !cs.super) ui.form.customerIds = [cs.id]; // 如果 cs 存在，且 cs.super 不存在 则执行
  render(); // 重新渲染当前视图
  toast('已取消修改'); // 提示用户：已取消修改
} // 结束当前代码块

