/* 核心：数据层、工具函数、视图常量 */
/* =========================================================
   数据层
   ========================================================= */
const STORE_KEY = 'zhanggui_ledger_v1'; // 本地账本在 localStorage 中的存储键名
const APP_NAME_DEFAULT = '订单管理'; // 默认应用名称（可在设置里由炊事员修改）
const defaultDB = () => ({ customers: [], dishes: [], flavors: [], orders: [], expenses: [], trashOrders: [], superPerms: {}, settings: { showName: true } }); // 创建一份空白账本数据结构
let db = defaultDB(); // 定义全局账本数据，初始为空白结构
try { // 异常保护：尝试执行
  const raw = localStorage.getItem(STORE_KEY); // 读取本地保存的账本原始数据
  if (raw) { // 如果 raw 存在 则执行
    const parsed = JSON.parse(raw); // 把账本文本解析为数据对象
    db = Object.assign(defaultDB(), parsed || {}); // 更新 db：assign
    if (!Array.isArray(db.customers)) db.customers = []; // 如果 db.customers 不是数组 则执行
    if (!Array.isArray(db.dishes)) db.dishes = []; // 如果 db.dishes 不是数组 则执行
    if (!Array.isArray(db.flavors)) db.flavors = (parsed && Array.isArray(parsed.remarks)) ? parsed.remarks : []; // 如果 !Array.是否为Array db.口味列表 db.口味列表 =…，且 parsed.remarks… 则执行
    delete db.remarks; // 删除旧字段 db.remarks
    if (!Array.isArray(db.orders)) db.orders = []; // 如果 db.orders 不是数组 则执行
    if (!Array.isArray(db.expenses)) db.expenses = []; // 如果 db.expenses 不是数组 则执行
    if (!Array.isArray(db.trashOrders)) db.trashOrders = []; // 如果 db.trash 订单列表 不是数组 则执行
    if (!db.superPerms || typeof db.superPerms !== 'object' || Array.isArray(db.superPerms)) db.superPerms = {}; // 如果 db.super 权限 不存在，或 db.super 权限 不是 object 类型，或 db.sup… 则执行
    if (!db.settings || typeof db.settings !== 'object') db.settings = { showName: true }; // 如果 db.settings 不存在，或 db.settings 不是 object 类型 则执行
    if (typeof db.settings.showName !== 'boolean') db.settings.showName = true; // 如果 db.settings.show 名称 不是 boolean 类型 则执行
  } // 结束当前代码块
} catch (e) { db = defaultDB(); } // 捕获异常，避免流程中断

/* 点菜单是否显示顾客姓名：分「给商家」和「自己留档」两套设置
   默认：给商家不带姓名，自己留档带姓名 */
function ensureSettings() {
  if (!db.settings || typeof db.settings !== 'object') db.settings = {};
  const s = db.settings;
  if (typeof s.showNameShop !== 'boolean') {
    s.showNameShop = typeof s.showName === 'boolean' ? false : false;
  }
  if (typeof s.showNameSelf !== 'boolean') s.showNameSelf = true;
  delete s.showName;
  s.appName = String(s.appName || '').trim().slice(0, 20) || APP_NAME_DEFAULT;
  if (typeof s.sheetShowFlavor !== 'boolean') s.sheetShowFlavor = true;
  if (typeof s.showExportTime !== 'boolean') s.showExportTime = true;
  if (typeof s.drinkShops !== 'string') s.drinkShops = '';
  if (typeof s.tipThanksText !== 'string') s.tipThanksText = '';
  delete s.feishuWebhook;
  delete s.dingWebhook;
  if (typeof s.expenseShops !== 'string') s.expenseShops = '';
  if (typeof s.lastExpenseMethod !== 'string' || ['支付宝', '微信', '现金'].indexOf(s.lastExpenseMethod) < 0) s.lastExpenseMethod = '微信';
  if (typeof s.pendingShowFlavor !== 'boolean') s.pendingShowFlavor = false;
  if (typeof s.pendingShowOrderNo !== 'boolean') s.pendingShowOrderNo = false;
  if (typeof s.pendingShowAmount !== 'boolean') s.pendingShowAmount = false;
  s.docFontSize = ['14', '16', '18', '20'].indexOf(String(s.docFontSize)) >= 0 ? String(s.docFontSize) : '14';
  s.sheetFontSize = ['16', '18', '20', '22'].indexOf(String(s.sheetFontSize)) >= 0 ? String(s.sheetFontSize) : '18';
  s.sheetPaper = 'A4';
  s.sheetOrient = (s.sheetOrient === 'landscape' || s.sheetOrient === 'mobile') ? s.sheetOrient : 'portrait';
  s.defaultDeliverTime = /^\d{2}:\d{2}$/.test(String(s.defaultDeliverTime || '')) ? String(s.defaultDeliverTime) : DEFAULT_SEND_TIME;
  return s;
}
function appName() { // 当前应用名称（默认「订单管理」）
  const s = ensureSettings();
  return String(s.appName || '').trim() || APP_NAME_DEFAULT;
}
/* 应用名称只有云端已登录的炊事员（owner）可以改；其他端只读，但会同步云端最新名称 */
function canEditAppName() {
  if (typeof custSession !== 'undefined' && custSession) return false;
  return !!(typeof cloudCfg !== 'undefined' && cloudCfg && cloudCfg.token && cloudCfg.role === 'owner');
}
function applyAppName() {
  const name = appName();
  try { document.title = name; } catch (e) {}
  try {
    const meta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (meta) meta.setAttribute('content', name);
  } catch (e) {}
  try {
    const el = document.querySelector('.brand-word');
    if (el) el.textContent = name;
  } catch (e) {}
}
function setAppName(v) {
  if (!canEditAppName()) { toast('请先用炊事员密码登录云端后再修改应用名称'); return false; }
  const name = String(v || '').trim().slice(0, 20) || APP_NAME_DEFAULT;
  const s = ensureSettings();
  s.appName = name;
  save();
  applyAppName();
  render();
  toast('应用名称已改为「' + name + '」');
  return true;
}
function saveAppNameInput() {
  const el = document.getElementById('appNameInput');
  setAppName(el ? el.value : '');
}
function docFontPx() { return Number(ensureSettings().docFontSize) || 16; } // 定义函数 文档 字号 Px
function sheetFontPx() { return Number(ensureSettings().sheetFontSize) || 18; } // 定义函数 点菜单 字号 Px
function sheetPaperW() { // 定义函数 点菜单 纸张 W
  const o = ensureSettings().sheetOrient; // 定义常量 o，值为 确保 设置
  return o === 'landscape' ? 1123 : (o === 'mobile' ? 430 : 794); // 返回 o === 'landscape' ? 1123 : (o…
} // 结束当前代码块
function setSheetFontSize(v) { setDocPref('sheetFontSize', String(v)); } // 定义函数 设置 点菜单 字号 尺寸
function setDocPref(key, val) { // 定义函数 设置 文档 Pref
  const s = ensureSettings(); // 定义常量 s，值为 确保 设置
  s[key] = val; // 更新 s[key]：值
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
} // 结束当前代码块
function settingShowName(scope) { // 定义函数 设置 显示 名称
  const s = ensureSettings(); // 定义常量 s，值为 确保 设置
  return scope === 'shop' ? s.showNameShop !== false : s.showNameSelf !== false; // 返回 scope === '商家' ? s.显示名称商家 !==…
} // 结束当前代码块
function setSettingShowName(scope, v) { // 定义函数 设置 设置 显示 名称
  const s = ensureSettings(); // 定义常量 s，值为 确保 设置
  if (scope === 'shop') s.showNameShop = !!v; else s.showNameSelf = !!v; // 如果 scope 等于 shop 则执行
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
  toast(scope === 'shop' // 调用 轻提示
    ? (s.showNameShop ? '给商家的点菜单会带姓名' : '给商家的点菜单不带姓名') // 处理 ? (s.显示名称商家 ? '给商家的点菜单会带姓名' : '…
    : (s.showNameSelf ? '自己留档的点菜单会带姓名' : '自己留档的点菜单不带姓名')); // 处理 : (s.显示名称Self ? '自己留档的点菜单会带姓名' …
} // 结束当前代码块

function save() { // 定义函数 保存
  try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } // 异常保护：尝试执行
  catch (e) { toast('保存失败：当前浏览器无法使用本地存储'); } // 调用 catch
  scheduleFileWrite(); // 调用 schedule 文件 Write
  if (typeof onLocalSaved === 'function') onLocalSaved(); // 如果 typeof onLocalSaved === 'function… 则执行
} // 结束当前代码块

const ui = { // 定义常量 ui 对象
  view: 'order', // 属性 视图：order
  form: { customerIds: [], custMulti: false, cart: [], chips: [], note: '', dishSearch: '', category: '', deliverAt: '' }, // 属性 表单：对象数据
  ordersFilter: 'all', // 属性 订单列表 筛选：all
  ordersQuery: '', // 属性 订单列表 Query：
  ordersDate: '', // 属性 订单列表 日期：
  ordersView: 'card', // 属性 订单列表 视图：card
  weekOffset: 0, // 属性 周 Offset：数值 0
  settingsSection: 'receipt', // 属性 设置 Section：receipt
  settingsMenuOpen: false, // 属性 设置 Menu 打开：false
  settingsMobileOpen: '', // 属性 手机端设置当前展开的分类
  settingsSideCollapsed: false, // 属性 设置 Side Collapsed：false
  calMonth: null, // 属性 cal 月：null
  customRange: null, // 属性 custom 区间：null
  bulk: { kind: '', ids: [] } // 属性 bulk：对象数据
}; // 结束回调或链式调用

/* =========================================================
   工具函数
   ========================================================= */
const $ = (s, el = document) => el.querySelector(s); // 定义常量 $（箭头函数）
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s)); // 定义常量 $$（箭头函数）
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); // 定义常量 uid（箭头函数）
const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100; // 定义常量 r2（箭头函数）
const fmt = (n) => '¥' + r2(Number(n) || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); // 定义常量 格式化（箭头函数）
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); // 定义常量 esc（箭头函数）
const initial = (name) => { const t = String(name || '').trim(); return t ? t.charAt(0).toUpperCase() : '?'; }; // 定义常量 initial（箭头函数）
const dishLabel = (d) => (d && d.name ? d.name : ''); // 定义常量 菜品 Label（箭头函数）
/* 菜品明细文字：口味跟着每份菜走 → 「鸡柳卷饼（6元）（辣 · 海鲜酱）」 */
const itemLabel = (it) => (it && it.name ? (it.name + (it.remark ? '（' + it.remark + '）' : '')) : ''); // 定义常量 菜品条目 Label（箭头函数）
/* 整单口味汇总（用于弹窗、旧订单整单口味 remark 兼容） */
function itemsFlavorText(items, legacyRemark) { // 定义函数 菜品条目 口味 文本
  const parts = []; // 定义常量 parts 列表
  (items || []).forEach((it) => { const f = String(it.remark || '').trim(); if (f) parts.push(`${it.name}：${f}`); }); // 遍历数组逐项处理
  const legacy = legacyRemark ? String(legacyRemark).trim() : ''; // 定义常量 legacy，值为 legacy备注 ? String(legacy备注).t…
  if (legacy) parts.push(legacy); // 如果 legacy parts.推送 legacy 则执行
  return parts.join('；'); // 返回 join
} // 结束当前代码块
const pad = (n) => String(n).padStart(2, '0'); // 定义常量 pad（箭头函数）

/* ===== 时间统一按北京时间（UTC+8，东八区）记录、显示与导出 ===== */
const BJ_OFFSET_MS = 8 * 3600 * 1000; // 定义常量 BJ OFFSET MS，值为 数值 8 * 3600 * 100
function bjParts(d) { // 定义函数 bj Parts
  const t = (d instanceof Date) ? d.getTime() : (d === undefined || d === null ? Date.now() : new Date(d).getTime()); // 定义常量 t，值为 (d instanceof 日期) ? d.获取时间() …
  const b = new Date((isNaN(t) ? Date.now() : t) + BJ_OFFSET_MS); // 定义常量 b，值为 新建 日期((是否为NaN(t) ? 日期.now() :…
  return { y: b.getUTCFullYear(), mo: b.getUTCMonth() + 1, d: b.getUTCDate(), hh: b.getUTCHours(), mi: b.getUTCMinutes(), ss: b.getUTCSeconds(), ms: b.getUTCMilliseconds(), wd: b.getUTCDay() }; // 返回 对象数据
} // 结束当前代码块
/* 生成带 +08:00 时区的北京时间 ISO 字符串，记录用 */
function bjISO(d) { // 定义函数 bj ISO
  const p = bjParts(d === undefined ? new Date() : d); // 定义常量 p，值为 bj Parts
  return `${p.y}-${pad(p.mo)}-${pad(p.d)}T${pad(p.hh)}:${pad(p.mi)}:${pad(p.ss)}.${String(p.ms).padStart(3, '0')}+08:00`; // 返回 `{p.y}-{pad(p.mo)}-{pad(p.d)}…
} // 结束当前代码块
/* 把已有的时间字符串统一转成北京时间 +08:00；纯日期和配送时间（无时区的本地时间）原样保留 */
function bjISOfy(v) { // 定义函数 bj 是否为 Ofy
  if (v === null || v === undefined || v === '') return v; // 如果 v 等于 null，或 v 等于 undefined，或 v 等于 则执行
  const s = String(v); // 定义常量 s，值为 String
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; // 如果 /^\d 4 -\d 2 -\d 2 /.test s 则执行
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(s)) return s; // 如果 /^\d 4 -\d 2 -\d 2 T\d 2 :\d 2 /.…，或 /^\d 4 -\d 2 -… 则执行
  if (!/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) return v; // 如果 !/[zZ]|[+-]\d 2 :?\d 2 /.test s 则执行
  const d = new Date(s); // 定义常量 d，值为 新建 日期(s)
  if (isNaN(d.getTime())) return v; // 如果 是否为NaN d.获取时间 则执行
  return bjISO(d); // 返回 bj ISO
} // 结束当前代码块
function bjFeedbackJSON(fb) { // 定义函数 bj 反馈 JSON
  if (!Array.isArray(fb) || !fb.length) return ''; // 如果 fb 不是数组，或 fb 为空 则执行
  return JSON.stringify(fb.map((f) => Object.assign({}, f, f && f.at ? { at: bjISOfy(f.at) } : {}))); // 返回 转成 JSON 字符串
} // 结束当前代码块
/* 导出 JSON 时递归把带时区的时间戳统一成北京时间 +08:00 */
function bjNormalizeTimestamps(obj) { // 定义函数 bj Normalize Timestamps
  const KEYS = { createdAt: 1, paidAt: 1, acceptedAt: 1, ownerEditedAt: 1, deletedAt: 1, updatedAt: 1, exportedAt: 1, at: 1 }; // 定义常量 KEYS 对象
  if (Array.isArray(obj)) return obj.map(bjNormalizeTimestamps); // 如果 Array.是否为Array obj return obj.map… 则执行
  if (obj && typeof obj === 'object') { // 如果 obj 存在，且 obj 是 object 类型 则执行
    const out = {}; // 定义常量 out 对象
    Object.keys(obj).forEach((k) => { // 遍历数组逐项处理
      const v = obj[k]; // 定义常量 v，值为 obj[k]
      out[k] = (KEYS[k] && typeof v === 'string') ? bjISOfy(v) : bjNormalizeTimestamps(v); // 更新 out[k]：(KEYS[k] && typeof v === 'str…
    }); // 结束回调或链式调用
    return out; // 返回 out
  } // 结束当前代码块
  return obj; // 返回 obj
} // 结束当前代码块
function dateKey(d) { const p = bjParts(d === undefined ? new Date() : d); return p.y + '-' + pad(p.mo) + '-' + pad(p.d); } // 定义函数 日期 键
/* 纯日期统一用「北京时间当天中午」的 Date 表示，避免设备时区影响 */
function parseKey(k) { const p = String(k).split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2], 4)); } // 定义函数 解析 键
function fmtDateTime(iso) { // 定义函数 格式化 日期 时间
  const p = bjParts(iso); // 定义常量 p，值为 bj Parts
  return p.mo + '月' + p.d + '日 ' + pad(p.hh) + ':' + pad(p.mi); // 返回 p.mo + '月' + p.d + '日 ' + pad…
} // 结束当前代码块
function weekCN(d) { return '周' + ['日', '一', '二', '三', '四', '五', '六'][bjParts(d).wd]; } // 定义函数 周 CN
/* 单据用：M-D 周X HH:MM（无时区的配送时间按北京时间墙上时间直接用） */
function fmtShortWithWeek(date) { // 定义函数 格式化 Short With 周
  if (typeof date === 'string') { // 如果 日期 是 string 类型 则执行
    const m = date.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/); // 定义常量 m，值为 match
    if (m && (m[4] === undefined || !/[zZ]|[+-]\d{2}:?\d{2}$/.test(date))) { // 如果 m 存在，且 m[4] === undefined，或 !/[zZ]|[+-]\d 2 :?\d 2 … 则执行
      const bp = bjParts(parseKey(`${m[1]}-${m[2]}-${m[3]}`)); // 定义常量 bp，值为 bj Parts
      return `${bp.mo}-${pad(bp.d)} 周${'日一二三四五六'[bp.wd]} ${pad(Number(m[4] || 0))}:${pad(Number(m[5] || 0))}`; // 返回 `{bp.mo}-{pad(bp.d)} 周{'日一二三四…
    } // 结束当前代码块
  } // 结束当前代码块
  const p = bjParts(date); // 定义常量 p，值为 bj Parts
  return `${p.mo}-${pad(p.d)} 周${'日一二三四五六'[p.wd]} ${pad(p.hh)}:${pad(p.mi)}`; // 返回 `{p.mo}-{pad(p.d)} 周{'日一二三四五六…
} // 结束当前代码块
function mondayOf(date) { // 定义函数 monday Of
  const p = bjParts(date); // 定义常量 p，值为 bj Parts
  const dow = (p.wd + 6) % 7; // 定义常量 dow，值为 (p.wd + 6) % 7
  return new Date(Date.UTC(p.y, p.mo - 1, p.d - dow, 4)); // 返回 新建 日期(日期.UTC(p.y, p.mo - 1, p…
} // 结束当前代码块
function addDays(d, n) { // 定义函数 添加 Days
  const p = String(dateKey(d)).split('-').map(Number); // 定义常量 p，值为 String
  return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n, 4)); // 返回 新建 日期(日期.UTC(p[0], p[1] - 1, …
} // 结束当前代码块
function inRange(key, range) { return key >= range.start && key <= range.end; } // 定义函数 in 区间
function sanitizeFileName(s) { return String(s).replace(/[\\/:*?"<>|]/g, '_'); }

let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/* =========================================================
   路由与渲染
   ========================================================= */
const VIEWS = ['order', 'orders', 'settle', 'expense', 'dishes', 'customers', 'remarks', 'settings', 'export'];
function parseHash() { const h = (location.hash || '#order').slice(1); return VIEWS.includes(h) ? h : 'order'; }
