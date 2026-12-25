// @ts-nocheck
/* 订单管理（原掌柜账本）Supabase Edge Function：鉴权 + 多表云同步 + 飞书通知
   密钥（OWNER_PASS / TOKEN_SECRET / FEISHU_WEBHOOK）只放在 Supabase Secrets，不下发到前端。
   数据库业务表全部开启 RLS 并撤销匿名权限；顾客/炊事员的所有读写都经过这里校验后再调用 RPC。 */
const SB_URL = Deno.env.get('SUPABASE_URL') || 'https://ojdtlsqmloqynjbfsoie.supabase.co';
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SB_SERVICE_ROLE_KEY') || '';
const OWNER_PASS = Deno.env.get('OWNER_PASS') || '';
const TOKEN_SECRET = Deno.env.get('TOKEN_SECRET') || '';
const FEISHU_WEBHOOK = Deno.env.get('FEISHU_WEBHOOK') || '';
const DING_WEBHOOK = Deno.env.get('DING_WEBHOOK') || '';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-zg-token',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
};
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, CORS) });
}
function nowIso() { return new Date().toISOString(); }
function safeEq(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || !b || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function sbHeaders(extra) {
  return Object.assign({ apikey: SERVICE, Authorization: 'Bearer ' + SERVICE, 'Content-Type': 'application/json' }, extra || {});
}
function parseData(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  const t = String(raw).trim();
  if (!t) return null;
  if (t.charAt(0) === '{') { try { return JSON.parse(t); } catch (e) { return null; } }
  return null;
}
function cleanWebhookKeys(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const s = Object.assign({}, obj);
  ['feishuWebhook', 'dingWebhook', 'feishu_webhook', 'ding_webhook'].forEach((k) => { delete s[k]; });
  return s;
}
function scrubData(d) {
  if (d && typeof d === 'object' && d.settings) d.settings = cleanWebhookKeys(d.settings);
  return d;
}

/* ===== Supabase REST / RPC（service_role，只在服务器端使用） ===== */
async function sbGet(path) {
  const r = await fetch(SB_URL + '/rest/v1/' + path, { headers: sbHeaders() });
  const text = await r.text();
  if (!r.ok) throw new Error('DB read HTTP ' + r.status + ' ' + text.slice(0, 200));
  try { return JSON.parse(text); } catch (e) { return []; }
}
async function sbDelete(path) {
  const r = await fetch(SB_URL + '/rest/v1/' + path, { method: 'DELETE', headers: sbHeaders() });
  if (!r.ok) throw new Error('DB delete HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
async function rpc(name, args) {
  const r = await fetch(SB_URL + '/rest/v1/rpc/' + name, {
    method: 'POST', headers: sbHeaders(), body: JSON.stringify(args || {})
  });
  const text = await r.text();
  if (!r.ok) {
    let msg = text;
    try { const j = JSON.parse(text); msg = j.message || j.error || text; } catch (e) {}
    throw new Error(String(msg || ('RPC HTTP ' + r.status)).slice(0, 400));
  }
  if (!text) return null;
  try { return JSON.parse(text); } catch (e) { return text; }
}
async function loadLedger() {
  const data = await rpc('zg_load_ledger', {});
  if (!data || typeof data !== 'object' || !Array.isArray(data.orders)) throw new Error('数据库返回格式不对');
  return data;
}
async function metaUpdatedAt() {
  try {
    const rows = await sbGet('ledger_meta?id=eq.default&select=updated_at');
    if (Array.isArray(rows) && rows.length && rows[0].updated_at) return rows[0].updated_at;
  } catch (e) { console.warn('meta updated_at 读取失败', e); }
  return nowIso();
}

/* ===== 令牌（HMAC 签名） ===== */
function b64urlEncode(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function b64urlDecode(str) {
  const s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = s + '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const enc = new TextEncoder();
const dec = new TextDecoder();
async function hmacKey() {
  return crypto.subtle.importKey('raw', enc.encode(TOKEN_SECRET || 'missing-secret'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
async function signToken(claims) {
  const payload = b64urlEncode(enc.encode(JSON.stringify(claims)));
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(), enc.encode(payload)));
  return payload + '.' + b64urlEncode(sig);
}
async function verifyToken(token) {
  if (!token || !TOKEN_SECRET || String(token).indexOf('.') < 0) return null;
  const parts = String(token).split('.');
  if (parts.length !== 2) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(), b64urlDecode(parts[1]), enc.encode(parts[0]));
    if (!ok) return null;
    const c = JSON.parse(dec.decode(b64urlDecode(parts[0])));
    if (!c || !c.id || !c.exp || c.exp < Date.now()) return null;
    return c;
  } catch (e) { return null; }
}
async function authReq(req) {
  const token = String(req.headers.get('x-zg-token') || '').trim();
  if (token && OWNER_PASS && safeEq(token, OWNER_PASS)) return { role: 'owner', id: 'owner', name: '炊事员', super: false };
  const c = await verifyToken(token);
  if (c) return { role: c.super ? 'super' : 'customer', id: String(c.id), name: String(c.name || ''), super: !!c.super };
  return null;
}

/* ===== 顾客密码（拼音首字母 + 6） ===== */
const PY_INIT_BOUNDS = ['阿', '八', '擦', '搭', '鹅', '发', '嘎', '哈', '击', '咖', '拉', '妈', '拿', '噢', '趴', '七', '然', '撒', '他', '挖', '夕', '压', '扎'];
const PY_INIT_LETTERS = 'abcdefghjklmnopqrstwxyz';
const SUPER_ACCOUNTS = ['super1', 'super2', 'super3', 'super4', 'super5'];
function charInitial(ch) {
  const c = String(ch || '').charAt(0);
  if (!c) return '';
  if (/[a-zA-Z0-9]/.test(c)) return c.toLowerCase();
  const code = c.charCodeAt(0);
  if (code < 0x3400 || code > 0x9FFF) return '';
  for (let i = PY_INIT_BOUNDS.length - 1; i >= 0; i--) {
    try { if (c.localeCompare(PY_INIT_BOUNDS[i], 'zh-CN') >= 0) return PY_INIT_LETTERS[i]; } catch (e) {}
  }
  return '';
}
function nameInitials(name) { return Array.from(String(name || '')).map(charInitial).join(''); }
/* 顾客登录账号 / 密码：可由炊事员在「账号管理」里单独设置，未设置时沿用 姓名 / 拼音首字母+6 */
function customerAccount(c) {
  const a = String((c && c.account) || '').trim().toLowerCase();
  return a || String((c && c.name) || '').trim().toLowerCase();
}
function customerPwd(c) {
  const p = String((c && c.password) || '').trim().toLowerCase();
  return p || (nameInitials(c && c.name) + '6');
}
function superLoginName(st, slot) {
  const n = String((st && st['superName_' + slot]) || '').trim().toLowerCase();
  return n || slot;
}
function superSlotFromLogin(st, raw) {
  const r = String(raw || '').trim().toLowerCase();
  for (const slot of SUPER_ACCOUNTS) if (superLoginName(st, slot) === r) return slot;
  return '';
}
function normPwd(raw) {
  return String(raw || '').trim().toLowerCase()
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/\s+/g, '');
}

/* ===== 按身份裁剪数据 ===== */
function filterForAuth(data, auth) {
  if (!data || auth.role === 'owner') return data;
  const copy = JSON.parse(JSON.stringify(data));
  const st = (copy.settings && typeof copy.settings === 'object') ? copy.settings : {};
  copy.settings = cleanWebhookKeys(st);
  if (auth.role !== 'super') {
    Object.keys(copy.settings).forEach((k) => { if (k.indexOf('superName_') === 0) delete copy.settings[k]; });
  }
  const allCustomers = Array.isArray(copy.customers) ? copy.customers : [];
  const allOrders = Array.isArray(copy.orders) ? copy.orders : [];
  const allTrash = Array.isArray(copy.trashOrders) ? copy.trashOrders : [];
  if (auth.role === 'super') {
    const perms = (data.superPerms && typeof data.superPerms === 'object') ? data.superPerms : {};
    const allowed = Object.prototype.hasOwnProperty.call(perms, auth.id) ? (Array.isArray(perms[auth.id]) ? perms[auth.id] : []) : null;
    copy.customers = allCustomers.filter((c) => allowed === null || allowed.indexOf(c.id) >= 0);
    copy.orders = allOrders.filter((o) => String(o.orderBy || '').trim().toLowerCase() === auth.id);
    copy.trashOrders = allTrash.filter((o) => String(o.orderBy || '').trim().toLowerCase() === auth.id && o.cancelledBy === auth.id);
    copy.superPerms = {};
  } else {
    copy.customers = allCustomers.filter((c) => c.id === auth.id);
    if (!copy.customers.length) copy.customers.push({ id: auth.id, name: auth.name, phone: '', note: '' });
    copy.orders = allOrders.filter((o) => o.customerId === auth.id);
    copy.trashOrders = allTrash.filter((o) => o.customerId === auth.id && o.cancelledBy === auth.id);
    copy.superPerms = {};
  }
  copy.expenses = [];
  copy.customers = copy.customers.map((c) => { // 登录凭据只给主人，顾客和 super 不返回
    const x = Object.assign({}, c);
    delete x.account;
    delete x.password;
    return x;
  });
  return copy;
}

/* ===== 顾客/ super 推送：逐个订单走带权限校验的 RPC，不再整份覆盖 ===== */
function isSoftOrderError(e) {
  const m = String((e && e.message) || e || '');
  return /无权|已接单|已收款|订单不存在|请选择代点|不能直接修改|不能自己取消/.test(m);
}
async function applyCustomerPush(inc, auth) {
  const cur = await loadLedger();
  const exOrders = new Map((Array.isArray(cur.orders) ? cur.orders : []).map((o) => [String(o.id), o]));
  const trashSet = new Set((Array.isArray(cur.trashOrders) ? cur.trashOrders : []).map((o) => String(o.id)));
  const ownExisting = (o) => auth.super ? String(o.orderBy || '').trim().toLowerCase() === auth.id : o.customerId === auth.id;

  const incTrash = (Array.isArray(inc.trashOrders) ? inc.trashOrders : []).filter((o) => o && o.id);
  const cancelIds = new Set();
  for (const t of incTrash) {
    const id = String(t.id);
    const ex = exOrders.get(id);
    if (!ex || !ownExisting(ex) || trashSet.has(id)) continue;
    try {
      await rpc('zg_cancel_customer_order', {
        p_order_id: id, p_auth_id: auth.id, p_auth_name: auth.name,
        p_is_super: !!auth.super, p_at: t.cancelledAt || t.deletedAt || nowIso()
      });
      cancelIds.add(id);
      exOrders.delete(id);
      trashSet.add(id);
    } catch (e) { if (!isSoftOrderError(e)) throw e; }
  }

  const incOrders = (Array.isArray(inc.orders) ? inc.orders : []).filter((o) => o && o.id).filter((o) => {
    const ex = exOrders.get(String(o.id));
    if (ex) return ownExisting(ex);
    return auth.super ? true : o.customerId === auth.id;
  });

  for (const io of incOrders) {
    const id = String(io.id);
    if (cancelIds.has(id)) continue;
    const ex = exOrders.get(id);
    if (ex) {
      const inFb = Array.isArray(io.feedback) ? io.feedback : [];
      if (inFb.length) {
        const exFb = Array.isArray(ex.feedback) ? ex.feedback : [];
        const seen = new Set(exFb.map((f) => String((f && f.at) || '') + '|' + String((f && f.by) || '') + '|' + String((f && f.text) || '')));
        const fresh = [];
        for (const f of inFb) {
          if (!f || !f.text) continue;
          const text = String(f.text).slice(0, 520);
          const at = f.at || nowIso();
          const key = at + '|' + auth.id + '|' + text;
          if (seen.has(key)) continue;
          seen.add(key);
          fresh.push({ text, at, kind: f.kind === 'modify' ? 'modify' : '' });
        }
        if (fresh.length) {
          try {
            await rpc('zg_add_order_feedback', {
              p_order_id: id, p_auth_id: auth.id, p_auth_name: auth.name,
              p_is_super: !!auth.super, p_feedback: fresh
            });
          } catch (e) { if (!isSoftOrderError(e)) throw e; }
        }
      }
      if (ex.status === 'paid' || ex.acceptedAt) continue;
      try {
        await rpc('zg_customer_save_order', {
          p_order: io, p_auth_id: auth.id, p_auth_name: auth.name, p_is_super: !!auth.super
        });
      } catch (e) { if (!isSoftOrderError(e)) throw e; }
    } else {
      try {
        await rpc('zg_customer_save_order', {
          p_order: io, p_auth_id: auth.id, p_auth_name: auth.name, p_is_super: !!auth.super
        });
      } catch (e) { if (!isSoftOrderError(e)) throw e; }
    }
  }
}

/* ===== 通知 ===== */
async function sendNotify(text) {
  const msg = String(text || '').slice(0, 1500);
  if (FEISHU_WEBHOOK) {
    const r = await fetch(FEISHU_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ msg_type: 'text', content: { text: msg } }) });
    const j = await r.json().catch(() => ({}));
    return !!(r.ok && (j.code === 0 || j.StatusCode === 0));
  }
  if (DING_WEBHOOK) {
    const r = await fetch(DING_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ msgtype: 'text', text: { content: msg } }) });
    const j = await r.json().catch(() => ({}));
    return !!(r.ok && j.errcode === 0);
  }
  return false;
}

/* ===== 原始表导出（多表逐行导出） ===== */
async function collectRawRows() {
  const defs = [
    { t: 'customers', key: (r) => r.id },
    { t: 'dishes', key: (r) => r.id },
    { t: 'flavors', key: (r) => r.id },
    { t: 'orders', key: (r) => r.id },
    { t: 'order_items', key: (r) => (r.order_id || '') + '#' + (r.line_no == null ? '' : r.line_no) },
    { t: 'order_feedback', key: (r) => r.id },
    { t: 'expenses', key: (r) => r.id },
    { t: 'settings', key: (r) => r.key },
    { t: 'super_perms', key: (r) => r.super_id },
    { t: 'history_snapshots', key: (r) => r.id },
    { t: 'ledger_meta', key: (r) => r.id }
  ];
  const rows = [];
  for (const d of defs) {
    const list = await sbGet(d.t + '?select=*');
    if (!Array.isArray(list)) continue;
    for (const row of list) {
      rows.push({
        table: d.t,
        id: d.t + ':' + String(d.key(row) == null ? '' : d.key(row)),
        updated_at: row.updated_at || row.created_at || '',
        data: JSON.stringify(row)
      });
    }
  }
  return rows;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url);
  const action = String(url.searchParams.get('action') || '');
  let body = {};
  if (req.method === 'POST') {
    try { body = await req.json(); } catch (e) { body = {}; }
  }
  try {
    if (action === 'health') return json({ ok: true, hasOwner: !!OWNER_PASS, hasSecret: !!TOKEN_SECRET, hasFeishu: !!FEISHU_WEBHOOK, hasService: !!SERVICE, mode: 'multi-table' });

    /* 顾客登录：验证账号/密码，返回签名令牌 + 裁剪后的数据 */
    if (action === 'login') {
      const raw = normPwd(body.pwd || body.password || '');
      if (!raw) return json({ ok: false, error: '请输入密码' }, 400);
      const data = await loadLedger();
      const st = data.settings || {};
      const customers = Array.isArray(data.customers) ? data.customers : [];
      const acc = String(body.account || '').trim().toLowerCase();
      const superSlot = superSlotFromLogin(st, raw);
      const isTest = raw === 'test1';
      let cust = null;
      if (acc) {
        const superHit = SUPER_ACCOUNTS.find((slot) => slot === acc || superLoginName(st, slot) === acc);
        if (superHit && raw === superLoginName(st, superHit)) {
          cust = { id: superHit, name: superLoginName(st, superHit), super: true };
        } else if ((acc === 'test1' || acc === 'test01') && isTest) {
          const hit = customers.find((c) => c.name === 'test1');
          cust = { id: hit ? hit.id : 'test01', name: 'test1', super: false };
        } else {
          const hit = customers.find((c) => {
            const names = [customerAccount(c), String(c.name || '').trim().toLowerCase(), String(c.id || '').trim().toLowerCase(), nameInitials(c.name), customerPwd(c).replace(/[0-9]+$/, '')];
            return names.indexOf(acc) >= 0 && customerPwd(c) === raw;
          });
          if (hit) cust = { id: hit.id, name: hit.name, super: false };
        }
        if (!cust) return json({ ok: false, error: '链接里的账号和密码不匹配' }, 401);
      } else if (superSlot) {
        cust = { id: superSlot, name: superLoginName(st, superSlot), super: true };
      } else if (isTest) {
        const hit = customers.find((c) => c.name === 'test1');
        cust = { id: hit ? hit.id : 'test01', name: 'test1', super: false };
      } else {
        const hit = customers.find((c) => customerPwd(c) === raw);
        if (!hit) return json({ ok: false, error: '密码不对，请再试一次' }, 401);
        cust = { id: hit.id, name: hit.name, super: false };
      }
      const claims = { id: cust.id, name: cust.name, super: !!cust.super, exp: Date.now() + 30 * 24 * 3600 * 1000 };
      const token = await signToken(claims);
      const auth = { role: cust.super ? 'super' : 'customer', id: cust.id, name: cust.name, super: !!cust.super };
      return json({ ok: true, token, user: cust, data: filterForAuth(data, auth), updated_at: await metaUpdatedAt() });
    }

    const auth = await authReq(req);
    if (!auth) return json({ ok: false, error: '未授权，请重新登录' }, 401);

    if (action === 'pull') {
      const data = await loadLedger();
      return json({ ok: true, role: auth.role, data: filterForAuth(scrubData(data), auth), updated_at: await metaUpdatedAt() });
    }

    if (action === 'push') {
      const inc = body.data && typeof body.data === 'object' ? body.data : parseData(body.data);
      if (!inc || !Array.isArray(inc.orders)) return json({ ok: false, error: '数据格式不对' }, 400);
      let out;
      if (auth.role === 'owner') {
        const clean = scrubData(inc);
        out = await rpc('zg_apply_owner', { p_data: clean });
        if (!out || typeof out !== 'object') out = await loadLedger();
      } else {
        await applyCustomerPush(inc, auth);
        out = filterForAuth(await loadLedger(), auth);
      }
      return json({ ok: true, role: auth.role, data: out, updated_at: await metaUpdatedAt() });
    }

    if (action === 'snapshot') {
      if (auth.role !== 'owner') return json({ ok: false, error: '仅主人可存快照' }, 403);
      const id = String(body.id || '').trim();
      if (!/^h_[0-9\-]+$/.test(id)) return json({ ok: false, error: '快照 id 不对' }, 400);
      const data = body.data && typeof body.data === 'object' ? scrubData(body.data) : null;
      if (!data) return json({ ok: false, error: '快照数据不对' }, 400);
      await rpc('zg_write_snapshot', { p_id: id, p_data: data, p_updated_at: body.updated_at || nowIso() });
      return json({ ok: true });
    }

    if (action === 'raw_export') {
      if (auth.role !== 'owner') return json({ ok: false, error: '仅主人可导出原始表' }, 403);
      const rows = await collectRawRows();
      return json({ ok: true, rows });
    }
    if (action === 'history_list') {
      if (auth.role !== 'owner') return json({ ok: false, error: '仅主人可看历史' }, 403);
      const limit = Math.min(Math.max(Number(body.limit) || 201, 1), 500);
      const rows = await sbGet('history_snapshots?select=id,updated_at,data&order=updated_at.desc&limit=' + limit);
      return json({ ok: true, rows: Array.isArray(rows) ? rows : [] });
    }
    if (action === 'history_get') {
      if (auth.role !== 'owner') return json({ ok: false, error: '仅主人可看历史' }, 403);
      const id = String(body.id || '').trim();
      if (!id) return json({ ok: false, error: '缺少 id' }, 400);
      const rows = await sbGet('history_snapshots?id=eq.' + encodeURIComponent(id) + '&select=id,updated_at,data&limit=1');
      return json({ ok: true, row: (Array.isArray(rows) && rows.length) ? rows[0] : null });
    }
    if (action === 'history_prune') {
      if (auth.role !== 'owner') return json({ ok: false, error: '仅主人可清理历史' }, 403);
      const keep = Math.max(Number(body.keep) || 200, 1);
      const old = await sbGet('history_snapshots?select=id&order=updated_at.desc&offset=' + keep + '&limit=200');
      const ids = (Array.isArray(old) ? old : []).map((x) => x.id).filter(Boolean);
      if (ids.length) await sbDelete('history_snapshots?id=in.(' + ids.map(encodeURIComponent).join(',') + ')');
      return json({ ok: true });
    }

    if (action === 'notify') {
      const text = String(body.text || '').trim();
      if (!text) return json({ ok: false, error: '通知内容为空' }, 400);
      if (body.test && auth.role !== 'owner') return json({ ok: false, error: '仅主人可发测试' }, 403);
      const ok = await sendNotify(text);
      return json({ ok, error: ok ? '' : '通知发送失败（请检查服务器 Webhook 配置）' }, ok ? 200 : 502);
    }

    return json({ ok: false, error: '未知操作' }, 400);
  } catch (e) {
    console.error('myapplication20261225-api error', e);
    return json({ ok: false, error: String((e && e.message) || e) }, 500);
  }
});