/* super 账号管理、设置视图 */
/* ===== super 账号后台管理（必须登录云同步后才能管理） ===== */
/* ===== 账号管理：顾客账号（账号名称 / 密码）+ super 账号（必须登录云同步后才能管理） ===== */
/* 设置页只渲染当前端对应的布局，避免手机手风琴和桌面左右分栏同时生成重复输入框 ID */
let settingsLastMobileLayout = null;
function settingsIsMobileLayout() {
  try { return window.matchMedia('(max-width: 700px)').matches; } catch (e) { return window.innerWidth <= 700; }
}
function customerAccountRowHTML(c) { // 定义函数 顾客账号行 HTML
  const acc = customerLoginAccount(c); // 当前登录账号
  const pwd = customerLoginPassword(c); // 当前登录密码
  return `<div class="row-item acct-item">
    <div class="row-main">
      <div class="row-title">${esc(c.name)}</div>
      <div class="acct-fields">
        <label class="acct-field"><span>账号</span><input id="caAcc_${esc(c.id)}" type="text" value="${esc(acc)}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="30"></label>
        <label class="acct-field"><span>密码</span><input id="caPwd_${esc(c.id)}" type="text" value="${esc(pwd)}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="30"></label>
      </div>
    </div>
    <div class="row-actions"><button type="button" class="btn btn-primary btn-sm" onclick="saveCustomerAccount('${esc(c.id)}')">保存</button></div>
  </div>`;
} // 结束当前代码块
function saveCustomerAccount(cid) { // 定义函数 保存 顾客账号
  if (!cloudConfigured() || cloudCfg.role !== 'owner') { toast('请先用炊事员密码登录云端'); return; } // 仅云端登录的炊事员可以管理账号
  const c = db.customers.find((x) => x.id === cid); // 找到当前顾客
  if (!c) return; // 顾客不存在
  const accEl = document.getElementById('caAcc_' + cid); // 账号输入框
  const pwdEl = document.getElementById('caPwd_' + cid); // 密码输入框
  const acc = String(accEl ? accEl.value : '').trim().replace(/\s+/g, ''); // 账号名称（去掉空白）
  const pwd = String(pwdEl ? pwdEl.value : '').trim().toLowerCase(); // 密码（统一小写）
  if (!acc) { toast('请填写账号名称'); return; } // 账号不能为空
  if (acc.length > 30) { toast('账号名称最多 30 个字'); return; } // 账号长度限制
  if (!/^[a-z0-9]{4,30}$/.test(pwd)) { toast('密码只能用 4～30 位小写字母或数字'); return; } // 密码格式限制
  const lowAcc = acc.toLowerCase(); // 账号统一比较小写
  if (db.customers.some((o) => o.id !== cid && customerLoginAccount(o).toLowerCase() === lowAcc)) { toast('这个账号名称已被其他顾客使用'); return; } // 账号不能重复
  if (db.customers.some((o) => o.id !== cid && customerLoginPassword(o).toLowerCase() === pwd)) { toast('这个密码已被其他顾客使用，请换一个'); return; } // 密码不能重复
  if (superAllLoginNames().some((x) => x.name === pwd)) { toast('这个密码和某个 super 账号登录名重复，请换一个'); return; } // 不能和 super 登录名冲突
  if (pwd === 'test1') { toast('这个密码是保留测试密码，请换一个'); return; } // 保留测试密码不可用
  const defAcc = String(c.name || '').trim(); // 默认账号名称 = 姓名
  const defPwd = (nameInitials(c.name) + CUSTOMER_MODE_DIGIT).toLowerCase(); // 默认密码 = 拼音首字母+6
  if (acc === defAcc) delete c.account; else c.account = acc; // 和默认一致就不单独存覆盖值
  if (pwd === defPwd) delete c.password; else c.password = pwd; // 和默认一致就不单独存覆盖值
  save(); // 保存到本机并自动云同步
  render(); // 重新渲染设置页
  toast('已保存「' + (c.name || acc) + '」的账号和密码'); // 提示保存成功
} // 结束当前代码块
function superAdminHTML() { // 定义函数 账号管理 HTML
  const custRows = db.customers.map((c) => customerAccountRowHTML(c)).join(''); // 顾客账号列表
  const rows = SUPER_ACCOUNTS.map((sid) => { // 定义常量 行（箭头函数）
    const sum = superPermSummary(sid); // 定义常量 sum，值为 super 账号 权限 汇总
    const loginName = superLoginName(sid); // 定义常量 登录 名称，值为 super 账号 登录 名称
    return `<div class="row-item"><div class="row-main"><div class="row-title">${esc(loginName)}${loginName !== sid ? `<span class="summary-hint" style="font-weight:500"></span>` : ''}</div><div class="row-sub">可点单：${esc(sum.text)}</div></div><div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" onclick="openSuperRenameModal('${sid}')">改名</button><button type="button" class="btn btn-ghost btn-sm" onclick="openSuperPermModal('${sid}')">给谁点单</button></div></div>`; // 返回 super 账号行
  }).join(''); // 处理 }).join('');
  /* 以下多行模板生成「账号管理」的页面 HTML 结构 */
  return `<section class="panel" id="superSection" style="margin-bottom:16px">
    <div class="panel-title"><h2>账号管理</h2></div>
    <div class="summary-hint" style="margin-bottom:10px"></div>
    <div class="panel-title" style="margin-top:4px"><h3>顾客账号</h3></div>
    <div class="table-card">${custRows || '<div class="empty">还没有顾客</div>'}</div>
    <div class="panel-title" style="margin-top:18px"><h3>super 账号</h3></div>
    <div class="table-card">${rows}</div>
  </section>`;
} // 结束当前代码块
function openSuperRenameModal(slot) { // 定义函数 打开 super 账号 Rename 弹窗
  if (!cloudConfigured()) return; // 如果 !云端Configured 则执行
  const cur = superLoginName(slot); // 定义常量 cur，值为 super 账号 登录 名称
  /* 以下多行模板生成「打开 super 账号 Rename 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="修改 super 账号名称" style="max-width:420px">
      <div class="modal-head"><h3>修改 ${esc(slot)} 的登录名（密码）</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div class="field">
        <label>登录名（客户模式里输入它就能进入这个超级账号）</label>
        <input id="superRenameInput" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(cur)}" placeholder="2~20 位小写字母或数字">
      </div>
      <div class="summary-hint"></div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button>
        <button type="button" class="btn btn-primary" onclick="saveSuperRename('${slot}')">保存</button>
      </div>
    </div>
  </div>`;
} // 结束当前代码块
function saveSuperRename(slot) { // 定义函数 保存 super 账号 Rename
  if (!cloudConfigured()) return; // 如果 !云端Configured 则执行
  const inp = document.getElementById('superRenameInput'); // 定义常量 inp，值为 获取 id 为 superRenameInput 的元素
  let n = String(inp ? inp.value : '').trim().toLowerCase().replace(/\s+/g, ''); // 定义变量 n，值为 String
  if (!/^[a-z0-9]{2,20}$/.test(n)) { toast('登录名只能用 2～20 位小写字母或数字'); return; } // 如果 !/^[a-z0-9] 2,20 /.test n 轻提示 '登录… 则执行
  const clash = superAllLoginNames().find((x) => x.slot !== slot && x.name === n); // 定义常量 clash（箭头函数）
  if (clash) { toast('这个登录名已被其他 super 账号使用'); return; } // 如果 clash 轻提示 '这个登录名已被其他 super 账号 账号使… 则执行
  if (db.customers.some((c) => customerLoginPassword(c).toLowerCase() === n)) { toast('这个登录名和某位顾客的密码重复，请换一个'); return; } // 如果 db.顾客列表.some c => 名称Initials c.名称… 则执行
  const st = ensureSettings(); // 定义常量 st，值为 确保 设置
  if (n === slot) delete st['superName_' + slot]; else st['superName_' + slot] = n; // 如果 n 等于 slot 则执行
  save(); // 保存数据到本地并安排同步
  closeModal(); // 关闭当前弹窗
  render(); // 重新渲染当前视图
  toast(slot + ' 的登录名已改为 ' + n + '（自动同步云端）'); // 调用 轻提示
} // 结束当前代码块
let superPermDraft = null; // 定义变量 super 账号 权限 草稿，值为 null
function superPermBodyHTML() { // 定义函数 super 账号 权限 Body HTML
  const d = superPermDraft; if (!d) return ''; // 定义常量 d，值为 super 账号权限草稿; if (!d) return …
  const list = db.customers.map((c) => `<button type="button" class="cust-pill ${d.ids.includes(c.id) ? 'active' : ''}" onclick="superPermToggle('${c.id}')"><span class="avatar">${esc(initial(c.name))}</span><span>${esc(c.name)}</span></button>`).join(''); // 定义常量 列表（箭头函数）
  return `<div class="cust-list" style="margin:4px 0 12px">${list || '<div class="empty">还没有顾客</div>'}</div>`; // 返回 `<div class="顾客-列表" style="ma…
} // 结束当前代码块
function openSuperPermModal(sid) { // 定义函数 打开 super 账号 权限 弹窗
  if (!cloudConfigured()) { toast('请先登录云同步后再管理 super 账号'); return; } // 如果 !云端Configured 轻提示 '请先登录云同步后再管理 su… 则执行
  superPermDraft = { sid, ids: superPermSummary(sid).ids }; // 更新 super 账号 权限 草稿：对象数据
  /* 以下多行模板生成「打开 super 账号 权限 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="super 账号管理" style="max-width:520px">
      <div class="modal-head"><h3>${esc(sid)} 可以给谁点单</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div class="summary-hint" style="margin-bottom:8px"></div>
      <div id="superPermBody">${superPermBodyHTML()}</div>
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <button type="button" class="btn btn-ghost btn-sm" onclick="superPermAll(true)">全选</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="superPermAll(false)">全不选</button>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button>
        <button type="button" class="btn btn-primary" onclick="saveSuperPerm()">保存</button>
      </div>
    </div>
  </div>`;
} // 结束当前代码块
function superPermToggle(id) { if (!superPermDraft) return; const i = superPermDraft.ids.indexOf(id); if (i >= 0) superPermDraft.ids.splice(i, 1); else superPermDraft.ids.push(id); const el = document.getElementById('superPermBody'); if (el) el.innerHTML = superPermBodyHTML(); } // 定义函数 super 账号 权限 切换
function superPermAll(on) { if (!superPermDraft) return; superPermDraft.ids = on ? db.customers.map((c) => c.id) : []; const el = document.getElementById('superPermBody'); if (el) el.innerHTML = superPermBodyHTML(); } // 定义函数 super 账号 权限 全部
function saveSuperPerm() { // 定义函数 保存 super 账号 权限
  if (!superPermDraft) return; // 如果 super 账号 权限 草稿 不存在 则执行
  if (!cloudConfigured()) { toast('请先登录云同步后再管理 super 账号'); return; } // 如果 !云端Configured 轻提示 '请先登录云同步后再管理 su… 则执行
  const sid = superPermDraft.sid; // 定义常量 sid，值为 super 账号权限草稿.sid
  const ids = superPermDraft.ids.slice(); // 定义常量 ID 列表，值为 slice
  if (!db.superPerms || typeof db.superPerms !== 'object') db.superPerms = {}; // 如果 db.super 权限 不存在，或 db.super 权限 不是 object 类型 则执行
  if (db.customers.length && ids.length === db.customers.length) delete db.superPerms[sid]; else db.superPerms[sid] = ids; // 如果 db.customers 有数据，且 ids.length 等于 db.customers.length 则执行
  save(); // 保存数据到本地并安排同步
  closeModal(); // 关闭当前弹窗
  render(); // 重新渲染当前视图
  toast(sid + ' 的可点单顾客已保存并同步'); // 调用 轻提示
} // 结束当前代码块

function viewSettings() { // 定义函数 视图 设置
  const shopName = settingShowName('shop'); // 定义常量 商家 名称，值为 设置 显示 名称
  const selfName = settingShowName('self'); // 定义常量 self 名称，值为 设置 显示 名称
  const st = ensureSettings(); // 定义常量 st，值为 确保 设置
  /* 以下多行模板生成「视图 设置」的页面 HTML 结构 */
  const pairBool = (key, cur, onLabel, offLabel) => `
        <button type="button" class="dv-chip ${cur ? 'active' : ''}" onclick="setDocPref('${key}',true)">${onLabel}</button>
        <button type="button" class="dv-chip ${cur ? '' : 'active'}" onclick="setDocPref('${key}',false)">${offLabel}</button>`;
  const srow = (label, inner) => `<div class="setting-row" style="margin-bottom:10px"><div class="setting-label">${label}</div><div class="deliver-quick">${inner}</div></div>`; // 定义常量 srow（箭头函数）

  /* 以下多行模板生成「视图 设置」的页面 HTML 结构 */
  const appHTML = `
  <section class="panel" style="margin-bottom:16px">
    <div class="panel-title"><h2>应用名称</h2></div>
    ${srow('显示名称（最多 20 个字）', `<input id="appNameInput" type="text" maxlength="20" value="${esc(appName())}" placeholder="${esc(APP_NAME_DEFAULT)}" onkeydown="if(event.key==='Enter'){event.preventDefault();saveAppNameInput();}" style="flex:1;min-width:0;border:1px solid #e3dccb;border-radius:10px;padding:9px 11px;font-size:14px"><button type="button" class="btn btn-primary btn-sm" onclick="saveAppNameInput()">保存</button>`)}
    <div class="summary-hint"></div>
  </section>`;

  /* 以下多行模板生成「视图 设置」的页面 HTML 结构 */
  const receiptHTML = `
  <section class="panel" style="margin-bottom:16px">
    <div class="panel-title"><h2>收款单据字号</h2><button type="button" class="btn btn-ghost btn-sm" onclick="openPendingLivePreview()">实时预览</button></div>
    ${srow('字号（收款单 / 待收款单，默认标准原大小）', `
        <button type="button" class="dv-chip ${st.docFontSize === '14' ? 'active' : ''}" onclick="setDocPref('docFontSize','14')">标准（默认）</button>
        <button type="button" class="dv-chip ${st.docFontSize === '16' ? 'active' : ''}" onclick="setDocPref('docFontSize','16')">大</button>
        <button type="button" class="dv-chip ${st.docFontSize === '18' ? 'active' : ''}" onclick="setDocPref('docFontSize','18')">特大</button>
        <button type="button" class="dv-chip ${st.docFontSize === '20' ? 'active' : ''}" onclick="setDocPref('docFontSize','20')">超大</button>`)}
    ${srow('小费感谢语（收款单 / 收款回执）', `<input type="text" value="${esc(st.tipThanksText || '')}" placeholder="感谢您多给小费！" onchange="setDocPref('tipThanksText',this.value.trim())" style="width:100%;min-width:0;max-width:100%;box-sizing:border-box;border:1px solid #e3dccb;border-radius:10px;padding:9px 11px;font-size:14px">`)}
  </section>`;

  /* 以下多行模板生成「视图 设置」的页面 HTML 结构 */
  const sheetHTML = `
  <section class="panel" style="margin-bottom:16px">
    <div class="panel-title"><h2>点菜单纸张与字号</h2></div>
    ${srow('纸张大小', `
        <button type="button" class="dv-chip ${st.sheetOrient === 'portrait' ? 'active' : ''}" onclick="setDocPref('sheetOrient','portrait')">A4 竖版</button>
        <button type="button" class="dv-chip ${st.sheetOrient === 'landscape' ? 'active' : ''}" onclick="setDocPref('sheetOrient','landscape')">A4 横版</button>
        <button type="button" class="dv-chip ${st.sheetOrient === 'mobile' ? 'active' : ''}" onclick="setDocPref('sheetOrient','mobile')">手机大小</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="openSheetLivePreview()">实时预览</button>`)}
    ${srow('点菜单字号', `
        <button type="button" class="dv-chip ${st.sheetFontSize === '16' ? 'active' : ''}" onclick="setSheetFontSize(16)">标准</button>
        <button type="button" class="dv-chip ${st.sheetFontSize === '18' ? 'active' : ''}" onclick="setSheetFontSize(18)">大（默认）</button>
        <button type="button" class="dv-chip ${st.sheetFontSize === '20' ? 'active' : ''}" onclick="setSheetFontSize(20)">特大</button>
        <button type="button" class="dv-chip ${st.sheetFontSize === '22' ? 'active' : ''}" onclick="setSheetFontSize(22)">超大</button>`)}
    ${srow('显示口味', pairBool('sheetShowFlavor', st.sheetShowFlavor, '显示', '不显示'))}
    ${srow('是否要导出时间', `
        <button type="button" class="dv-chip ${st.showExportTime !== false ? 'active' : ''}" onclick="setDocPref('showExportTime',true)">要</button>
        <button type="button" class="dv-chip ${st.showExportTime === false ? 'active' : ''}" onclick="setDocPref('showExportTime',false)">不要</button>`)}
    ${srow('给商家的点菜单', `
        <button type="button" class="dv-chip ${shopName ? 'active' : ''}" onclick="setSettingShowName('shop',true)">带姓名</button>
        <button type="button" class="dv-chip ${shopName ? '' : 'active'}" onclick="setSettingShowName('shop',false)">不带姓名</button>`)}
    ${srow('自己留档的点菜单', `
        <button type="button" class="dv-chip ${selfName ? 'active' : ''}" onclick="setSettingShowName('self',true)">带姓名</button>
        <button type="button" class="dv-chip ${selfName ? '' : 'active'}" onclick="setSettingShowName('self',false)">不带姓名</button>`)}
  </section>`;

  /* 以下多行模板生成「视图 设置」的页面 HTML 结构 */
  const deliverHTML = `
  <section class="panel" style="margin-bottom:16px">
    <div class="panel-title"><h2>默认配送时间</h2></div>
    ${srow('默认配送时间', `<input type="time" value="${esc(st.defaultDeliverTime)}" onchange="setDocPref('defaultDeliverTime',this.value||'06:20')" style="border:1px solid #e3dccb;border-radius:10px;padding:7px 10px;font-size:15px;font-weight:700">`)}
  </section>`;

  /* 以下多行模板生成「视图 设置」的页面 HTML 结构 */
  const notifyHTML = `
  <section class="panel" style="margin-bottom:16px">
    <div class="panel-title"><h2>消息通知</h2></div>
    ${srow('飞书机器人 Webhook', `<span class="summary-hint" style="flex:1"></span><button type="button" class="btn btn-ghost btn-sm" onclick="testFeishuNotify()">发送测试</button>`)}
    <div class="summary-hint" style="margin-top:4px"></div>
  </section>`;

  /* 以下多行模板生成「视图 设置」的页面 HTML 结构 */
  const offlineHTML = `
  <section class="panel" style="margin-bottom:16px">
    <div class="panel-title"><h2>离线版</h2></div>
    ${srow('离线版压缩包（断网可用 · 含全部模块）', `<button type="button" class="btn btn-primary btn-sm" onclick="downloadOfflineHTML()">下载离线版 ZIP</button>`)}
  </section>`;

  const stripHead = (html) => String(html || '').replace(/^\s*<div class="page-head">[\s\S]*?<\/div>\s*/, ''); // 定义常量 strip Head（箭头函数）
  const sections = [ // 定义常量 sections 列表
    { key: 'receipt', label: '收款单据', html: receiptHTML }, // 处理 { 键: '收款单', label: '收款单据', HTML…
    { key: 'sheet', label: '点菜单', html: sheetHTML }, // 处理 { 键: '点菜单', label: '点菜单', HTML:…
    { key: 'deliver', label: '配送时间', html: deliverHTML }, // 处理 { 键: '配送', label: '配送时间', HTML:…
    { key: 'dishes', label: '菜品', html: stripHead(viewDishes()) }, // 处理 { 键: '菜品列表', label: '菜品', HTML:…
    { key: 'customers', label: '顾客', html: stripHead(viewCustomers()) }, // 处理 { 键: '顾客列表', label: '顾客', HTML:…
    { key: 'remarks', label: '口味', html: stripHead(viewRemarks()) }, // 处理 { 键: '口味备注', label: '口味', HTML:…
    { key: 'expense', label: '支出', html: stripHead(viewExpense()) }, // 处理 { 键: '支出', label: '支出', HTML: s…
    { key: 'notify', label: '消息通知', html: notifyHTML }, // 处理 { 键: '通知', label: '消息通知', HTML:…
    { key: 'data', label: '数据文件', html: dataSettingsHTML() }, // 处理 { 键: '数据', label: '数据文件', HTML:…
    { key: 'cloud', label: '云端同步', html: cloudSettingsHTML() } // 处理 { 键: '云端', label: '云端同步', HTML:…
  ]; // 处理 ];
  if (canEditAppName()) sections.unshift({ key: 'app', label: '应用名称', html: appHTML }); // 仅主人可编辑
  if (cloudConfigured()) sections.push({ key: 'super', label: '账号管理', html: superAdminHTML() }); // 账号管理（顾客账号 + super 账号）
  sections.push({ key: 'offline', label: '离线版', html: offlineHTML }); // 向数组追加元素
  sections.push({ key: 'format', label: '格式配置', html: formatConfigPanelHTML() }); // 向数组追加元素

  if (!sections.some((x) => x.key === ui.settingsSection)) ui.settingsSection = 'receipt'; // 如果 !sections.some x => x.键 === ui.设置… 则执行
  const cur = sections.find((x) => x.key === ui.settingsSection) || sections[0]; // 定义常量 cur（箭头函数）
  const isMobileSettings = settingsIsMobileLayout(); // 当前是否手机端布局
  settingsLastMobileLayout = isMobileSettings; // 记录当前布局，窗口尺寸跨断点时重绘
  const accordionHTML = isMobileSettings ? `
  <div class="settings-accordion">
    ${sections.map((x) => {
      const open = ui.settingsMobileOpen === x.key; // 手机端当前分类是否展开
      return `<section class="settings-acc-item${open ? ' open' : ''}">
        <button type="button" class="settings-acc-head" onclick="toggleSettingsAcc('${x.key}')" aria-expanded="${open ? 'true' : 'false'}">
          <span class="settings-acc-title">${x.label}</span>
          <span class="settings-acc-arrow">▾</span>
        </button>
        <div class="settings-acc-body">${open ? x.html : ''}</div>
      </section>`;
    }).join('')}
  </div>` : '';
  const desktopHTML = isMobileSettings ? '' : `
  <div class="dish-menu settings-menu">
    <div class="settings-side">
      <div class="dish-cat-list">
        ${sections.map((x) => `<button type="button" class="dish-cat-btn ${x.key === cur.key ? 'active' : ''}" onclick="setSettingsSection('${x.key}')"><span class="cat-name">${x.label}</span></button>`).join('')}
      </div>
    </div>
    <div class="dish-pane">${cur.html}</div>
  </div>`;
  /* 以下多行模板生成「视图 设置」的页面 HTML 结构 */
  return `
  <div class="page-head"><h1>设置</h1></div>
  ${accordionHTML}
  ${desktopHTML}`;
} // 结束当前代码块
window.addEventListener('resize', () => {
  const m = settingsIsMobileLayout();
  if (settingsLastMobileLayout !== null && settingsLastMobileLayout !== m) {
    settingsLastMobileLayout = m;
    if (ui.view === 'settings') render();
  }
});

function toggleSettingsAcc(key) { // 定义函数 手机端展开/收起设置分类
  ui.settingsMobileOpen = (ui.settingsMobileOpen === key) ? '' : key; // 点同一个收起，点别的展开
  ui.settingsSection = key; // 同步桌面端选中的分类
  render(); // 重新渲染当前视图
} // 结束当前代码块
function setSettingsSection(key) { // 定义函数 设置 设置 Section
  ui.settingsSection = key; // 更新 ui.settings Section：键
  ui.settingsMobileOpen = key; // 手机端也展开对应分类
  ui.settingsMenuOpen = false; // 更新 ui.settings Menu 打开：false
  render(); // 重新渲染当前视图
} // 结束当前代码块
function toggleSettingsPicker() { // 定义函数 切换 设置 Picker
  ui.settingsMenuOpen = !ui.settingsMenuOpen; // 更新 ui.settings Menu 打开：!ui.设置Menu打开
  render(); // 重新渲染当前视图
} // 结束当前代码块

function toggleSettingsSide() { // 定义函数 切换 设置 Side
  const curEl = document.querySelector('.settings-menu'); // 定义常量 cur El，值为 query Selector
  const next = !ui.settingsSideCollapsed; // 定义常量 next，值为 !ui.设置SideCollapsed
  if (curEl) curEl.classList.toggle('menu-collapsed', next); // 如果 curEl curEl.class列表.切换 'menu-coll… 则执行
  ui.settingsSideCollapsed = next; // 更新 ui.settings Side Collapsed：next
  setTimeout(() => render(), 290); // 重新渲染当前视图
} // 结束当前代码块

function viewRemarks() { // 定义函数 视图 口味备注
  const total = db.flavors.length; // 定义常量 合计，值为 db.口味列表.length
  const bulk = bulkOn('remarks'); // 定义常量 bulk，值为 bulk On
  const ids = bulkIds('remarks'); // 定义常量 ID 列表，值为 bulk ID 列表
  /* 以下多行模板生成「视图 口味备注」的页面 HTML 结构 */
  return `
  <div class="page-head"><h1>口味</h1>
  </div>
  <div class="manage-head">
    <div style="font-size:13.5px;color:#77837a">共 ${total} 条口味</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      ${total ? `<button type="button" class="btn ${bulk ? 'btn-primary' : 'btn-ghost'}" onclick="bulkToggleMode('remarks')">${bulk ? '退出批量' : '批量管理'}</button>` : ''}
      <button type="button" class="btn btn-primary" onclick="openRemarkForm()">＋ 添加口味</button>
    </div>
  </div>
  ${bulk ? bulkBarHTML('remarks', db.flavors.map((r) => r.id)) : ''}
  ${total
    ? `<div class="table-card">${db.flavors.map((r, idx) => `
        <div class="row-item ${bulk ? 'bulk-on' : ''} ${ids.includes(r.id) ? 'sel' : ''}">
          ${bulk ? `<input type="checkbox" class="bulk-check" ${ids.includes(r.id) ? 'checked' : ''} onchange="bulkToggleId('remarks','${r.id}')">` : ''}
          <div class="row-main"><div class="row-title" style="font-weight:500">${esc(r.text)}</div></div>
          <div class="row-actions">
            <button type="button" class="btn btn-ghost btn-sm move-btn" onclick="moveFlavor('${r.id}',-1)" aria-label="上移" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="btn btn-ghost btn-sm move-btn" onclick="moveFlavor('${r.id}',1)" aria-label="下移" ${idx === db.flavors.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="openRemarkForm('${r.id}')">编辑</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" onclick="deleteRemark('${r.id}')">删除</button>
          </div>
        </div>`).join('')}</div>`
    : `<div class="empty"><strong>还没有口味选项</strong>添加一些常见口味，如「辣」「不辣」「海鲜酱」「沙拉酱」，点单时直接点选。</div>`}`;
} // 结束当前代码块

function openRemarkForm(id) { // 定义函数 打开 备注 表单
  const r = id ? db.flavors.find((x) => x.id === id) : null; // 定义常量 r，值为 ID ? db.口味列表.find((x) => x.ID…
  openFormModal({ // 调用 打开 表单 弹窗
    title: r ? '编辑口味' : '添加口味', // 属性 标题：r ? '编辑口味' : '添加口味'
    fields: [{ key: 'text', label: '口味内容', placeholder: '如：辣 / 不辣 / 海鲜酱' }], // 属性 fields：列表数据
    values: r ? { text: r.text } : { text: '' }, // 属性 values：r ? { 文本: r.文本 } : { 文本: '' }
    onSubmit(out) { // 调用 on Submit
      const text = out.text.trim(); // 定义常量 文本，值为 trim
      if (!text) { toast('请填写口味内容'); return false; } // 如果 !文本 轻提示 '请填写口味内容' 则执行
      if (db.flavors.some((x) => x.text === text && (!r || x.id !== r.id))) { toast('这个口味已经存在'); return false; } // 如果 db.口味列表.some x => x.文本 === 文本，且 !r，或 x.id 不等于 r.id)… 则执行
      if (r) { // 如果 r 存在 则执行
        const old = r.text; // 定义常量 old，值为 r.文本
        r.text = text; // 更新 r.text：文本
        r.id = flavorIdFromText(text); // 口味 ID = f_ + 口味文本 SHA-256（改名后跟着重算）
        const ci = ui.form.chips.indexOf(old); // 定义常量 ci，值为 index Of
        if (ci >= 0) ui.form.chips[ci] = text; // 如果 ci 不小于 0 则执行
      } else { // 否则执行以下分支
        db.flavors.push({ id: flavorIdFromText(text), text }); // 口味 ID = f_ + 口味文本 SHA-256
      } // 结束当前代码块
      save(); // 保存数据到本地并安排同步
      render(); // 重新渲染当前视图
      toast(r ? '口味已更新' : '口味已添加'); // 调用 轻提示
      return true; // 返回 true
    } // 结束当前代码块
  }); // 结束回调或链式调用
} // 结束当前代码块

function moveFlavor(id, delta) { // 定义函数 移动 口味
  const list = db.flavors; // 定义常量 列表，值为 db.口味列表
  const i = list.findIndex((x) => x.id === id); // 定义常量 i（箭头函数）
  const j = i + delta; // 定义常量 j，值为 i + delta
  if (i < 0 || j < 0 || j >= list.length) return; // 如果 i 小于 0，或 j 小于 0，或 j 不小于 list.length 则执行
  const t = list[i]; list[i] = list[j]; list[j] = t; // 定义常量 t，值为 列表[i]; 列表[i] = 列表[j]; 列表[j] =…
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
} // 结束当前代码块

function deleteRemark(id) { // 定义函数 删除 备注
  const r = db.flavors.find((x) => x.id === id); // 定义常量 r（箭头函数）
  if (!r) return; // 如果 r 不存在 则执行
  if (!confirm(`确定删除口味「${r.text}」吗？`)) return; // 如果 !确认 `确定删除口味「 r.文本 」吗？` 则执行
  db.flavors = db.flavors.filter((x) => x.id !== id); // 按条件过滤数组
  const ci = ui.form.chips.indexOf(r.text); // 定义常量 ci，值为 index Of
  if (ci >= 0) ui.form.chips.splice(ci, 1); // 如果 ci 不小于 0) ui.form.chips.splice(ci, 1 则执行
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
  toast('口味已删除'); // 提示用户：口味已删除
} // 结束当前代码块

