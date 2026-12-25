/* 点单视图、飞书/钉钉通知 */
/* =========================================================
   视图：点单
   ========================================================= */
function viewOrder() { // 定义函数 视图 订单
  const f = ui.form; // 定义常量 f，值为 ui.表单
  const cs = currentCustSession(); // 定义常量 cs，值为 当前 顾客 Session
  // 清理已不存在的菜品
  if (!Array.isArray(f.cart)) f.cart = []; // 如果 f.cart 不是数组 则执行
  f.cart = f.cart.filter((l) => l && db.dishes.some((d) => d.id === l.dishId)); // 按条件过滤数组
  if (!Array.isArray(f.customerIds)) f.customerIds = []; // 如果 f.customer ID 列表 不是数组 则执行
  f.customerIds = f.customerIds.filter((id) => !!custByIdLoose(id)); // 按条件过滤数组

  const hasCustomers = db.customers.length > 0; // 定义常量 是否包含 顾客列表，值为 db.顾客列表.length > 0
  const hasDishes = db.dishes.length > 0; // 定义常量 是否包含 菜品列表，值为 db.菜品列表.length > 0
  const showSample = !hasCustomers && !hasDishes && db.orders.length === 0 && db.flavors.length === 0; // 定义常量 显示 示例，值为 !是否包含顾客列表 && !是否包含菜品列表 && db.…
  if (!f.deliverAt) f.deliverAt = defaultDeliverAt(); // 如果 !f.配送At f.配送At = default配送At 则执行
  const dAt = f.deliverAt; // 定义常量 d At，值为 f.配送At

  const editingOrder = editingOrderId ? db.orders.find((o) => o.id === editingOrderId) : null; // 定义常量 editing 订单，值为 editing订单ID ? db.订单列表.find((o…
  /* 以下多行模板生成「视图 订单」的页面 HTML 结构 */
  return `
  <div class="page-head">
    <h1>点单${cs ? '<span class="cust-mode-tag">客户模式</span>' : ''}</h1>
  </div>
  ${editingOrder ? `<div class="edit-order-banner"><span>${cs ? '正在修改订单 #' + esc(editingOrder.orderNo || '') + '（炊事员接单前都可以改）' : '炊事员正在修改订单 #' + esc(editingOrder.orderNo || '') + '（保存后客户会看到修改提示）'}</span><button type="button" class="btn btn-ghost btn-sm" onclick="cancelEditOrder()">取消修改</button></div>` : ''}
  <div class="order-layout">
    <div class="order-main">
      <section class="panel deliver-panel">
        <div class="panel-title">
          <h2><span class="step-no">1</span>配送时间</h2>
        </div>
        <div class="deliver-row">
          <div class="deliver-quick">
            <button type="button" class="dv-chip ${isShiftDay(dAt, 1) ? 'active' : ''}" onclick="shiftDeliverDay(1)">明天</button>
            <button type="button" class="dv-chip ${isShiftDay(dAt, 2) ? 'active' : ''}" onclick="shiftDeliverDay(2)">后天</button>
            ${(() => { const dk = String(dAt).split('T')[0]; const custom = !isShiftDay(dAt, 1) && !isShiftDay(dAt, 2); const cd = bjParts(parseKey(dk)); return `<button type="button" class="dv-chip ${custom ? 'active' : ''}" onclick="openDeliverCalendar()">${custom ? `自选：${cd.mo}月${cd.d}日` : '自选日期'}</button>`; })()}
          </div>
          <label class="deliver-time">送出时间
            <input type="time" value="${esc((dAt.split('T')[1] || DEFAULT_SEND_TIME).slice(0, 5))}" onchange="setDeliverTime(this.value)">
          </label>
        </div>
        <div class="summary-hint" style="margin-top:9px">当前配送：<strong style="color:#175543">${esc(deliverText(dAt))}</strong></div>
      </section>

      <section class="panel">
        <div class="panel-title">
          <h2><span class="step-no">2</span>${cs ? (cs.super ? '给谁点单' + (f.customerIds.length ? `<span class="bill-count">已选 ${f.customerIds.length} 位</span>` : '') : '下单人') : '选择顾客' + (f.custMulti ? '<span class="bill-count">多选中</span>' : '')}</h2>
          ${cs ? `<button type="button" class="btn btn-ghost btn-sm" onclick="openMyOrdersModal()">我的订单 ›</button>` : `<div style="display:flex;align-items:center;gap:10px">
            <button type="button" class="btn ${f.custMulti ? 'btn-primary' : 'btn-ghost'} btn-sm" onclick="toggleCustMulti()">${f.custMulti ? '✓ 多选中（点击关闭）' : '多选'}</button>
            <a class="link" href="#customers">管理顾客 →</a>
          </div>`}
        </div>
        ${cs && cs.super
          ? (() => {
              if (editingOrderId) {
                const c = db.customers.find((x) => x.id === f.customerIds[0]);
                return `<div class="cust-list"><span class="cust-locked"><span class="avatar">${esc(initial(c ? c.name : ''))}</span><span>${esc(c ? c.name : '')}</span></span></div><div class="summary-hint" style="margin-top:8px">正在修改订单：只能改这一单的顾客；想改别人的单请先取消修改。</div>`;
              }
              const allowed = superAllowedCustomers(cs.id);
              if (!allowed.length) return `<div class="empty"><strong>暂时没有可点单的顾客</strong>请让老板在后台（登录云同步后的设置页）给 ${esc(cs.name)} 开通可点单的顾客。</div>`;
              return `<div class="cust-list">${allowed.map((c) => `
              <button type="button" class="cust-pill ${f.customerIds.includes(c.id) ? 'active' : ''}" onclick="selectCustomer('${c.id}')">
                <span class="avatar">${esc(initial(c.name))}</span><span>${esc(c.name)}</span>
              </button>`).join('')}</div>
              <div class="summary-hint" style="margin-top:8px">可以多选，给几个人一起点；订单会分别记到他们名下。</div>`;
            })()
          : cs
          ? `<div class="cust-list"><span class="cust-locked"><span class="avatar">${esc(initial(cs.name))}</span><span>${esc(cs.name)}</span></span></div>`
          : editingOrder
          ? (() => { const c = db.customers.find((x) => x.id === editingOrder.customerId); return `<div class="cust-list"><span class="cust-locked"><span class="avatar">${esc(initial(c ? c.name : ''))}</span><span>${esc(c ? c.name : '')}</span></span></div><div class="summary-hint" style="margin-top:8px">正在修改这一单：顾客已锁定。</div>`; })()
          : (hasCustomers
          ? `<div class="cust-list">${db.customers.map((c) => `
              <button type="button" class="cust-pill ${f.customerIds.includes(c.id) ? 'active' : ''}" onclick="selectCustomer('${c.id}')">
                <span class="avatar">${esc(initial(c.name))}</span><span>${esc(c.name)}</span>${(() => { const dc = todayDishCount(c.id); return `<span class="today-dot ${dc > 0 ? 'on' : 'off'}" title="今天已点 ${dc} 份菜品" aria-label="今天已点 ${dc} 份菜品">${dc}</span>`; })()}
              </button>`).join('')}</div>
             `
          : `<div class="empty"><strong>还没有固定顾客</strong>先到「顾客」页添加，点单时就能直接点选顾客。${showSample ? `<div style="margin-top:12px"><button type="button" class="btn btn-ghost btn-sm" onclick="loadSample()">载入示例数据试试</button></div>` : ''}</div>`)}
      </section>

      <section class="panel">
        <div class="panel-title">
          <h2><span class="step-no">3</span>选择菜品</h2>
          ${cs ? '' : '<a class="link" href="#dishes">管理菜品 →</a>'}
        </div>
        ${hasDishes
          ? `<div class="dish-tools">
              <div class="search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
                <input id="dishSearch" type="text" placeholder="搜索菜品名称、编号或分类" value="${esc(f.dishSearch)}" oninput="onDishSearch(this.value)">
              </div>
            </div>
            <div id="dishArea">${dishAreaHTML()}</div>
            `
          : `<div class="empty"><strong>还没有菜品</strong>先到「菜品」页添加菜名、分类和单价，再回来点单。</div>`}
      </section>
    </div>

    <aside class="order-side">
      <div class="panel" id="summaryBox">${summaryHTML()}</div>
    </aside>
  </div>`;
} // 结束当前代码块

/* ---------- 购物车：每一行是一份菜，口味跟着这一行走 ---------- */
const STAR_CAT = '★ 常用'; // 定义常量 STAR CAT，值为 ★ 常用
let cartSeq = 0; // 定义变量 购物车 Seq，值为 数值 0
function newLineId() { cartSeq += 1; return 'l' + Date.now().toString(36) + cartSeq; } // 定义函数 新建 Line ID
function cartLines() { if (!Array.isArray(ui.form.cart)) ui.form.cart = []; return ui.form.cart; } // 定义函数 购物车 Lines
function cartQtyOf(dishId) { return cartLines().filter((l) => l.dishId === dishId).reduce((s, l) => s + (Number(l.qty) || 0), 0); } // 定义函数 购物车 份数 Of
function cartLineOfDish(dishId) { const ls = cartLines().filter((l) => l.dishId === dishId); return ls.length ? ls[ls.length - 1] : null; } // 定义函数 购物车 Line Of 菜品
function splitRemark(s) { return String(s || '').split(/[；;]/).map((x) => x.trim()).filter(Boolean); } // 定义函数 split 备注
/* 「酸酸乳」是单独菜品（2 元），不算口味；导出时自动归到该顾客点过的商家 */
const SSR_FLAVOR = '酸酸乳'; // 定义常量 SSR 口味，值为 酸酸乳
const SSR_PRICE = 2; // 定义常量 SSR 价格，值为 数值 2
function isSsrName(n) { return String(n || '').indexOf('酸酸乳') >= 0; } // 定义函数 是否为 Ssr 名称
function flavorExtra(remark) { return 0; } // 定义函数 口味 Extra
function pricedFlavorLabel(t) { return t; } // 定义函数 priced 口味 Label
function flavorOptsAll() { return db.flavors.map((f) => f.text).filter(Boolean); } // 定义函数 口味 Opts 全部
function ensureSsrDish() { // 定义函数 确保 Ssr 菜品
  if (!db.dishes) db.dishes = []; // 如果 db.dishes 不存在 则执行
  if (!db.dishes.some((d) => isSsrName(d.name))) db.dishes.push({ id: 'YL01', name: '酸酸乳', price: SSR_PRICE, category: '饮料' }); // 如果 !db.菜品列表.some d => 是否为Ssr名称 d.名称 … 则执行
  if (Array.isArray(db.flavors)) db.flavors = db.flavors.filter((f) => f && f.text !== SSR_FLAVOR); // 如果 Array.是否为Array db.口味列表 db.口味列表 = …，且 f.text 不等于 SSR… 则执行
} // 结束当前代码块

function dishCardHTML(d, showCat) { // 定义函数 菜品 Card HTML
  const qty = cartQtyOf(d.id); // 定义常量 份数，值为 购物车 份数 Of
  const tags = `${d.id ? `<span class="dish-id">${esc(d.id)}</span>` : ''}${(showCat !== false && d.category) ? `<span class="dish-cat">${esc(d.category)}</span>` : ''}`; // 定义常量 tags，值为 `{d.ID ? `<span class="菜品-ID"…
  /* 以下多行模板生成「菜品 Card HTML」的页面 HTML 结构 */
  return `<div class="dish-card ${qty ? 'selected' : ''}" id="dishcard-${d.id}">
      ${custSession ? '' : `<button type="button" class="dish-star ${d.star ? 'on' : ''}" onclick="toggleDishStar('${d.id}')" title="${d.star ? '取消常用星标' : '设为常用（出现在「★ 常用」）'}" aria-label="设为常用">${d.star ? '★' : '☆'}</button>`}
      <div class="dish-name">${esc(d.name)}</div>
      ${tags ? `<div class="dish-tags">${tags}</div>` : ''}
      <div class="dish-bottom">
        <div class="dish-price">${fmt(d.price)}</div>
        ${qty
          ? `<div class="stepper">
               <button type="button" class="step-btn" onclick="changeQty('${d.id}',-1)" aria-label="减少">−</button>
               <span class="step-qty">${qty}</span>
               <button type="button" class="step-btn plus" onclick="changeQty('${d.id}',1)" aria-label="增加">＋</button>
             </div>`
          : `<button type="button" class="add-btn" onclick="changeQty('${d.id}',1)">＋ 加入</button>`}
      </div>
      ${qty ? cardFlavorBoxHTML(d.id) : ''}
    </div>`;
} // 结束当前代码块

/* 点好「加入」后直接在这一道菜按钮下面展开口味多选（不用去右边汇总选） */
function cardFlavorBoxHTML(dishId) { // 定义函数 card 口味 Box HTML
  const lines = cartLines().filter((l) => l.dishId === dishId); // 定义常量 lines（箭头函数）
  if (!lines.length) return ''; // 如果 lines 为空 则执行
  const dObj = db.dishes.find((x) => x.id === dishId); // 定义常量 d Obj（箭头函数）
  const baseOpts = flavorOptsAll(); // 定义常量 base Opts，值为 口味 Opts 全部
  const inner = lines.map((l, idx) => { // 定义常量 inner（箭头函数）
    const shopRow = ''; // 定义常量 商家 行，值为 
    const sel = splitRemark(l.remark); // 定义常量 sel，值为 split 备注
    const opts = baseOpts.slice(); // 定义常量 opts，值为 slice
    sel.forEach((t) => { if (!opts.includes(t)) opts.push(t); }); // 遍历数组逐项处理
    const head = lines.length > 1 // 定义常量 head，值为 lines.length > 1
      ? `<div class="cf-head"><span>第 ${idx + 1} 份</span><button type="button" onclick="removeCartLine('${l.lid}')" title="去掉这一份">去掉</button></div>` // 处理 ? `<div class="cf-head"><span>第…
      : ''; // 处理 : '';
    const cur = sel.length ? `<div class="cf-current on">已选：${esc(sel.map(pricedFlavorLabel).join('、'))}</div>` : `<div class="cf-current">点下面口味直接选（可多选，酸酸乳 +¥2）</div>`; // 定义常量 cur，值为 sel.length ? `<div class="cf-…
    const chips = opts.length // 定义常量 chips，值为 opts.length
      ? `<div class="cf-chips">${opts.map((t) => {
          const on = sel.includes(t);
          return `<button type="button" class="cf-chip ${on ? 'on' : ''}" onclick="toggleInlineFlavor('${dishId}','${l.lid}',this.dataset.t)" data-t="${esc(t)}">${on ? '✓ ' : ''}${esc(pricedFlavorLabel(t))}</button>`;
        }).join('')}</div>`
      : `<div class="cf-current">口味列表为空，可到「口味」页添加</div>`; // 处理 : `<div class="cf-当前">口味列表为空，可到…
    return shopRow + head + cur + chips; // 返回 商家行 + head + cur + chips
  }).join(''); // 处理 }).join('');
  return `<div class="card-flavors">${inner}<button type="button" class="cf-more" onclick="addSeparateCartLine('${dishId}')">＋ 再加一份（另选口味）</button></div>`; // 返回 `<div class="card-口味列表">{inne…
} // 结束当前代码块

function refreshDishCard(dishId) { // 定义函数 刷新 菜品 Card
  const el = document.getElementById('dishcard-' + dishId); // 定义常量 el，值为 获取 id 为 'dishcard ' + dish ID 的元素
  if (!el) { renderDishArea(); return; } // 如果 !el 渲染菜品Area 则执行
  const d = db.dishes.find((x) => x.id === dishId); // 定义常量 d（箭头函数）
  if (!d) return; // 如果 d 不存在 则执行
  const showCat = !!ui.form.dishSearch.trim() || ui.form.category === STAR_CAT; // 定义常量 显示 Cat，值为 !!ui.表单.菜品搜索.trim() || ui.表单.…
  el.outerHTML = dishCardHTML(d, showCat); // 更新 el.outer HTML：菜品 Card HTML
} // 结束当前代码块

function toggleInlineFlavor(dishId, lid, text) { // 定义函数 切换 Inline 口味
  const line = cartLines().find((l) => l.lid === lid); // 定义常量 line（箭头函数）
  if (!line) return; // 如果 line 不存在 则执行
  const sel = splitRemark(line.remark); // 定义常量 sel，值为 split 备注
  const i = sel.indexOf(text); // 定义常量 i，值为 index Of
  if (i >= 0) sel.splice(i, 1); else sel.push(text); // 如果 i 不小于 0) sel.splice(i, 1); else sel.push(text 则执行
  const order = db.flavors.map((f) => f.text); // 定义常量 订单（箭头函数）
  sel.sort((a, b) => { const ia = order.indexOf(a), ib = order.indexOf(b); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); }); // 对数组排序
  line.remark = sel.join('；'); // 更新 line.remark：join
  refreshDishCard(dishId); // 调用 刷新 菜品 Card
  renderSummary(); // 调用 渲染 汇总
} // 结束当前代码块

function addSeparateCartLine(dishId) { // 定义函数 添加 Separate 购物车 Line
  const dObj = db.dishes.find((x) => x.id === dishId); // 定义常量 d Obj（箭头函数）
  if (isDrinkDish(dObj) && !isSsrName(dObj && dObj.name)) { openDrinkShopModal('add', dishId); return; } // 如果 是否为Drink菜品 dObj，且 !是否为Ssr名称 dObj，且 dObj.名称 打开Drink商… 则执行
  cartLines().push({ lid: newLineId(), dishId: dishId, qty: 1, remark: '' }); // 向数组追加元素
  refreshDishCard(dishId); // 调用 刷新 菜品 Card
  renderSummary(); // 调用 渲染 汇总
} // 结束当前代码块

function removeCartLine(lid) { // 定义函数 移除 购物车 Line
  const lines = cartLines(); // 定义常量 lines，值为 购物车 Lines
  const i = lines.findIndex((l) => l.lid === lid); // 定义常量 i（箭头函数）
  if (i < 0) return; // 如果 i 小于 0 则执行
  const dishId = lines[i].dishId; // 定义常量 菜品 ID，值为 lines[i].菜品ID
  lines.splice(i, 1); // 删除或插入数组元素
  refreshDishCard(dishId); // 调用 刷新 菜品 Card
  renderSummary(); // 调用 渲染 汇总
} // 结束当前代码块

/* 菜品二级菜单：左边选分类（一级，★ 常用 置顶），右边只显示这个分类的菜品（二级） */
function dishAreaHTML() { // 定义函数 菜品 Area HTML
  const f = ui.form; // 定义常量 f，值为 ui.表单
  /* 「饮料」这一栏不用了：酸酸乳改成口味加料；饮料类菜品不再出现在点单页 */
  const orderDishes = db.dishes.filter((d) => !isDrinkDish(d) || isSsrName(d.name)); // 定义常量 订单 菜品列表（箭头函数）
  const realCats = Array.from(new Set(orderDishes.map((d) => d.category || '未分类'))); // 定义常量 real Cats（箭头函数）
  const starCount = orderDishes.filter((d) => d.star).length; // 定义常量 star 统计（箭头函数）
  const cats = [STAR_CAT].concat(realCats); // 定义常量 cats 列表
  if (!cats.includes(f.category)) f.category = starCount ? STAR_CAT : (realCats[0] || ''); // 如果 !cats.includes f.category f.categ…，或 '' 则执行
  const kw = f.dishSearch.trim().toLowerCase(); // 定义常量 kw，值为 trim
  if (kw) { // 如果 kw 存在 则执行
    const hits = orderDishes.filter((d) => d.name.toLowerCase().includes(kw) || (d.category || '').toLowerCase().includes(kw) || (d.id || '').toLowerCase().includes(kw)); // 定义常量 hits（箭头函数）
    return `<div class="dish-search-head">搜索「<strong>${esc(f.dishSearch.trim())}</strong>」· 共找到 ${hits.length} 道菜</div>` // 返回 `<div class="菜品-搜索-head">搜索「<…
      + (hits.length ? `<div class="dish-grid">${hits.map((d) => dishCardHTML(d, true)).join('')}</div>` : `<div class="empty" style="padding:20px 12px">没有找到匹配的菜品</div>`); // 逐项转换生成新数组
  } // 结束当前代码块
  const cur = f.category || STAR_CAT; // 定义常量 cur，值为 f.category || STARCAT
  const list = cur === STAR_CAT ? orderDishes.filter((d) => d.star) : orderDishes.filter((d) => (d.category || '未分类') === cur); // 定义常量 列表，值为 cur === STARCAT ? 订单菜品列表.筛选((…
  const counts = { [STAR_CAT]: starCount }; // 定义常量 counts 对象
  const picked = {}; // 定义常量 picked 对象
  orderDishes.forEach((d) => { const c = d.category || '未分类'; counts[c] = (counts[c] || 0) + 1; }); // 遍历数组逐项处理
  cartLines().forEach((l) => { // 遍历数组逐项处理
    const d = db.dishes.find((x) => x.id === l.dishId); // 定义常量 d（箭头函数）
    if (!d || !l.qty) return; // 如果 d 不存在，或 l.qty 不存在 则执行
    const c = d.category || '未分类'; // 定义常量 c，值为 d.category || '未分类'
    picked[c] = (picked[c] || 0) + l.qty; // 更新 picked[c]：(picked[c] || 0) + l.份数
    if (d.star) picked[STAR_CAT] = (picked[STAR_CAT] || 0) + l.qty; // 如果 d.star picked[STARCAT] = picked[S…，或 0 存在 则执行
  }); // 结束回调或链式调用
  const paneInner = list.length // 定义常量 pane Inner，值为 列表.length
    ? `<div class="dish-grid">${list.map((d) => dishCardHTML(d, cur === STAR_CAT)).join('')}</div>` // 逐项转换生成新数组
    : (cur === STAR_CAT // 处理 : (cur === STARCAT
      ? `<div class="empty" style="padding:22px 14px"><strong>还没有星标菜品</strong>点菜品卡片右上角的 ☆（或到「菜品」管理页点 ☆），常点的菜就会出现在这里，点单更快。</div>` // 处理 ? `<div class="empty" style="pa…
      : `<div class="empty" style="padding:20px 12px">这个分类下还没有菜品</div>`); // 处理 : `<div class="empty" style="pa…
  /* 以下多行模板生成「菜品 Area HTML」的页面 HTML 结构 */
  return `<div class="dish-menu">
    <div class="dish-cat-list">${cats.map((c) => `<button type="button" class="dish-cat-btn ${c === cur ? 'active' : ''}" data-cat="${esc(c)}" onclick="setCategory(this.dataset.cat)">
        <span class="cat-name">${esc(c)}</span>
        ${picked[c] ? `<span class="cat-picked" title="已选 ${picked[c]} 份">${picked[c]}</span>` : `<span class="cat-n">${counts[c] || 0}</span>`}
      </button>`).join('')}</div>
    <div class="dish-pane">
      <div class="dish-pane-head"><h3>${esc(cur)}</h3><span>共 ${list.length} 道</span></div>
      ${paneInner}
    </div>
  </div>`;
} // 结束当前代码块

function summaryHTML() { // 定义函数 汇总 HTML
  const f = ui.form; // 定义常量 f，值为 ui.表单
  const custs = f.customerIds.map((id) => custByIdLoose(id)).filter(Boolean); // 定义常量 custs（箭头函数）
  const cust = custs[0] || null; // 定义常量 顾客，值为 custs[0] || null
  const entries = cartLines().map((line) => { // 定义常量 entries（箭头函数）
    const dish = db.dishes.find((d) => d.id === line.dishId); // 定义常量 菜品（箭头函数）
    return dish ? { line, dish } : null; // 返回 菜品 ? { line, 菜品 } : null
  }).filter(Boolean); // 按条件过滤数组
  const linePrice = (e) => r2((Number(e.dish.price) || 0) + flavorExtra(e.line.remark)); // 定义常量 line 价格（箭头函数）
  const total = r2(entries.reduce((s, e) => s + linePrice(e) * e.line.qty, 0)); // 定义常量 合计（箭头函数）
  const canSubmit = custs.length > 0 && entries.length > 0; // 定义常量 是否可 Submit，值为 custs.length > 0 && entries.l…
  const n = custs.length; // 定义常量 n，值为 custs.length

  /* 以下多行模板生成「汇总 HTML」的页面 HTML 结构 */
  return `
    <div class="panel-title"><h2>本单汇总</h2></div>
    <div class="summary">
      <div class="summary-cust">
        <span class="avatar" style="width:32px;height:32px;${n ? 'background:#1f6f54;color:#fff' : ''}">${n ? esc(initial(cust.name)) : '客'}</span>
        <div>
          <div style="font-weight:700;font-size:14.5px">${n ? esc(cust.name) + (n > 1 ? ` 等 ${n} 位` : '') : '未选择顾客'}</div>
          ${!n ? '<div class="summary-hint">请先在上方选择顾客</div>' : ''}
        </div>
      </div>
      ${n > 1 ? `<div class="summary-custs">${custs.map((c) => `<span class="cust-tag" onclick="selectCustomer('${c.id}')">${esc(c.name)} ✕</span>`).join('')}</div>` : ''}
      ${entries.length
        ? `<div class="summary-items">${entries.map((e) => `<div class="cart-line">
            <div class="cart-line-top"><span class="cl-name">${esc(e.dish.name)}<span class="qty">×${e.line.qty}</span></span><span class="amt">${fmt(r2(linePrice(e) * e.line.qty))}</span></div>
            <div class="cart-line-sub"><button type="button" class="flavor-btn ${e.line.remark ? 'on' : ''}" onclick="openCartFlavor('${e.line.lid}')">${e.line.remark ? '口味：' + esc(splitRemark(e.line.remark).map(pricedFlavorLabel).join('；')) : '＋ 选口味'}</button></div>
          </div>`).join('')}</div>`
        : `<div class="empty" style="padding:18px 10px">还没有选菜</div>`}
      <div class="summary-total"><span class="label">${n > 1 ? `应收合计（${fmt(r2(total * n))}｜每人 ${fmt(total)}）` : '应收合计'}</span><span class="value">${fmt(n > 1 ? r2(total * n) : total)}</span></div>
      <div class="summary-actions">
        <button type="button" class="btn btn-primary btn-lg btn-block" ${canSubmit ? '' : 'disabled'} onclick="savePendingOrder()">${editingOrderId ? (custSession ? '保存修改并发给炊事员' : '保存修改') : (custSession ? '发给炊事员' : '确认下单')}</button>
      </div>
    </div>`;
} // 结束当前代码块

function renderSummary() { const box = document.getElementById('summaryBox'); if (box) box.innerHTML = summaryHTML(); } // 定义函数 渲染 汇总
function renderDishArea() { const el = document.getElementById('dishArea'); if (el) el.innerHTML = dishAreaHTML(); } // 定义函数 渲染 菜品 Area

function selectCustomer(id) { // 定义函数 选择 顾客
  if (editingOrderId) { toast('正在修改订单，只能改这一单的顾客'); return; } // 如果 editing订单ID 轻提示 '正在修改订单，只能改这一单的顾客' 则执行
  if (custSession && !custSession.super) return; // 如果 顾客 Session 存在，且 顾客 Session.super 不存在 则执行
  const f = ui.form; // 定义常量 f，值为 ui.表单
  const i = f.customerIds.indexOf(id); // 定义常量 i，值为 index Of
  if (custSession && custSession.super) { // 如果 顾客 Session 存在，且 顾客 Session.super 存在 则执行
    if (i >= 0) f.customerIds.splice(i, 1); // 如果 i 不小于 0) f.customer Ids.splice(i, 1 则执行
    else if (superAllowedIds(custSession.id).includes(id)) f.customerIds.push(id); // 判断是否包含指定值
  } else if (f.custMulti) { // 否则当 f.cust Multi 存在 时执行
    if (i >= 0) f.customerIds.splice(i, 1); else f.customerIds.push(id); // 如果 i 不小于 0) f.customer Ids.splice(i, 1); else f.custom… 则执行
  } else { // 否则执行以下分支
    f.customerIds = (i >= 0) ? [] : [id]; // 更新 f.customer ID 列表：(i >= 0) ? [] : [ID]
  } // 结束当前代码块
  render(); // 重新渲染当前视图
} // 结束当前代码块
function toggleCustMulti() { // 定义函数 切换 顾客 Multi
  if (custSession) return; // 如果 顾客 Session 存在 则执行
  const f = ui.form; // 定义常量 f，值为 ui.表单
  f.custMulti = !f.custMulti; // 更新 f.cust Multi：!f.顾客Multi
  if (!f.custMulti && f.customerIds.length > 1) f.customerIds = [f.customerIds[f.customerIds.length - 1]]; // 如果 f.cust Multi 不存在，且 f.customer Ids.length 大于 1 则执行
  render(); // 重新渲染当前视图
} // 结束当前代码块
let drinkShopPickCtx = null; // 定义变量 drink 商家 选择 上下文，值为 null
function drinkShopOptions() { // 定义函数 drink 商家 Options
  const set = new Set(); // 定义常量 设置，值为 新建 设置()
  Object.keys(typeof SHOP_BY_CATEGORY !== 'undefined' ? SHOP_BY_CATEGORY : {}).forEach((k) => { // 遍历数组逐项处理
    const v = SHOP_BY_CATEGORY[k]; // 定义常量 v，值为 商家BYCATEGORY[k]
    if (v && v !== '饮料' && v !== '其他') set.add(String(v)); // 如果 v 存在，且 v 不等于 饮料，且 v 不等于 '其他') set.add(String(v) 则执行
  }); // 结束回调或链式调用
  db.dishes.forEach((d) => { if (d.shop && d.shop !== '饮料' && d.shop !== '其他') set.add(String(d.shop)); }); // 遍历数组逐项处理
  String(ensureSettings().drinkShops || '').split(/[、,，;；]/).map((x) => x.trim()).filter(Boolean).forEach((x) => { if (x !== '饮料') set.add(x); }); // 补齐并规范化设置项
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh')); // 返回 from
} // 结束当前代码块
function openDrinkShopModal(mode, id) { // 定义函数 打开 Drink 商家 弹窗
  const ctx = { mode, id }; // 定义常量 上下文 对象
  let dName = ''; // 定义变量 d 名称，值为 
  if (mode === 'add') { // 如果 mode 等于 add 则执行
    const d = db.dishes.find((x) => x.id === id); // 定义常量 d（箭头函数）
    dName = d ? d.name : ''; // 更新 d 名称：d ? d.名称 : ''
  } else { // 否则执行以下分支
    const line = cartLines().find((l) => l.lid === id); // 定义常量 line（箭头函数）
    if (!line) return; // 如果 line 不存在 则执行
    const d = db.dishes.find((x) => x.id === line.dishId); // 定义常量 d（箭头函数）
    dName = d ? d.name : ''; // 更新 d 名称：d ? d.名称 : ''
  } // 结束当前代码块
  drinkShopPickCtx = ctx; // 更新 drink 商家 选择 上下文：上下文
  const opts = drinkShopOptions(); // 定义常量 opts，值为 drink 商家 Options
  /* 以下多行模板生成「打开 Drink 商家 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="去哪里买饮料" style="max-width:480px">
      <div class="modal-head"><h3>去哪里买「${esc(dName)}」？</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:6px 0 16px">
        ${opts.map((s) => `<button type="button" class="btn btn-primary btn-lg" style="font-size:18px;font-weight:800;padding:14px 10px" onclick="pickDrinkShop(this.dataset.s)" data-s="${esc(s)}">${esc(s)}</button>`).join('')}
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <input id="drinkShopCustomInput" placeholder="其他店名（如：门口超市）" style="flex:1;border:1.5px solid #d8d2c4;border-radius:10px;padding:11px 12px;font-size:15px">
        <button type="button" class="btn btn-ghost" style="font-weight:700" onclick="pickDrinkShopCustom()">就用这家</button>
      </div>
    </div>
  </div>`;
} // 结束当前代码块
function pickDrinkShopCustom() { // 定义函数 选择 Drink 商家 Custom
  const inp = document.getElementById('drinkShopCustomInput'); // 定义常量 inp，值为 获取 id 为 drinkShopCustomInput 的元素
  const v = inp ? inp.value.trim() : ''; // 定义常量 v，值为 inp ? inp.值.trim() : ''
  if (!v) { toast('请输入店名'); return; } // 如果 !v 轻提示 '请输入店名' 则执行
  const st = ensureSettings(); // 定义常量 st，值为 确保 设置
  const arr = String(st.drinkShops || '').split(/[、,，;；]/).map((x) => x.trim()).filter(Boolean); // 定义常量 arr（箭头函数）
  if (!arr.includes(v)) { arr.push(v); st.drinkShops = arr.join('、'); save(); } // 如果 !arr.includes v arr.推送 v ; st.dri… 则执行
  pickDrinkShop(v); // 调用 选择 Drink 商家
} // 结束当前代码块
function pickDrinkShop(shop) { // 定义函数 选择 Drink 商家
  const ctx = drinkShopPickCtx || {}; // 定义常量 上下文，值为 drink商家选择上下文 || {}
  closeModal(); // 关闭当前弹窗
  if (ctx.mode === 'line') { // 如果 ctx.mode 等于 line 则执行
    const line = cartLines().find((l) => l.lid === ctx.id); // 定义常量 line（箭头函数）
    if (line) { // 如果 line 存在 则执行
      line.shop = shop; // 更新 line.shop：商家
      renderDishArea(); // 调用 渲染 菜品 Area
      renderSummary(); // 调用 渲染 汇总
      toast('饮料改去「' + shop + '」买'); // 提示用户：饮料改去「
      return; // 直接返回，结束当前函数
    } // 结束当前代码块
  } // 结束当前代码块
  if (ctx.mode === 'add') { // 如果 ctx.mode 等于 add 则执行
    const exist = cartLines().find((l) => l.dishId === ctx.id && l.shop === shop); // 定义常量 exist（箭头函数）
    if (exist) exist.qty += 1; // 如果 exist 存在 则执行
    else cartLines().push({ lid: newLineId(), dishId: ctx.id, qty: 1, remark: '', shop }); // 向数组追加元素
    renderDishArea(); // 调用 渲染 菜品 Area
    renderSummary(); // 调用 渲染 汇总
  } // 结束当前代码块
} // 结束当前代码块

function changeQty(id, delta) { // 定义函数 change 份数
  const lines = cartLines(); // 定义常量 lines，值为 购物车 Lines
  const dObj = db.dishes.find((x) => x.id === id); // 定义常量 d Obj（箭头函数）
  if (isDrinkDish(dObj) && !isSsrName(dObj && dObj.name)) { // 如果 是否为Drink菜品 dObj，且 !是否为Ssr名称 dObj，且 dObj.名称 则执行
    if (delta > 0) { openDrinkShopModal('add', id); return; } // 如果 delta 大于 0) { open Drink 商家 Modal('add', id 则执行
    const dls = lines.filter((l) => l.dishId === id); // 定义常量 dls（箭头函数）
    const lastL = dls.length ? dls[dls.length - 1] : null; // 定义常量 last L，值为 dls.length ? dls[dls.length -…
    if (lastL) { // 如果 last L 存在 则执行
      lastL.qty += delta; // 更新 last L.qty：delta
      if (lastL.qty <= 0) { const idxL = lines.indexOf(lastL); if (idxL >= 0) lines.splice(idxL, 1); } // 如果 last L.qty 小于 = 0) { const idx L = lines.index Of(l… 则执行
    } // 结束当前代码块
    renderDishArea(); // 调用 渲染 菜品 Area
    renderSummary(); // 调用 渲染 汇总
    return; // 直接返回，结束当前函数
  } // 结束当前代码块
  const line = cartLineOfDish(id); // 定义常量 line，值为 购物车 Line Of 菜品
  if (!line) { // 如果 line 不存在 则执行
    if (delta > 0) lines.push({ lid: newLineId(), dishId: id, qty: 1, remark: '' }); // 如果 delta 大于 0) lines.push({ lid: new Line Id(), dish I… 则执行
  } else { // 否则执行以下分支
    line.qty += delta; // 更新 line.qty：delta
    if (line.qty <= 0) { const i = lines.indexOf(line); if (i >= 0) lines.splice(i, 1); } // 如果 line.qty 小于 = 0) { const i = lines.index Of(line); … 则执行
  } // 结束当前代码块
  renderDishArea(); // 调用 渲染 菜品 Area
  renderSummary(); // 调用 渲染 汇总
} // 结束当前代码块
function setCategory(cat) { ui.form.category = cat; renderDishArea(); } // 定义函数 设置 Category
function onDishSearch(v) { ui.form.dishSearch = v; renderDishArea(); } // 定义函数 on 菜品 搜索

/* 菜品星标（常用）：在菜品卡片右上角或「菜品」管理页点 ☆/★ */
function toggleDishStar(id) { // 定义函数 切换 菜品 Star
  if (custSession) return; // 如果 顾客 Session 存在 则执行
  const d = db.dishes.find((x) => x.id === id); // 定义常量 d（箭头函数）
  if (!d) return; // 如果 d 不存在 则执行
  if (d.star) delete d.star; else d.star = true; // 如果 d.star 存在 则执行
  save(); // 保存数据到本地并安排同步
  if (ui.view === 'order') renderDishArea(); // 如果 ui.view 等于 'order') render 菜品 Area( 则执行
  else if (ui.view === 'dishes') { renderDishAdminArea(); } // 处理 else if (ui.视图 === '菜品列表') { 渲染…
  else render(); // 重新渲染当前视图
  toast(d.star ? `已把「${d.name}」加入常用 ★` : `已取消「${d.name}」的常用星标`); // 调用 轻提示
} // 结束当前代码块

function currentDraft(customerId) { // 定义函数 当前 草稿
  const f = ui.form; // 定义常量 f，值为 ui.表单
  const cust = custByIdLoose(customerId); // 定义常量 顾客，值为 顾客 By ID Loose
  if (!cust) return null; // 如果 顾客 不存在 则执行
  const items = cartLines().map((line) => { // 定义常量 菜品条目（箭头函数）
    const d = db.dishes.find((x) => x.id === line.dishId); // 定义常量 d（箭头函数）
    if (!d) return null; // 如果 d 不存在 则执行
    const it = { dishId: d.id, name: d.name, price: r2((Number(d.price) || 0) + flavorExtra(line.remark)), qty: line.qty, remark: line.remark || '' }; // 定义常量 it 对象
    if (line.shop) it.shop = line.shop; // 如果 line.shop 存在 则执行
    return it; // 返回 it
  }).filter(Boolean); // 按条件过滤数组
  if (!items.length) return null; // 如果 菜品条目 为空 则执行
  const total = r2(items.reduce((s, it) => s + (Number(it.price) || 0) * it.qty, 0)); // 定义常量 合计（箭头函数）
  return { customerId: cust.id, customerName: cust.name, items, total, remark: '', deliverAt: f.deliverAt || defaultDeliverAt() }; // 返回 对象数据
} // 结束当前代码块

function currentDrafts() { // 定义函数 当前 Drafts
  return ui.form.customerIds.map((id) => currentDraft(id)).filter(Boolean); // 返回 map
} // 结束当前代码块

/* 配送时间工具：默认明天早上 6:20 */
const DEFAULT_SEND_TIME = '06:20'; // 定义常量 DEFAULT 发送 时间，值为 06:20
function defaultDeliverAt() { // 定义函数 default 配送 At
  return dateKey(addDays(new Date(), 1)) + 'T' + (ensureSettings().defaultDeliverTime || DEFAULT_SEND_TIME); // 返回 日期 键
} // 结束当前代码块
function deliverText(v) { // 定义函数 配送 文本
  if (!v) return '未设置'; // 如果 v 不存在 则执行
  const [dpart, tpart = ''] = String(v).split('T'); // 数组解构 dpart, tpart = ''
  const dp = bjParts(parseKey(dpart)); // 定义常量 dp，值为 bj Parts
  const today = dateKey(new Date()); // 定义常量 今天，值为 日期 键
  const tmr = dateKey(addDays(new Date(), 1)); // 定义常量 tmr，值为 日期 键
  const label = dpart === today ? '今天' : dpart === tmr ? '明天' : `${dp.mo}月${dp.d}日`; // 定义常量 label，值为 dpart === 今天 ? '今天' : dpart =…
  const wd = '日一二三四五六'[dp.wd]; // 定义常量 wd，值为 '日一二三四五六'[dp.wd]
  return `${label}（周${wd}） ${tpart}`; // 返回 `{label}（周{wd}） {tpart}`
} // 结束当前代码块
function isShiftDay(v, n) { // 定义函数 是否为 Shift 日
  if (!v) return false; // 如果 v 不存在 则执行
  return String(v).split('T')[0] === dateKey(addDays(new Date(), n)); // 返回 String
} // 结束当前代码块
function setDeliverAt(v) { ui.form.deliverAt = v; render(); } // 定义函数 设置 配送 At
function shiftDeliverDay(n) { // 定义函数 shift 配送 日
  const cur = ui.form.deliverAt || defaultDeliverAt(); // 定义常量 cur，值为 ui.表单.配送At || default配送At()
  const time = String(cur).split('T')[1] || '11:30'; // 定义常量 时间，值为 String
  ui.form.deliverAt = dateKey(addDays(new Date(), n)) + 'T' + time; // 更新 ui.form.deliver At：日期 键
  render(); // 重新渲染当前视图
} // 结束当前代码块
function setDeliverTime(t) { // 定义函数 设置 配送 时间
  const cur = ui.form.deliverAt || defaultDeliverAt(); // 定义常量 cur，值为 ui.表单.配送At || default配送At()
  ui.form.deliverAt = String(cur).split('T')[0] + 'T' + t; // 更新 ui.form.deliver At：String
  render(); // 重新渲染当前视图
} // 结束当前代码块
function openDeliverCalendar() { // 定义函数 打开 配送 Calendar
  const cur = ui.form.deliverAt || defaultDeliverAt(); // 定义常量 cur，值为 ui.表单.配送At || default配送At()
  const dk = String(cur).split('T')[0]; // 定义常量 dk，值为 String
  const d = bjParts(parseKey(dk)); // 定义常量 d，值为 bj Parts
  ui.calMonth = new Date(Date.UTC(d.y, d.mo - 1, 1, 4)); // 更新 ui.cal 月：新建 日期(日期.UTC(d.y, d.mo - 1, 1…
  renderDeliverCalendarModal(); // 调用 渲染 配送 Calendar 弹窗
} // 结束当前代码块
function calShiftMonth(delta) { // 定义函数 cal Shift 月
  const m = ui.calMonth || new Date(Date.UTC(bjParts(new Date()).y, bjParts(new Date()).mo - 1, 1, 4)); // 定义常量 m，值为 ui.cal月 || 新建 日期(日期.UTC(bjPar…
  ui.calMonth = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + delta, 1, 4)); // 更新 ui.cal 月：新建 日期(日期.UTC(m.获取UTCFullYear(…
  renderDeliverCalendarModal(); // 调用 渲染 配送 Calendar 弹窗
} // 结束当前代码块
function pickDeliverDay(dk) { // 定义函数 选择 配送 日
  const cur = ui.form.deliverAt || defaultDeliverAt(); // 定义常量 cur，值为 ui.表单.配送At || default配送At()
  const time = String(cur).split('T')[1] || DEFAULT_SEND_TIME; // 定义常量 时间，值为 String
  ui.form.deliverAt = dk + 'T' + time; // 更新 ui.form.deliver At：dk + 'T' + 时间
  closeModal(); // 关闭当前弹窗
  render(); // 重新渲染当前视图
} // 结束当前代码块
function renderDeliverCalendarModal() { // 定义函数 渲染 配送 Calendar 弹窗
  const cur = ui.form.deliverAt || defaultDeliverAt(); // 定义常量 cur，值为 ui.表单.配送At || default配送At()
  const selectedKey = String(cur).split('T')[0]; // 定义常量 selected 键，值为 String
  const minKey = dateKey(addDays(new Date(), 1)); // 定义常量 min 键，值为 日期 键
  const minD = bjParts(parseKey(minKey)); // 定义常量 min D，值为 bj Parts
  const sp = bjParts(parseKey(selectedKey)); // 定义常量 sp，值为 bj Parts
  const m = ui.calMonth || new Date(Date.UTC(sp.y, sp.mo - 1, 1, 4)); // 定义常量 m，值为 ui.cal月 || 新建 日期(日期.UTC(sp.y,…
  const y = m.getUTCFullYear(), mo = m.getUTCMonth(); // 定义常量 y，值为 获取 UTC Full Year
  const prevDisabled = y < minD.y || (y === minD.y && mo + 1 <= minD.mo); // 定义常量 prev Disabled，值为 y < minD.y || (y === minD.y &…
  const start = new Date(Date.UTC(y, mo, 1)).getUTCDay(); // 定义常量 开始，值为 新建 日期(日期.UTC(y, mo, 1)).获取UTC…
  const days = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(); // 定义常量 days，值为 新建 日期(日期.UTC(y, mo + 1, 0)).获…
  const todayKey = dateKey(new Date()); // 定义常量 今天 键，值为 日期 键
  let cells = ''; // 定义变量 cells，值为 
  for (let i = 0; i < start; i++) cells += '<span></span>'; // 遍历 let i = 0; i < 开始; i++
  for (let d = 1; d <= days; d++) { // 遍历 let d = 1; d <= days; d++
    const key = `${y}-${pad(mo + 1)}-${pad(d)}`; // 定义常量 键，值为 `{y}-{pad(mo + 1)}-{pad(d)}`
    const dis = key < minKey; // 定义常量 dis，值为 键 < min键
    const cls = `cal-day${key === selectedKey ? ' selected' : ''}${key === todayKey ? ' today' : ''}`; // 定义常量 cls，值为 `cal-日{键 === selected键 ? ' se…
    cells += `<button type="button" class="${cls}" ${dis ? 'disabled' : ''} onclick="pickDeliverDay('${key}')">${d}</button>`; // 更新 cells：`<button type="button" class=…
  } // 结束当前代码块
  /* 以下多行模板生成「渲染 配送 Calendar 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal cal-modal" role="dialog" aria-modal="true" aria-label="选择配送日期">
      <div class="modal-head"><h3>选择配送日期</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div class="cal-nav">
        <button type="button" class="cal-nav-btn" onclick="calShiftMonth(-1)" ${prevDisabled ? 'disabled' : ''} aria-label="上个月">‹</button>
        <div class="cal-title">${y}年${mo + 1}月</div>
        <button type="button" class="cal-nav-btn" onclick="calShiftMonth(1)" aria-label="下个月">›</button>
      </div>
      <div class="cal-week"><span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span></div>
      <div class="cal-grid">${cells}</div>
      <div class="cal-hint">可选明天及以后的日期</div>
    </div>
  </div>`;
} // 结束当前代码块

function nextOrderNo() { // 定义函数 next 订单 编号
  const p = bjParts(new Date()); // 定义常量 p，值为 bj Parts
  const prefix = '' + p.y + pad(p.mo) + pad(p.d); // 定义常量 prefix，值为 '' + p.y + pad(p.mo) + pad(p.…
  let max = 0; // 定义变量 max，值为 数值 0
  db.orders.forEach((o) => { // 遍历数组逐项处理
    if (o.orderNo && o.orderNo.startsWith(prefix + '-')) { // 如果 o.order 编号 存在，且 o.订单编号.startsWith prefix + '-' 则执行
      const n = parseInt(o.orderNo.slice(prefix.length + 1), 10); // 定义常量 n，值为 解析 Int
      if (n > max) max = n; // 如果 n 大于 max 则执行
    } // 结束当前代码块
  }); // 结束回调或链式调用
  return prefix + '-' + String(max + 1).padStart(3, '0'); // 返回 prefix + '-' + String(max + 1…
} // 结束当前代码块

function clearOrderForm() { // 定义函数 清空 订单 表单
  ui.form.customerIds = []; // 更新 ui.form.customer ID 列表：列表数据
  ui.form.custMulti = false; // 更新 ui.form.cust Multi：false
  ui.form.cart = []; // 更新 ui.form.cart：列表数据
  ui.form.chips = []; // 更新 ui.form.chips：列表数据
  ui.form.note = ''; // 更新 ui.form.note：
  ui.form.deliverAt = ''; // 更新 ui.form.deliver At：
} // 结束当前代码块

/* ===== 消息通知（通过 Edge Function 转发；Webhook 只存在 Supabase Secrets，不下发前端）===== */
function sendServerNotify(text, test) {
  if (!cloudConfigured() || !text) return Promise.resolve(false);
  const payload = { text: text };
  if (test) payload.test = true;
  return cloudCall('notify', payload)
    .then(() => true)
    .catch((e) => { console.warn('通知发送失败', e); return false; });
}
function feishuOrderText(o, title, note) {
  const lines = [title || '🔔 新到一单（自助点单）', '顾客：' + (o.customerName || '')];
  const items = (o.items || []).map((it) => {
    const flav = String(it.remark || '').trim();
    return (it.name || '') + '×' + (it.qty || 1) + (flav ? '（' + flav + '）' : '');
  });
  if (items.length) lines.push('菜品：' + items.join('、'));
  lines.push('合计：¥' + (o.total != null ? o.total : ''));
  const dt = String(o.deliverAt || '').replace('T', ' ');
  if (dt) lines.push('配送：' + dt);
  if (o.orderNo) lines.push('单号：' + o.orderNo);
  if (o.orderBy) lines.push('代点：' + (superLoginName(o.orderBy)));
  if (note) lines.push(note);
  return lines.join('\n');
}
function notifyFeishuOrder(o) {
  if (!cloudConfigured() || !o) return;
  sendServerNotify(feishuOrderText(o));
}
function notifyFeishuOrderModified(o, title, note) {
  if (!cloudConfigured() || !o) return;
  sendServerNotify(feishuOrderText(o, title, note));
}
function notifyDingOrderModified() { /* 通知统一由服务器端发送（优先飞书） */ }
function testFeishuNotify() {
  if (!cloudConfigured()) { toast('请先在「云端同步」用炊事员密码登录'); return; }
  if (cloudCfg.role !== 'owner') { toast('只有炊事员可以发送测试通知'); return; }
  toast('正在发送测试通知…');
  sendServerNotify('🔔 测试通知：' + appName() + ' 飞书通知已连接成功（新单 + 订单修改）', true)
    .then((ok) => toast(ok ? '测试通知已发送，请查看飞书' : '发送失败，请检查服务器 Webhook 配置'));
}
function savePendingOrder() {
  /* 正在修改自助点单：更新原订单，不新增 */
  if (editingOrderId) {
    const old = db.orders.find((o) => o.id === editingOrderId);
    const csE = currentCustSession();
    const ownerEdit = !custSession;   /* 主账号（登录云同步的炊事员）可以修改任何订单 */
    const okMine = ownerEdit ? !!old : (old && csE && (csE.super ? String(old.orderBy || '').toLowerCase() === custSession.id : old.customerId === custSession.id));
    if (!old || !okMine) { editingOrderId = ''; clearOrderForm(); render(); toast('这单找不到了，已取消修改'); return; }
    if (!ownerEdit) {
      if (old.acceptedAt) { editingOrderId = ''; clearOrderForm(); render(); toast('炊事员已接单，这单不能再修改'); return; }
      if (old.status === 'paid') { editingOrderId = ''; clearOrderForm(); render(); toast('炊事员已确认收款，这单不能再修改'); return; }
    }
    const draft = currentDraft(old.customerId);
    if (!draft) { toast('请先选好菜品'); return; }
    old.items = draft.items;
    old.total = draft.total;
    old.deliverAt = draft.deliverAt;
    old.remark = draft.remark;
    old.updatedAt = bjISO();
    if (ownerEdit) old.ownerEditedAt = old.updatedAt;
    else delete old.ownerEditedAt;   /* 客户自己改过之后，修改提示消失 */
    editingOrderId = '';
    save();
    clearOrderForm();
    if (csE && !csE.super) ui.form.customerIds = [custSession.id];
    toast(ownerEdit ? '订单已修改，客户那边会看到「订单已被炊事员修改」' : '订单已修改，重新发给炊事员');
    if (ui.view !== 'order') { location.hash = '#order'; } else { render(); }
    if (cloudConfigured()) { try { cloudPush(false); } catch (e) {} }
    if (!ownerEdit) { notifyDingOrderModified(old, '✏️ 订单被修改了', '顾客已按新内容修改订单'); notifyFeishuOrderModified(old, '✏️ 订单被修改了', '顾客已按新内容修改订单'); }
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
    return;
  }
  const drafts = currentDrafts();
  if (!drafts.length) { toast('请先选择顾客和菜品'); return; }
  const now = bjISO();
  const isSelf = !!custSession;
  const csNow = currentCustSession();
  const newOrdersForNotify = [];
  drafts.forEach((draft) => {
    const o = {
      id: uid('o_'), orderNo: nextOrderNo(),
      customerId: draft.customerId, customerName: draft.customerName,
      items: draft.items, total: draft.total, remark: draft.remark,
      deliverAt: draft.deliverAt,
      status: 'pending', received: null, createdAt: now, paidAt: null
    };
    if (!isSelf) o.acceptedAt = now;   /* 老板自己帮点的单，生成即已接单；自助点单要等老板点「接单」 */
    if (isSelf) o.selfOrder = true;   /* 客户模式下单 → 订单里显示「自助点单」标签 */
    if (csNow && csNow.super) o.orderBy = csNow.id;   /* super 账号代点：记录是谁点的（from superX） */
    db.orders.push(o);
    if (isSelf) newOrdersForNotify.push(o);
  });
  save();
  clearOrderForm();
  if (isSelf) {
    ui.form.customerIds = (csNow && csNow.super) ? [] : [custSession.id];
    toast('订单已发给炊事员（自助点单）');
  } else {
    toast(drafts.length > 1 ? `已下 ${drafts.length} 单（记入待收款）` : '下单成功（已记入待收款）');
  }
  /* 存完留在点单页，方便接着点下一单（不跳转到「订单」页） */
  if (ui.view !== 'order') { location.hash = '#order'; } else { render(); }
  /* 客户模式：立刻上传云端，炊事员端同步就能看到 */
  if (isSelf && cloudConfigured()) { try { cloudPush(false); } catch (e) {} }
  /* 飞书通知老板有新单 */
  newOrdersForNotify.forEach((o) => notifyFeishuOrder(o));
  try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
}

