/* 路由与渲染：render / goView / 导航监听 */
function render() { // 定义函数 渲染
  applyAppName(); // 应用名称跟随云端设置实时更新
  const app = document.getElementById('app'); // 定义常量 app，值为 获取 id 为 app 的元素
  const cs = currentCustSession(); // 定义常量 cs，值为 当前 顾客 Session
  /* 客户模式：只允许停留在点单页；刚打开还没拉到云端数据时先显示加载中 */
  if (custSession && !cs && !db.customers.length) { // 如果 顾客 Session 存在，且 cs 不存在，且 db.customers 为空 则执行
    document.body.classList.add('customer-mode'); // 添加元素样式类
    updateCustModeUI(null); // 调用 更新 顾客 Mode UI
    /* 以下多行模板生成页面 HTML 结构 */
    app.innerHTML = `
  <div class="page-head">
    <h1>点单<span class="cust-mode-tag">客户模式</span></h1>
  </div>
  <div class="panel"><div class="empty">正在加载菜单…请稍候，检查网络后可重试。</div></div>`;
    return; // 直接返回，结束当前函数
  } // 结束当前代码块
  if (cs) { // 如果 cs 存在 则执行
    if (ui.view !== 'orders') ui.view = 'order'; // 如果 ui.view 不等于 orders 则执行
    if (cs.super) { // 如果 cs.super 存在 则执行
      /* super 账号：代所有人点单，可多选被授权的顾客 */
      const allowed = superAllowedIds(cs.id); // 定义常量 allowed，值为 super 账号 Allowed ID 列表
      ui.form.custMulti = true; // 更新 ui.form.cust Multi：true
      ui.form.customerIds = (ui.form.customerIds || []).filter((id) => allowed.includes(id) && db.customers.some((c) => c.id === id)); // 按条件过滤数组
    } else { // 否则执行以下分支
      ui.form.custMulti = false; // 更新 ui.form.cust Multi：false
      ui.form.customerIds = [cs.id]; // 更新 ui.form.customer ID 列表：列表数据
    } // 结束当前代码块
    try { if (location.hash && location.hash !== '#' + ui.view) history.replaceState(null, '', '#' + ui.view); } catch (e) {} // 异常保护：尝试执行
  } // 结束当前代码块
  document.body.classList.toggle('customer-mode', !!cs); // 切换元素样式类
  updateCustModeUI(cs); // 调用 更新 顾客 Mode UI
  if (ui.view === 'dishes' || ui.view === 'customers' || ui.view === 'remarks' || ui.view === 'expense') { // 如果 ui.view 等于 dishes，或 ui.view 等于 customers，或 ui.view … 则执行
    ui.settingsSection = ui.view; // 更新 ui.settings Section：ui.视图
    ui.settingsSideCollapsed = (ui.view === 'dishes' || ui.view === 'expense'); // 更新 ui.settings Side Collapsed：(ui.视图 === '菜品列表' || ui.视图 ==…
    ui.settingsMobileOpen = ui.settingsSection; // 手机端直接展开对应分类
    ui.view = 'settings'; // 更新 ui.view：settings
    try { if (location.hash !== '#settings') history.replaceState(null, '', '#settings'); } catch (e) {} // 异常保护：尝试执行
  } // 结束当前代码块
  let html = ''; // 定义变量 HTML，值为 
  switch (ui.view) { // 按 ui.view 分支处理
    case 'order': html = viewOrder(); break; // 分支：order
    case 'orders': html = cs ? viewMyOrders() : viewOrders(); break; // 分支：'orders': html = cs ? view My Orders()
    case 'settle': html = viewSettle(); break; // 分支：settle
    case 'expense': html = viewExpense(); break; // 分支：expense
    case 'settings': html = viewSettings(); break; // 分支：settings
    case 'export': html = viewExport(); break; // 分支：export
    default: html = viewOrder(); // 默认分支
  } // 结束当前代码块
  app.innerHTML = html; // 更新元素内部 HTML
  $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.view === ui.view)); // 遍历数组逐项处理
  const sg = document.getElementById('settingsGear'); // 定义常量 sg，值为 获取 id 为 settingsGear 的元素
  if (sg) sg.classList.toggle('active', ui.view === 'settings'); // 如果 sg sg.class列表.切换 'active', ui.视图 … 则执行
  updateSyncBtn(); // 刷新同步按钮状态
} // 结束当前代码块

function goView(v) { // 定义函数 go 视图
  if (VIEWS.indexOf(v) < 0) v = 'order'; // 如果 视图 不包含 v 则执行
  ui.view = v; // 更新 ui.view：v
  ui.bulk = { kind: '', ids: [] }; // 更新 ui.bulk：对象数据
  closeModal(); // 关闭当前弹窗
  render(); // 重新渲染当前视图
  try { if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v); } catch (e) { try { location.hash = v; } catch (e2) {} } // 异常保护：尝试执行
  try { window.scrollTo(0, 0); } catch (e) {} // 异常保护：尝试执行
} // 结束当前代码块
/* 无论 hashchange 能不能用（某些离线打开环境不可靠），点导航都能切模块 */
document.addEventListener('click', (ev) => { // 注册事件监听器
  const t = ev.target; // 定义常量 t，值为 ev.target
  const a = (t && t.closest) ? t.closest('a[href]') : null; // 定义常量 a，值为 (t && t.closest) ? t.closest(…
  if (!a) return; // 如果 a 不存在 则执行
  const href = a.getAttribute('href') || ''; // 定义常量 href，值为 获取 Attribute
  if (href.charAt(0) !== '#') return; // 如果 href.charAt 0 !== '#' 则执行
  const v = href.slice(1); // 定义常量 v，值为 slice
  if (VIEWS.indexOf(v) < 0) return; // 如果 视图 不包含 v 则执行
  ev.preventDefault(); // 阻止浏览器默认行为
  goView(v); // 切换到指定视图
}); // 结束回调或链式调用
window.addEventListener('hashchange', () => { // 注册事件监听器
  ui.view = parseHash(); // 更新 ui.view：解析 Hash
  ui.bulk = { kind: '', ids: [] }; // 更新 ui.bulk：对象数据
  closeModal(); // 关闭当前弹窗
  render(); // 重新渲染当前视图
  window.scrollTo(0, 0); // 调用 scroll To
}); // 结束回调或链式调用
