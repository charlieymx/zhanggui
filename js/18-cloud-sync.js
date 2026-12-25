/* 云端同步、历史快照、文件绑定设置 */
/* =========================================================
   云端同步（Supabase）
   ---------------------------------------------------------
   数据存在 Supabase 的 ledger 表里，固定一行 id='default'：
     { id:'default', data:{customers,dishes,flavors,orders,settings}, updated_at }
   钥匙只保存在本机（localStorage 永久 + 60 天 cookie 备份），不写进网页源码。
   ========================================================= */
const CLOUD_LS_KEY = 'myapplication20261225_cloud_v3';
const CLOUD_META_KEY = 'myapplication20261225_cloud_meta_v1';
const CLOUD_COOKIE = 'myapplication20261225_cloud_v3';
const CLOUD_COOKIE_DAYS = 60;
const CLOUD_ROW_ID = 'default';
/* 新加坡节点：浏览器只带 publishable key 调 Edge Function，数据库 key、主人密码、Webhook 都在服务器端 */
const CLOUD_QUICK = {
  url: 'https://ojdtlsqmloqynjbfsoie.supabase.co',
  key: 'sb_publishable_x49zG2KNmJ4sRqkvEH3-EA_60UuL7RA'
};
let cloudCfg = { url: '', key: '', token: '', role: '' };
let cloudMeta = { localUpdatedAt: 0, lastPushAt: 0, lastPullAt: 0, lastSnapAt: 0, lastSnapJson: '', remoteSummary: null, remoteAt: 0 };
let cloudState = { status: 'idle', msg: '' };
let cloudPushTimer = null;
let cloudSuppress = false;
let cloudSyncing = false;
let cloudPushing = false;
let cloudPushAgain = false;
let cloudPassDraft = '';

function normCloudUrl(u) {
  let s = String(u || '').trim().replace(/\/+$/, '');
  s = s.replace(/\/rest\/v1$/i, '').replace(/\/+$/, '');
  if (s && !/^https?:\/\//i.test(s)) s = 'https://' + s;
  return s;
}
function cloudConfigured() { return !!(cloudCfg.url && cloudCfg.key && cloudCfg.token); }
function dbHasData() { return !!(db.orders.length || db.customers.length || db.dishes.length || db.flavors.length); }
function loadCloudCfg() {
  let raw = null;
  try { raw = localStorage.getItem(CLOUD_LS_KEY); } catch (e) {}
  if (!raw) {
    try {
      const m = document.cookie.match(/(?:^|;\s*)myapplication20261225_cloud_v3=([^;]*)/);
      if (m && m[1]) raw = decodeURIComponent(m[1]);
    } catch (e) {}
  }
  if (raw) {
    try {
      const o = JSON.parse(raw);
      cloudCfg = {
        url: normCloudUrl(o.url || CLOUD_QUICK.url),
        key: String(o.key || CLOUD_QUICK.key).trim(),
        token: String(o.token || '').trim(),
        role: String(o.role || '').trim()
      };
      if (!cloudCfg.token) cloudCfg = { url: '', key: '', token: '', role: '' };
    } catch (e) {}
  }
  try {
    const mr = localStorage.getItem(CLOUD_META_KEY);
    if (mr) {
      const m = JSON.parse(mr);
      cloudMeta = Object.assign(cloudMeta, {
        localUpdatedAt: +m.localUpdatedAt || 0,
        lastPushAt: +m.lastPushAt || 0,
        lastPullAt: +m.lastPullAt || 0,
        lastSnapAt: +m.lastSnapAt || 0,
        lastSnapJson: typeof m.lastSnapJson === 'string' ? m.lastSnapJson : '',
        remoteSummary: (m.remoteSummary && typeof m.remoteSummary === 'object') ? m.remoteSummary : null,
        remoteAt: +m.remoteAt || 0
      });
    }
  } catch (e) {}
}
function saveCloudCfg() {
  const raw = JSON.stringify({ url: cloudCfg.url, key: cloudCfg.key, token: cloudCfg.token, role: cloudCfg.role });
  try { localStorage.setItem(CLOUD_LS_KEY, raw); } catch (e) {}
  try {
    document.cookie = CLOUD_COOKIE + '=' + encodeURIComponent(raw)
      + '; Max-Age=' + (CLOUD_COOKIE_DAYS * 86400) + '; Path=/; SameSite=Lax'
      + (location.protocol === 'https:' ? '; Secure' : '');
  } catch (e) {}
}
function saveCloudMeta() { try { localStorage.setItem(CLOUD_META_KEY, JSON.stringify(cloudMeta)); } catch (e) {} }
function clearCloudCfg() {
  cloudCfg = { url: '', key: '', token: '', role: '' };
  try { localStorage.removeItem(CLOUD_LS_KEY); } catch (e) {}
  try { document.cookie = CLOUD_COOKIE + '=; Max-Age=0; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); } catch (e) {}
}
function cloudPayload() {
  ensureSettings();
  return {
    app: 'myapplication20261225', version: 1, exportedAt: bjISO(),
    customers: db.customers, dishes: db.dishes, flavors: db.flavors, orders: db.orders,
    expenses: db.expenses || [], trashOrders: db.trashOrders || [], superPerms: db.superPerms || {}, settings: db.settings || {},
    summary: { customers: db.customers.length, dishes: db.dishes.length, flavors: db.flavors.length, orders: db.orders.length }
  };
}
/* 账本内容统计：云同步时口味、顾客、菜品、订单、设置全部一起同步，这里用来核对数量 */
function cloudSummaryOf(d) {
  d = normalizeCloudPayload(d) || {};
  const fl = Array.isArray(d.flavors) ? d.flavors : (Array.isArray(d.remarks) ? d.remarks : []);
  return {
    customers: (d.customers || []).length,
    dishes: (d.dishes || []).length,
    flavors: fl.length,
    orders: (d.orders || []).length
  };
}
function cloudSummaryText(s) {
  if (!s) return '';
  return `顾客 ${s.customers} 位 · 菜品 ${s.dishes} 个 · 口味 ${s.flavors} 条 · 订单 ${s.orders} 笔`;
}
function cloudHeaders(extra) {
  const h = {
    'apikey': cloudCfg.key,
    'Authorization': 'Bearer ' + cloudCfg.key,
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };
  if (cloudCfg.token) h['x-zg-token'] = cloudCfg.token;
  if (extra) Object.keys(extra).forEach((k) => { h[k] = extra[k]; });
  return h;
}
function cloudFunctionUrl(action) {
  return normCloudUrl(cloudCfg.url || CLOUD_QUICK.url) + '/functions/v1/myapplication20261225-api?action=' + encodeURIComponent(action);
}
async function cloudCall(action, payload, opts) {
  if (!cloudConfigured()) throw new Error('请先登录云端');
  const init = Object.assign({ method: payload === undefined ? 'GET' : 'POST', headers: cloudHeaders() }, opts || {});
  if (payload !== undefined) init.body = JSON.stringify(payload);
  const res = await fetch(cloudFunctionUrl(action), init);
  let j = null;
  try { j = await res.json(); } catch (e) {}
  if (!res.ok || !j || j.ok === false) throw new Error((j && j.error) || ('HTTP ' + res.status));
  return j;
}
function setCloudState(status, msg) {
  cloudState.status = status; cloudState.msg = msg || '';
  updateSyncBtn();
  if (ui.view === 'settings' && document.getElementById('cloudSection')) render();
}

/* 右上角设置齿轮旁边的转圈同步按钮：点一下立即和云端对齐（谁新用谁） */
let manualSyncRunning = false;
function updateSyncBtn() {
  const btn = document.getElementById('syncBtn');
  if (!btn) return;
  const spinning = manualSyncRunning || cloudSyncing || cloudPushing;
  btn.classList.toggle('spinning', spinning);
  btn.classList.toggle('connected', cloudConfigured() && cloudState.status !== 'err');
  btn.classList.toggle('err', cloudConfigured() && cloudState.status === 'err');
  btn.title = !cloudConfigured() ? '云同步未连接（点击去设置连接）' : (spinning ? '正在同步…' : '立即云同步（点一下上传/拉取最新数据）');
  btn.setAttribute('aria-label', btn.title);
}
async function quickSyncNow() {
  if (manualSyncRunning) return;
  if (!cloudConfigured()) {
    toast('还没登录云端，已打开设置页，用炊事员密码登录即可');
    location.hash = '#settings';
    setTimeout(() => {
      const el = document.getElementById('cloudSection');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return;
  }
  manualSyncRunning = true;
  updateSyncBtn();
  try {
    await cloudBootSync(false);
    if (cloudState.status === 'err') toast('同步失败：' + cloudState.msg);
    else toast('云同步：' + (cloudState.msg || '已完成') + ' · ' + fmtClock(Date.now()));
  } catch (e) {
    setCloudState('err', '同步失败：' + ((e && e.message) || e));
    toast('云同步失败：' + ((e && e.message) || '请检查网络'));
  } finally {
    manualSyncRunning = false;
    updateSyncBtn();
  }
}
function fmtClock(ts) { const p = bjParts(ts); return pad(p.hh) + ':' + pad(p.mi); }
function fmtDT(ts) { if (!ts) return '—'; const p = bjParts(ts); return p.mo + '月' + p.d + '日 ' + pad(p.hh) + ':' + pad(p.mi); }

function onLocalSaved() {
  if (cloudSuppress) return;
  cloudMeta.localUpdatedAt = Date.now();
  saveCloudMeta();
  scheduleCloudPush();
}
function scheduleCloudPush() {
  if (!cloudConfigured()) return;
  clearTimeout(cloudPushTimer);
  cloudPushTimer = setTimeout(() => { cloudPush(false); }, 1500);
}
async function cloudPush(manual) {
  if (!cloudConfigured()) { if (manual) toast('请先在「云端同步」用炊事员密码登录'); return false; }
  if (cloudPushing) { cloudPushAgain = true; return false; }
  cloudPushing = true;
  try {
    setCloudState('syncing', '正在上传…');
    await cloudCall('push', { data: cloudPayload() }, { keepalive: true });
    cloudMeta.lastPushAt = Date.now();
    cloudMeta.localUpdatedAt = Math.max(cloudMeta.localUpdatedAt || 0, cloudMeta.lastPushAt);
    cloudMeta.remoteSummary = cloudSummaryOf(db);
    cloudMeta.remoteAt = cloudMeta.lastPushAt;
    saveCloudMeta();
    setCloudState('ok', '已上传 ' + fmtClock(Date.now()));
    if (cloudCfg.role === 'owner') cloudMaybeSnapshot(false).catch(() => {});
    if (manual) toast('已上传到云端');
    return true;
  } catch (e) {
    console.error(e);
    setCloudState('err', '上传失败：' + ((e && e.message) || e));
    if (manual) toast('云端上传失败：' + ((e && e.message) || '请检查网络'));
    return false;
  } finally {
    cloudPushing = false;
    if (cloudPushAgain) { cloudPushAgain = false; cloudMeta.localUpdatedAt = Date.now(); saveCloudMeta(); scheduleCloudPush(); }
  }
}
async function cloudPullRaw() {
  const j = await cloudCall('pull');
  if (!j || !j.data) return null;
  return { id: CLOUD_ROW_ID, data: j.data, updated_at: j.updated_at || bjISO() };
}
function applyCloudData(row) {
  cloudSuppress = true;
  try {
    const parsed = normalizeCloudPayload(row.data);
    applyData(parsed || row.data);
    ensureSettings();
    cloudMeta.localUpdatedAt = Date.parse(row.updated_at) || Date.now();
    cloudMeta.lastPullAt = Date.now();
    cloudMeta.remoteSummary = cloudSummaryOf(parsed || row.data);
    cloudMeta.remoteAt = Date.parse(row.updated_at) || cloudMeta.lastPullAt;
    saveCloudMeta();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch (e) {}
  } finally { cloudSuppress = false; }
}
async function cloudPull(manual) {
  if (!cloudConfigured()) { if (manual) toast('请先保存云端地址和密钥'); return false; }
  try {
    setCloudState('syncing', '正在拉取…');
    const row = await cloudPullRaw();
    if (!row || !isValidBackup(row.data)) { setCloudState('idle', '云端暂无数据'); if (manual) toast('云端还没有账本数据，先点「立即上传」'); return false; }
    if (manual && dbHasData() && !confirm('将用云端的数据替换本机当前数据，是否继续？')) return false;
    applyCloudData(row);
    render();
    setCloudState('ok', '已拉取 ' + fmtClock(Date.now()));
    if (manual) toast('已从云端拉取：' + cloudSummaryText(cloudSummaryOf(db)));
    return true;
  } catch (e) {
    console.error(e);
    setCloudState('err', '拉取失败：' + ((e && e.message) || e));
    if (manual) toast('云端拉取失败：' + ((e && e.message) || '请检查网络'));
    return false;
  }
}
/* ================= 云端历史记录（快照） =================
   每次上传成功后，顺手把这一份账本另存成一条历史快照（id 形如 h_20261222-231657），
   最多每 5 分钟存一条、保留最近 200 条；在「云端历史记录」里可以查看或恢复到任意一份。 */
const CLOUD_SNAP_INTERVAL = 5 * 60 * 1000;
const CLOUD_SNAP_KEEP = 200;
function cloudSnapshotId(ts) {
  const p = bjParts(ts);
  return 'h_' + p.y + pad(p.mo) + pad(p.d) + '-' + pad(p.hh) + pad(p.mi) + pad(p.ss);
}
function cloudSnapKey(payload) {
  return JSON.stringify({ c: payload.customers, d: payload.dishes, f: payload.flavors, o: payload.orders, e: payload.expenses || [], t: payload.trashOrders || [], p: payload.superPerms || {}, s: payload.settings });
}
async function cloudMaybeSnapshot(force) {
  if (!cloudConfigured() || cloudCfg.role !== 'owner') return;
  const now = Date.now();
  if (!force && cloudMeta.lastSnapAt && now - cloudMeta.lastSnapAt < CLOUD_SNAP_INTERVAL) return;
  const payload = cloudPayload();
  const key = cloudSnapKey(payload);
  if (!force && key === cloudMeta.lastSnapJson) { cloudMeta.lastSnapAt = now; saveCloudMeta(); return; }
  cloudMeta.lastSnapAt = now;
  cloudMeta.lastSnapJson = key;
  saveCloudMeta();
  try {
    await cloudCall('snapshot', { id: cloudSnapshotId(now), data: payload, updated_at: bjISO(now) }, { keepalive: true });
  } catch (e) { console.warn('云端历史快照写入失败', e); }
}
async function cloudFetchHistory() {
  const j = await cloudCall('history_list', { limit: CLOUD_SNAP_KEEP + 1 });
  return Array.isArray(j.rows) ? j.rows : [];
}
async function cloudGetSnapshot(id) {
  const j = await cloudCall('history_get', { id: id });
  return j && j.row ? j.row : null;
}
async function cloudPruneHistory() {
  try {
    await cloudCall('history_prune', { keep: CLOUD_SNAP_KEEP });
  } catch (e) { console.warn('清理旧历史快照失败', e); }
}
async function openCloudHistory() {
  if (!cloudConfigured()) { toast('请先开启云同步'); return; }
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="云端历史记录">
      <div class="modal-head"><h3>云端历史记录</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <p class="summary-hint">正在读取云端历史记录…</p>
    </div>
  </div>`;
  try {
    const rows = await cloudFetchHistory();
    rows.forEach((r) => { r.summary = cloudSummaryOf(r.data); delete r.data; });
    renderCloudHistoryModal(rows);
    if (rows.length > CLOUD_SNAP_KEEP) cloudPruneHistory();
  } catch (e) {
    console.error(e);
    closeModal();
    toast('读取云端历史记录失败：' + ((e && e.message) || '请检查网络'));
  }
}
function renderCloudHistoryModal(rows) {
  const list = rows.slice(0, CLOUD_SNAP_KEEP);
  const items = list.length
    ? `<div class="table-card" style="max-height:52vh;overflow:auto">${list.map((r) => {
        const sm = r.summary || {};
        const when = fmtDT(Date.parse(r.updated_at) || 0);
        const sub = [
          sm.orders != null ? '订单 ' + sm.orders + ' 笔' : '',
          sm.customers != null ? '顾客 ' + sm.customers + ' 位' : '',
          sm.dishes != null ? '菜品 ' + sm.dishes + ' 个' : '',
          sm.flavors != null ? '口味 ' + sm.flavors + ' 条' : ''
        ].filter(Boolean).join(' · ');
        return `<div class="row-item">
          <div class="row-main"><div class="row-title">${esc(when)}</div><div class="summary-hint">${esc(sub || '历史快照')}</div></div>
          <div class="row-actions">
            <button type="button" class="btn btn-ghost btn-sm" onclick="viewCloudSnapshot('${esc(r.id)}')">查看</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="restoreCloudSnapshot('${esc(r.id)}')">恢复</button>
          </div>
        </div>`;
      }).join('')}</div>`
    : `<div class="empty"><strong>云端还没有历史记录</strong>每次上传成功后会自动存一份快照（最多每 5 分钟一份），之后在这里就能看到。</div>`;
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal wide" role="dialog" aria-modal="true" aria-label="云端历史记录">
      <div class="modal-head"><h3>云端历史记录${list.length ? ' · 共 ' + list.length + ' 条' : ''}</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      ${items}
      <div class="modal-actions" style="margin-top:12px">
        <button type="button" class="btn btn-ghost" onclick="openCloudHistory()">刷新</button>
        <button type="button" class="btn btn-ghost" onclick="closeModal()">关闭</button>
      </div>
    </div>
  </div>`;
}
async function viewCloudSnapshot(id) {
  try {
    toast('正在读取…');
    const row = await cloudGetSnapshot(id);
    if (!row || !row.data) { toast('这条历史记录不存在'); return; }
    openSnapshotView(row);
  } catch (e) {
    console.error(e);
    toast('读取失败：' + ((e && e.message) || '请检查网络'));
  }
}
function openSnapshotView(row) {
  const d = normalizeCloudPayload(row.data) || {};
  const when = fmtDT(Date.parse(row.updated_at) || 0);
  const orders = (d.orders || []).slice().sort((a, b) => {
    const da = a.deliverAt || '', dbv = b.deliverAt || '';
    if (da && dbv && da !== dbv) return da < dbv ? -1 : 1;
    if (da && dbv) return String(a.customerName || '').localeCompare(String(b.customerName || ''), 'zh');
    return da ? -1 : (dbv ? 1 : 0);
  });
  const totalAmt = r2(orders.reduce((s, o) => s + (Number(o.total) || 0), 0));
  const rowsHtml = orders.length ? orders.map((o, i) => `<tr>
      <td class="num">${i + 1}</td>
      <td style="white-space:nowrap">${esc(o.deliverAt ? fmtShortWithWeek(o.deliverAt) : '—')}</td>
      <td class="cust">${esc(o.customerName || '—')}</td>
      <td class="items">${(o.items || []).map((it) => `${esc(itemLabel(it))} ×${it.qty}`).join('、') || '—'}</td>
      <td class="flav">${itemsFlavorText(o.items, o.remark) ? esc(itemsFlavorText(o.items, o.remark)) : '—'}</td>
      <td style="white-space:nowrap;text-align:right">${fmt(o.total)}</td>
      <td class="st ${o.status === 'paid' ? 'paid' : ''}">${o.status === 'paid' ? '已收' : '待收'}</td>
    </tr>`).join('') : `<tr><td colspan="7" style="text-align:center;color:#8b948d;padding:18px">这一份里没有订单</td></tr>`;
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal wide" role="dialog" aria-modal="true" aria-label="历史记录详情">
      <div class="modal-head"><h3>历史记录 · ${esc(when)}</h3>
        <div>
          <button type="button" class="btn btn-primary btn-sm" onclick="restoreCloudSnapshot('${esc(row.id)}')">恢复这一份</button>
          <button type="button" class="modal-close" onclick="openCloudHistory()">✕</button>
        </div>
      </div>
      <div class="data-status"><div>顾客 <strong>${(d.customers || []).length}</strong> 位　·　菜品 <strong>${(d.dishes || []).length}</strong> 个　·　口味 <strong>${(d.flavors || []).length}</strong> 条　·　订单 <strong>${orders.length}</strong> 笔　·　合计 <strong>${fmt(totalAmt)}</strong></div></div>
      <div style="max-height:52vh;overflow:auto">
        <table class="ds-table">
          <thead><tr><th class="num">#</th><th>配送时间</th><th>顾客</th><th>菜品明细</th><th>口味</th><th style="text-align:right">金额</th><th style="text-align:right">收款</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      <div class="modal-actions" style="margin-top:12px">
        <button type="button" class="btn btn-ghost" onclick="openCloudHistory()">返回历史列表</button>
        <button type="button" class="btn btn-ghost" onclick="closeModal()">关闭</button>
      </div>
    </div>
  </div>`;
}
async function restoreCloudSnapshot(id) {
  if (!confirm('确定用这条云端历史记录恢复吗？\n恢复会替换本机当前数据，并把云端当前数据也改成这一份（恢复前会先存一份快照，以防误操作）。')) return;
  try {
    toast('正在恢复…');
    const row = await cloudGetSnapshot(id);
    if (!row || !isValidBackup(row.data)) { toast('这条记录无法恢复'); return; }
    await cloudMaybeSnapshot(true);
    cloudSuppress = true;
    try {
      applyData(normalizeCloudPayload(row.data) || row.data);
      ensureSettings();
      cloudMeta.localUpdatedAt = Date.now();
      saveCloudMeta();
      try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch (e) {}
    } finally { cloudSuppress = false; }
    render();
    await cloudPush(true);
    toast('已恢复到 ' + fmtDT(Date.parse(row.updated_at) || 0) + ' 的版本');
  } catch (e) {
    console.error(e);
    toast('恢复失败：' + ((e && e.message) || '请检查网络'));
  }
}

async function cloudBootSync(silent) {
  if (!cloudConfigured() || cloudSyncing) return;
  cloudSyncing = true;
  try {
    if (!silent) setCloudState('syncing', '正在连接云端…');
    const row = await cloudPullRaw();
    if (!row || !isValidBackup(row.data)) {
      if (dbHasData()) await cloudPush(false);
      else setCloudState('idle', '已连接 · 云端暂无数据');
      return;
    }
    const remoteTs = Date.parse(row.updated_at) || 0;
    const localTs = cloudMeta.localUpdatedAt || 0;
    cloudMeta.remoteSummary = cloudSummaryOf(row.data);
    cloudMeta.remoteAt = remoteTs;
    saveCloudMeta();
    if (!dbHasData() || remoteTs > localTs + 1000) {
      applyCloudData(row);
      setCloudState('ok', '已拉取 ' + fmtClock(Date.now()));
      render();
      toast('已从云端同步最新数据');
    } else if (localTs > remoteTs + 1000) {
      await cloudPush(false);
    } else {
      setCloudState('ok', '已是最新');
    }
  } catch (e) {
    console.error(e);
    setCloudState('err', '连接云端失败：' + ((e && e.message) || e));
  } finally { cloudSyncing = false; }
}
async function cloudConnectSave() {
  const el = document.getElementById('cloudQuickPass');
  const pass = String(el ? el.value : cloudPassDraft || '').trim();
  if (!pass) { toast('请输入炊事员密码'); return; }
  cloudPassDraft = pass;
  cloudCfg = { url: CLOUD_QUICK.url, key: CLOUD_QUICK.key, token: pass, role: 'owner' };
  setCloudState('syncing', '正在验证密码…');
  render();
  try {
    const row = await cloudPullRaw();
    saveCloudCfg();
    cloudPassDraft = '';
    const hasLocal = dbHasData();
    if (!row || !isValidBackup(row.data)) {
      if (hasLocal) { const ok = await cloudPush(true); if (ok) toast('已连接云端，并上传了本机数据'); }
      else { setCloudState('ok', '已连接 · 云端暂无数据'); toast('已连接云端'); }
      render();
      return;
    }
    if (hasLocal) {
      const useCloud = confirm('云端已有账本数据。\n\n点「确定」＝ 用云端数据覆盖本机；\n点「取消」＝ 用本机数据上传，覆盖云端。');
      if (useCloud) { applyCloudData(row); setCloudState('ok', '已拉取 ' + fmtClock(Date.now())); render(); toast('已用云端数据覆盖本机'); }
      else await cloudPush(true);
    } else {
      applyCloudData(row); setCloudState('ok', '已拉取 ' + fmtClock(Date.now())); render(); toast('已拉取云端数据');
    }
  } catch (e) {
    console.error(e);
    cloudPassDraft = '';
    clearCloudCfg();
    setCloudState('err', '登录失败：密码不对或网络异常');
    render();
    toast('登录失败：' + ((e && e.message) || '密码不对或网络异常'));
  }
}
function cloudDisconnect() {
  if (!confirm('确定退出云端登录吗？云端数据会保留，本机账本不受影响。')) return;
  clearTimeout(cloudPushTimer);
  clearCloudCfg();
  cloudState = { status: 'idle', msg: '' };
  render();
  toast('已退出云端登录');
}
/* 炊事员密码登录：密码交给 Edge Function 验证，不在前端写死 */
async function cloudQuickConnect() {
  await cloudConnectSave();
}

function cloudSettingsHTML() {
  const on = cloudConfigured();
  const st = cloudState;
  if (!on) {
    return `
  <section class="panel" id="cloudSection" style="margin-top:16px">
    <div class="panel-title"><h2>云端同步</h2></div>
    <div class="quick-cred">
      <div class="field" style="margin-bottom:6px">
        <label>炊事员密码登录</label>
        <div class="quick-cred-row">
          <input id="cloudQuickPass" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(cloudPassDraft)}" placeholder="输入炊事员密码，连接新加坡节点" oninput="cloudPassDraft=this.value" onkeydown="if(event.key==='Enter'){event.preventDefault();cloudQuickConnect();}">
          <button type="button" class="btn btn-primary" onclick="cloudQuickConnect()">登录</button>
        </div>
      </div>
    </div>
    <div class="summary-hint" style="margin-top:6px"></div>
    ${st.status === 'err' ? `<div class="data-status warn" style="margin-top:12px">${esc(st.msg)}</div>` : ''}
  </section>`;
  }
  const statusTxt = st.msg || '已开启';
  const roleTxt = cloudCfg.role === 'owner' ? '炊事员' : (cloudCfg.role === 'super' ? 'super 账号' : '顾客');
  return `
  <section class="panel" id="cloudSection" style="margin-top:16px">
    <div class="panel-title"><h2>云端同步</h2></div>
    <div class="data-status ${st.status === 'err' ? 'warn' : 'ok'}">
      <div>云端节点：<strong>新加坡 · Edge Function 鉴权</strong>（${esc(roleTxt)}）</div>
      <div class="summary-hint" id="cloudStateHint" style="margin-top:4px">${esc(statusTxt)}</div>
      <div class="summary-hint">最近上传：${fmtDT(cloudMeta.lastPushAt)}　·　最近拉取：${fmtDT(cloudMeta.lastPullAt)}</div>
      ${cloudMeta.remoteSummary ? `<div class="summary-hint" id="cloudSummaryHint" style="margin-top:2px">云端账本：<strong>${esc(cloudSummaryText(cloudMeta.remoteSummary))}</strong>${cloudMeta.remoteAt ? `（${fmtDT(cloudMeta.remoteAt)} 更新）` : ''}</div>` : ''}
    </div>
    <div class="data-actions">
      <div class="data-row">
        <button type="button" class="btn btn-primary btn-block" onclick="cloudPush(true)">立即上传</button>
        <button type="button" class="btn btn-ghost btn-block" onclick="cloudPull(true)">立即拉取</button>
      </div>
      ${cloudCfg.role === 'owner' ? `<button type="button" class="btn btn-ghost btn-block" onclick="openCloudHistory()">云端历史记录（查看 / 恢复）</button>` : ''}
      <button type="button" class="btn btn-danger-ghost btn-block" onclick="cloudDisconnect()">退出云端登录</button>
    </div>
  </section>`;
}

/* IndexedDB 记住文件句柄（仅桌面 Chromium 用，失败不影响使用） */
function idbOpen() { // 定义函数 idb 打开
  return new Promise((resolve, reject) => { // 返回 新建 Promise((resolve, reject) …
    try { // 异常保护：尝试执行
      const r = indexedDB.open('myapplication20261225_fs', 1); // 定义常量 r，值为 打开
      r.onupgradeneeded = () => { try { r.result.createObjectStore('kv'); } catch (e) {} }; // 更新 r.onupgradeneeded：() => { try { r.result.创建Obje…
      r.onsuccess = () => resolve(r.result); // 更新 r.onsuccess：() => resolve(r.result)
      r.onerror = () => reject(r.error); // 更新 r.onerror：() => reject(r.error)
    } catch (e) { reject(e); } // 捕获异常，避免流程中断
  }); // 结束回调或链式调用
} // 结束当前代码块
async function idbSetHandle(h) { // 定义异步函数 idb 设置 Handle
  const d = await idbOpen(); // 定义常量 d，值为 idb 打开
  await new Promise((resolve, reject) => { // 等待异步操作 新建 Promise((resolve, reject) …
    const tx = d.transaction('kv', 'readwrite'); // 定义常量 tx，值为 transaction
    tx.objectStore('kv').put(h, 'dataFile'); // 调用 object Store
    tx.oncomplete = () => resolve(); // 更新 tx.oncomplete：() => resolve()
    tx.onerror = () => reject(tx.error); // 更新 tx.onerror：() => reject(tx.error)
  }); // 结束回调或链式调用
  try { d.close(); } catch (e) {} // 异常保护：尝试执行
} // 结束当前代码块
async function idbGetHandle() { // 定义异步函数 idb 获取 Handle
  const d = await idbOpen(); // 定义常量 d，值为 idb 打开
  const h = await new Promise((resolve, reject) => { // 定义常量 h（箭头函数）
    const tx = d.transaction('kv', 'readonly'); // 定义常量 tx，值为 transaction
    const rq = tx.objectStore('kv').get('dataFile'); // 定义常量 rq，值为 object Store
    rq.onsuccess = () => resolve(rq.result || null); // 更新 rq.onsuccess：() => resolve(rq.result || nu…
    rq.onerror = () => reject(rq.error); // 更新 rq.onerror：() => reject(rq.error)
  }); // 结束回调或链式调用
  try { d.close(); } catch (e) {} // 异常保护：尝试执行
  return h; // 返回 h
} // 结束当前代码块
async function idbDelHandle() { // 定义异步函数 idb Del Handle
  const d = await idbOpen(); // 定义常量 d，值为 idb 打开
  await new Promise((resolve) => { // 等待异步操作 新建 Promise((resolve) => {
    const tx = d.transaction('kv', 'readwrite'); // 定义常量 tx，值为 transaction
    tx.objectStore('kv').delete('dataFile'); // 调用 object Store
    tx.oncomplete = () => resolve(); // 更新 tx.oncomplete：() => resolve()
    tx.onerror = () => resolve(); // 更新 tx.onerror：() => resolve()
  }); // 结束回调或链式调用
  try { d.close(); } catch (e) {} // 异常保护：尝试执行
} // 结束当前代码块

async function migrateLegacyIdb() { // 迁移旧名称 IndexedDB 中保存的本地文件句柄
  if (typeof indexedDB === 'undefined') return;
  try {
    const oldName = atob('emhhbmdndWk=') + '_fs';
    const oldHandle = await new Promise((resolve) => {
      let done = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      try {
        const r = indexedDB.open(oldName, 1);
        r.onsuccess = () => {
          const d = r.result;
          try {
            if (!d.objectStoreNames.contains('kv')) { try { d.close(); } catch (e) {} try { indexedDB.deleteDatabase(oldName); } catch (e) {} finish(null); return; }
            const tx = d.transaction('kv', 'readonly');
            const rq = tx.objectStore('kv').get('dataFile');
            rq.onsuccess = () => { const h = rq.result || null; try { d.close(); } catch (e) {} finish(h); };
            rq.onerror = () => { try { d.close(); } catch (e) {} finish(null); };
          } catch (e) { try { d.close(); } catch (_) {} finish(null); }
        };
        r.onerror = () => finish(null);
        r.onupgradeneeded = () => {};
      } catch (e) { finish(null); }
    });
    if (oldHandle) {
      const cur = await idbGetHandle();
      if (!cur) await idbSetHandle(oldHandle);
    }
    try { indexedDB.deleteDatabase(oldName); } catch (e) {}
  } catch (e) {}
}
async function initFileBinding() { // 定义异步函数 初始化 文件 Binding
  try { await migrateLegacyIdb(); } catch (e) {}
  if (!fsaSupported()) { updateDataDot(); return; } // 如果 !fsaSupported 更新数据Dot 则执行
  try { // 异常保护：尝试执行
    const h = await idbGetHandle(); // 定义常量 h，值为 idb 获取 Handle
    if (h) { // 如果 h 存在 则执行
      fileHandle = h; // 更新 文件 Handle：h
      try { // 异常保护：尝试执行
        const p = (typeof h.queryPermission === 'function') ? await h.queryPermission({ mode: 'readwrite' }) : 'granted'; // 定义常量 p，值为 (typeof h.queryPermission ===…
        filePermGranted = (p === 'granted'); // 更新 文件 权限 Granted：(p === 'granted')
      } catch (e) { filePermGranted = false; } // 捕获异常，避免流程中断
    } // 结束当前代码块
  } catch (e) {} // 捕获异常，避免流程中断
  updateDataDot(); // 刷新数据保存指示点
} // 结束当前代码块

function scheduleFileWrite() { // 定义函数 schedule 文件 Write
  if (!fileHandle || !filePermGranted) return; // 如果 文件 Handle 不存在，或 文件 权限 Granted 不存在 则执行
  clearTimeout(fileWriteTimer); // 取消延迟执行
  fileWriteTimer = setTimeout(() => { writeDataFile(false); }, 250); // 延迟执行回调
} // 结束当前代码块

async function writeDataFile(manual) { // 定义异步函数 write 数据 文件
  if (!fileHandle) return false; // 如果 文件 Handle 不存在 则执行
  try { // 异常保护：尝试执行
    if (!filePermGranted) { // 如果 文件 权限 Granted 不存在 则执行
      const p = (typeof fileHandle.requestPermission === 'function') ? await fileHandle.requestPermission({ mode: 'readwrite' }) : 'denied'; // 定义常量 p，值为 (typeof 文件Handle.requestPermi…
      if (p !== 'granted') { if (manual) toast('未获得文件写入权限'); return false; } // 如果 p 不等于 'granted') { if (manual) toast('未获得文件写入权限' 则执行
      filePermGranted = true; // 更新 文件 权限 Granted：true
    } // 结束当前代码块
    const w = await fileHandle.createWritable(); // 定义常量 w，值为 创建 Writable
    const isLegacyJson = /\.json$/i.test(fileHandle.name || ''); // 定义常量 是否为 Legacy Json，值为 /\.json/i.test(文件Handle.名称 ||…
    await w.write(isLegacyJson ? JSON.stringify(exportPayload(), null, 2) : dataToCSV(exportPayload())); // 等待异步操作 write
    await w.close(); // 等待异步操作 关闭
    updateDataDot(); // 刷新数据保存指示点
    if (manual) toast('已写入本地文件：' + fileHandle.name); // 如果 manual 轻提示 '已写入本地文件：' + 文件Handle.… 则执行
    return true; // 返回 true
  } catch (e) { // 捕获异常，避免流程中断
    console.error(e); // 输出调试日志
    if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) { filePermGranted = false; updateDataDot(); } // 如果 e 存在，且 e.名称 === 'NotAllowedError'，或 e.name 等于 'Secu… 则执行
    if (manual) toast('写入本地文件失败：' + ((e && e.message) || '请重新授权')); // 如果 manual 轻提示 '写入本地文件失败：' + e，且 e.message，或 '请重新授权' 则执行
    return false; // 返回 false
  } // 结束当前代码块
} // 结束当前代码块

async function reconnectFile() { // 定义异步函数 reconnect 文件
  if (!fileHandle) return; // 如果 文件 Handle 不存在 则执行
  try { // 异常保护：尝试执行
    const p = (typeof fileHandle.requestPermission === 'function') ? await fileHandle.requestPermission({ mode: 'readwrite' }) : 'denied'; // 定义常量 p，值为 (typeof 文件Handle.requestPermi…
    filePermGranted = (p === 'granted'); // 更新 文件 权限 Granted：(p === 'granted')
    if (!filePermGranted) { toast('未获得文件写入权限'); return; } // 如果 !文件权限Granted 轻提示 '未获得文件写入权限' 则执行
    const ok = await writeDataFile(true); // 定义常量 ok，值为 write 数据 文件
    if (ok) { closeModal(); openDataModal(); } // 如果 ok 关闭弹窗 ; 打开数据弹窗 则执行
  } catch (e) { toast('重新授权失败，请重试'); } // 捕获异常，避免流程中断
} // 结束当前代码块

async function bindFileNew() { // 定义异步函数 绑定 文件 新建
  if (!fsaSupported()) { toast('当前浏览器不支持直接写入本地文件，请用导出备份'); return; } // 如果 !fsaSupported 轻提示 '当前浏览器不支持直接写入本地… 则执行
  try { // 异常保护：尝试执行
    const h = await window.showSaveFilePicker({ // 定义常量 h，值为 显示 保存 文件 Picker
      suggestedName: sanitizeFileName(appName()) + '-数据.csv', // 建议文件名跟随应用名称
      types: [{ description: '账本数据（CSV）', accept: { 'text/csv': ['.csv'] } }] // 属性 types：列表数据
    }); // 结束回调或链式调用
    fileHandle = h; // 更新 文件 Handle：h
    filePermGranted = true; // 更新 文件 权限 Granted：true
    try { await idbSetHandle(h); } catch (e) {} // 异常保护：尝试执行
    updateDataDot(); // 刷新数据保存指示点
    const ok = await writeDataFile(false); // 定义常量 ok，值为 write 数据 文件
    closeModal(); // 关闭当前弹窗
    openDataModal(); // 调用 打开 数据 弹窗
    toast(ok ? ('已绑定本地文件：' + h.name + '，之后修改会自动保存') : '已绑定文件，但首次写入失败，请重新授权保存'); // 调用 轻提示
  } catch (e) { // 捕获异常，避免流程中断
    if (e && e.name === 'AbortError') return; // 如果 e 存在，且 e.name 等于 AbortError 则执行
    console.error(e); // 输出调试日志
    toast('绑定失败：' + ((e && e.message) || '请重试')); // 提示用户：绑定失败：
  } // 结束当前代码块
} // 结束当前代码块

async function bindFileOpen() { // 定义异步函数 绑定 文件 打开
  if (!fsaSupported()) { toast('当前浏览器不支持直接读取本地文件，请用导入备份'); return; } // 如果 !fsaSupported 轻提示 '当前浏览器不支持直接读取本地… 则执行
  try { // 异常保护：尝试执行
    const arr = await window.showOpenFilePicker({ // 定义常量 arr，值为 显示 打开 文件 Picker
      multiple: false, // 属性 multiple：false
      types: [{ description: '账本数据（CSV）', accept: { 'text/csv': ['.csv'] } }, { description: '旧版 JSON 数据', accept: { 'application/json': ['.json'] } }] // 属性 types：列表数据
    }); // 结束回调或链式调用
    const h = arr && arr[0]; // 定义常量 h，值为 arr && arr[0]
    if (!h) return; // 如果 h 不存在 则执行
    const file = await h.getFile(); // 定义常量 文件，值为 获取 文件
    const text = await file.text(); // 定义常量 文本，值为 文本
    const parsed = parseDataFileText(text); // 定义常量 parsed，值为 解析 数据 文件 文本
    if (!isImportableData(parsed)) { toast('所选文件不是有效的账本数据文件（支持 Amazing! CSV 或旧版 JSON）'); return; } // 如果 !是否为Importable数据 parsed 轻提示 '所选文件… 则执行
    const hasData = db.orders.length || db.customers.length || db.dishes.length || db.flavors.length; // 定义常量 是否包含 数据，值为 db.订单列表.length || db.顾客列表.len…
    if (hasData && !confirm(`将载入数据文件「${h.name}」（${importScopeText(parsed)}），是否继续？`)) return; // 如果 是否包含 数据 存在，且 !确认 `将载入数据文件「 h.名称 」（ 导入Scope文本 p… 则执行
    let perm = (typeof h.queryPermission === 'function') ? await h.queryPermission({ mode: 'readwrite' }) : 'granted'; // 定义变量 权限，值为 (typeof h.queryPermission ===…
    if (perm !== 'granted') { // 如果 权限 不等于 granted 则执行
      perm = (typeof h.requestPermission === 'function') ? await h.requestPermission({ mode: 'readwrite' }) : 'denied'; // 更新 权限：(typeof h.requestPermission =…
    } // 结束当前代码块
    if (perm !== 'granted') { toast('未获得该文件的写入权限'); return; } // 如果 权限 不等于 'granted') { toast('未获得该文件的写入权限' 则执行
    applyImportedData(parsed); // 调用 应用 Imported 数据
    fileHandle = h; // 更新 文件 Handle：h
    filePermGranted = true; // 更新 文件 权限 Granted：true
    try { await idbSetHandle(h); } catch (e) {} // 异常保护：尝试执行
    updateDataDot(); // 刷新数据保存指示点
    save(); // 保存数据到本地并安排同步
    render(); // 重新渲染当前视图
    closeModal(); // 关闭当前弹窗
    toast('已打开数据文件：' + h.name + '，并接管自动保存'); // 提示用户：已打开数据文件：
  } catch (e) { // 捕获异常，避免流程中断
    if (e && e.name === 'AbortError') return; // 如果 e 存在，且 e.name 等于 AbortError 则执行
    console.error(e); // 输出调试日志
    toast('打开失败：' + ((e && e.message) || '请重试')); // 提示用户：打开失败：
  } // 结束当前代码块
} // 结束当前代码块

async function unbindFile() { // 定义异步函数 解绑 文件
  if (!confirm('确定解除本地文件绑定吗？浏览器缓存中的数据仍会保留。')) return; // 如果 !确认 '确定解除本地文件绑定吗？浏览器缓存中的数据仍会保留。' 则执行
  fileHandle = null; // 更新 文件 Handle：null
  filePermGranted = false; // 更新 文件 权限 Granted：false
  clearTimeout(fileWriteTimer); // 取消延迟执行
  try { await idbDelHandle(); } catch (e) {} // 异常保护：尝试执行
  updateDataDot(); // 刷新数据保存指示点
  closeModal(); // 关闭当前弹窗
  openDataModal(); // 调用 打开 数据 弹窗
  toast('已解除文件绑定'); // 提示用户：已解除文件绑定
} // 结束当前代码块

async function exportBackup() { // 定义异步函数 导出 Backup
  const payload = exportPayload(); // 定义常量 数据载荷，值为 导出 数据载荷
  payload.settings = db.settings || {}; // 更新 payload.settings：db.设置 || {}
  const blob = new Blob([dataToCSV(payload)], { type: 'text/csv;charset=utf-8' }); // 定义常量 文件块，值为 新建 文件块([数据ToCSV(数据载荷)], { typ…
  const fname = `Amazing!-数据_${dateKey(new Date())}.csv`; // 定义常量 fname，值为 `Amazing!-数据{日期键(新建 日期())}.CS…
  downloadBlob(blob, fname); // 调用 下载 文件块
  toast('已开始下载 CSV 数据表'); // 提示用户：已开始下载 CSV 数据表
} // 结束当前代码块

function triggerImport() { // 定义函数 trigger 导入
  const inp = document.getElementById('importFile'); // 定义常量 inp，值为 获取 id 为 importFile 的元素
  if (!inp) return; // 如果 inp 不存在 则执行
  inp.value = ''; // 更新输入框的值
  inp.click(); // 调用 click
} // 结束当前代码块

async function onImportFile(input) { // 定义异步函数 on 导入 文件
  const file = input && input.files && input.files[0]; // 定义常量 文件，值为 input && input.文件 && input.文件…
  if (!file) return; // 如果 文件 不存在 则执行
  try { // 异常保护：尝试执行
    const text = await file.text(); // 定义常量 文本，值为 文本
    const parsed = parseDataFileText(text); // 定义常量 parsed，值为 解析 数据 文件 文本
    if (!isImportableData(parsed)) { toast('所选文件不是有效的账本备份（支持 CSV 或 JSON）'); return; } // 如果 !是否为Importable数据 parsed 轻提示 '所选文件… 则执行
    const hasData = db.orders.length || db.customers.length || db.dishes.length || db.flavors.length; // 定义常量 是否包含 数据，值为 db.订单列表.length || db.顾客列表.len…
    if (hasData && !confirm(`${importScopeText(parsed)}，是否继续？`)) return; // 如果 是否包含 数据 存在，且 !确认 ` 导入Scope文本 parsed ，是否继续？` 则执行
    applyImportedData(parsed); // 调用 应用 Imported 数据
    save(); // 保存数据到本地并安排同步
    render(); // 重新渲染当前视图
    closeModal(); // 关闭当前弹窗
    toast(`已导入备份：${db.customers.length} 位顾客、${db.orders.length} 笔订单`); // 提示用户：已导入备份：${db.customers.leng…
  } catch (e) { // 捕获异常，避免流程中断
    console.error(e); // 输出调试日志
    toast('导入失败：文件格式不正确'); // 提示用户：导入失败：文件格式不正确
  } // 结束当前代码块
} // 结束当前代码块

/* 数据文件：以前在右上角的弹窗里，现在直接展开在「设置」页 */
function dataSettingsHTML() { // 定义函数 数据 设置 HTML
  const supported = fsaSupported(); // 定义常量 supported，值为 fsa Supported
  const bound = !!fileHandle; // 定义常量 bound，值为 !!文件Handle
  let status = ''; // 定义变量 状态，值为 
  if (!supported) { // 如果 supported 不存在 则执行
    status = `<div class="data-status warn"><strong>当前浏览器不支持直接读写本地文件</strong></div>`; // 更新 状态：`<div class="数据-状态 warn"><str…
  } else if (bound) { // 否则当 bound 存在 时执行
    /* 以下多行模板生成「数据 设置 HTML」的页面 HTML 结构 */
    status = `<div class="data-status ${filePermGranted ? 'ok' : 'warn'}">
      <div>${filePermGranted ? '已绑定本地文件并自动保存：' : '已绑定本地文件，需重新授权：'}<strong>${esc(fileHandle.name)}</strong></div>
      ${filePermGranted ? '' : `<div style="margin-top:8px"><button type="button" class="btn btn-primary btn-sm" onclick="reconnectFile()">重新授权并立即保存</button></div>`}
    </div>`;
  } else { // 否则执行以下分支
    status = `<div class="data-status"><div>尚未绑定本地数据文件</div></div>`; // 更新 状态：`<div class="数据-状态"><div>尚未绑定…
  } // 结束当前代码块
  /* 以下多行模板生成「数据 设置 HTML」的页面 HTML 结构 */
  return `
  <section class="panel" id="dataSection" style="margin-top:16px">
    <div class="panel-title"><h2>数据文件</h2></div>
    ${status}
    <div class="data-actions">
      ${supported ? `
        <button type="button" class="btn btn-primary btn-block" onclick="bindFileNew()">${bound ? '另存为新的数据文件' : '新建数据文件并绑定（自动保存）'}</button>
        <button type="button" class="btn btn-ghost btn-block" onclick="bindFileOpen()">打开已有数据文件并绑定</button>` : ''}
      <div class="data-row">
        <button type="button" class="btn btn-ghost btn-block" onclick="exportBackup()">导出备份 CSV</button>
        <button type="button" class="btn btn-ghost btn-block" onclick="triggerImport()">导入备份（CSV / JSON）</button>
      </div>
      <input type="file" id="importFile" accept=".csv,.json,text/csv,application/json" style="display:none" onchange="onImportFile(this)">
      ${bound && supported ? `<button type="button" class="btn btn-danger-ghost btn-block" onclick="unbindFile()">解除文件绑定</button>` : ''}
    </div>
  </section>`;
} // 结束当前代码块
/* 兼容旧调用：绑定/解绑文件后刷新设置页（数据文件已在设置页里直接展开） */
function openDataModal() { // 定义函数 打开 数据 弹窗
  if (ui.view === 'settings') render(); // 如果 ui.view 等于 'settings') render( 则执行
} // 结束当前代码块

