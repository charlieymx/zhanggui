/* 管理视图：菜品 / 顾客 / 口味 */
/* =========================================================
   视图：菜品
   ========================================================= */
function viewDishes() { // 定义函数 视图 菜品列表
  const total = db.dishes.length; // 定义常量 合计，值为 db.菜品列表.length
  const bulk = bulkOn('dishes'); // 定义常量 bulk，值为 bulk On
  /* 以下多行模板生成「视图 菜品列表」的页面 HTML 结构 */
  return `
  <div class="page-head"><h1>菜品管理</h1>
  </div>
  <div class="manage-head">
    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
      <div style="font-size:13.5px;color:#77837a">共 ${total} 道菜品</div>
      ${total ? `<div class="search" style="max-width:240px">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input type="text" placeholder="搜索菜名或分类" value="${esc(ui.dishAdminSearch || '')}" oninput="onDishAdminSearch(this.value)">
      </div>` : ''}
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      ${total ? `<button type="button" class="btn btn-ghost" onclick="exportDishList('png')">导出菜品单图片</button>
      <button type="button" class="btn btn-ghost" onclick="exportDishList('pdf')">导出菜品单 PDF</button>
      <button type="button" class="btn ${bulk ? 'btn-primary' : 'btn-ghost'}" onclick="bulkToggleMode('dishes')">${bulk ? '退出批量' : '批量管理'}</button>` : ''}
      <button type="button" class="btn btn-primary" onclick="openDishForm('', (ui.dishAdminCat && ui.dishAdminCat !== STAR_CAT && !(ui.dishAdminSearch||'').trim()) ? ui.dishAdminCat : '')">＋ 添加菜品</button>
    </div>
  </div>
  ${bulk ? `<div id="dishBulkBar">${bulkBarHTML('dishes', dishAdminList().map((d) => d.id))}</div>` : ''}
  <div id="dishAdminArea">${total ? dishAdminAreaHTML() : `<div class="empty"><strong>还没有菜品</strong>点击右上角「添加菜品」，录入菜名、分类和单价。</div>`}</div>`;
} // 结束当前代码块

ui.dishAdminCat = ui.dishAdminCat || ''; // 更新 ui.dish Admin Cat：ui.菜品AdminCat || ''
ui.dishAdminSearch = ui.dishAdminSearch || ''; // 更新 ui.dish Admin 搜索：ui.菜品Admin搜索 || ''

function dishAdminCats() { // 定义函数 菜品 Admin Cats
  const realCats = Array.from(new Set(db.dishes.map((d) => d.category || '未分类'))); // 定义常量 real Cats（箭头函数）
  return { cats: [STAR_CAT].concat(realCats), realCats }; // 返回 对象数据
} // 结束当前代码块

function dishAdminList() { // 定义函数 菜品 Admin 列表
  const { realCats } = dishAdminCats(); // 解构取出 real Cats
  const kw = (ui.dishAdminSearch || '').trim().toLowerCase(); // 定义常量 kw，值为 (ui.菜品Admin搜索 || '').trim().t…
  if (kw) return db.dishes.filter((d) => d.name.toLowerCase().includes(kw) || (d.category || '').toLowerCase().includes(kw) || (d.id || '').toLowerCase().includes(kw)); // 如果 kw return db.菜品列表.筛选 d => d.名称.to…，或 d.category，或 '… 则执行
  let cur = ui.dishAdminCat; // 定义变量 cur，值为 ui.菜品AdminCat
  if (!cur || (cur !== STAR_CAT && !realCats.includes(cur))) cur = db.dishes.some((d) => d.star) ? STAR_CAT : (realCats[0] || STAR_CAT); // 如果 cur 不存在，或 cur !== STARCAT，且 !realCats.includes cur … 则执行
  return cur === STAR_CAT ? db.dishes.filter((d) => d.star) : db.dishes.filter((d) => (d.category || '未分类') === cur); // 返回 cur === STARCAT ? db.菜品列表.筛选(…
} // 结束当前代码块

function dishAdminAreaHTML() { // 定义函数 菜品 Admin Area HTML
  const { cats, realCats } = dishAdminCats(); // 解构取出 cats, real Cats
  const kw = (ui.dishAdminSearch || '').trim(); // 定义常量 kw，值为 (ui.菜品Admin搜索 || '').trim()
  const starCount = db.dishes.filter((d) => d.star).length; // 定义常量 star 统计（箭头函数）
  const list = dishAdminList(); // 定义常量 列表，值为 菜品 Admin 列表
  const cur = ui.dishAdminCat && cats.includes(ui.dishAdminCat) ? ui.dishAdminCat : (starCount ? STAR_CAT : (realCats[0] || STAR_CAT)); // 定义常量 cur，值为 ui.菜品AdminCat && cats.include…
  ui.dishAdminCat = cur; // 更新 ui.dish Admin Cat：cur

  const counts = { [STAR_CAT]: starCount }; // 定义常量 counts 对象
  db.dishes.forEach((d) => { const c = d.category || '未分类'; counts[c] = (counts[c] || 0) + 1; }); // 遍历数组逐项处理

  let paneInner = ''; // 定义变量 pane Inner，值为 
  if (kw) { // 如果 kw 存在 则执行
    paneInner = list.length // 更新 pane Inner：列表.length
      ? `<div class="table-card">${list.map((d) => dishAdminRowHTML(d, list)).join('')}</div>` // 逐项转换生成新数组
      : `<div class="empty" style="padding:20px 12px">没有找到匹配「${esc(kw)}」的菜品</div>`; // 处理 : `<div class="empty" style="pa…
  } else { // 否则执行以下分支
    paneInner = list.length // 更新 pane Inner：列表.length
      ? `<div class="table-card">${list.map((d) => dishAdminRowHTML(d, list)).join('')}</div>` // 逐项转换生成新数组
      : (cur === STAR_CAT // 处理 : (cur === STARCAT
        ? `<div class="empty" style="padding:22px 14px"><strong>还没有星标菜品</strong>点每道菜右边的「☆ 常用」设为常用，常点的菜就会聚在这里。</div>` // 处理 ? `<div class="empty" style="pa…
        : `<div class="empty" style="padding:20px 12px">这个分类下还没有菜品</div>`); // 处理 : `<div class="empty" style="pa…
  } // 结束当前代码块

  /* 以下多行模板生成「菜品 Admin Area HTML」的页面 HTML 结构 */
  return `<div class="dish-menu">
    <div class="dish-cat-list">${cats.map((c) => `<button type="button" class="dish-cat-btn ${!kw && c === cur ? 'active' : ''}" onclick="setDishAdminCat('${c === STAR_CAT ? STAR_CAT : esc(c).replace(/'/g, '\\\'') }')">
        <span class="cat-name">${esc(c)}</span><span class="cat-n">${counts[c] || 0}</span>
      </button>`).join('')}</div>
    <div class="dish-pane">
      <div class="dish-pane-head" style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <h3>${kw ? '搜索：' + esc(kw) : esc(cur)}</h3>
        <div style="display:flex;align-items:center;gap:10px">
          ${!kw ? `<button type="button" class="btn btn-ghost btn-sm" onclick="openDishForm('', ${cur === STAR_CAT ? "''" : `'${esc(cur).replace(/'/g, '\\\'')}'`})">＋ 添加到此分类</button>` : ''}
        </div>
      </div>
      ${paneInner}
    </div>
  </div>`;
} // 结束当前代码块

function dishAdminRowHTML(d, visibleList) { // 定义函数 菜品 Admin 行 HTML
  const bulk = bulkOn('dishes'); // 定义常量 bulk，值为 bulk On
  const ids = bulkIds('dishes'); // 定义常量 ID 列表，值为 bulk ID 列表
  const vi = visibleList.findIndex((x) => x.id === d.id); // 定义常量 vi（箭头函数）
  /* 以下多行模板生成「菜品 Admin 行 HTML」的页面 HTML 结构 */
  return `<div class="row-item ${bulk ? 'bulk-on' : ''} ${ids.includes(d.id) ? 'sel' : ''}" style="flex-wrap:wrap">
    ${bulk ? `<input type="checkbox" class="bulk-check" ${ids.includes(d.id) ? 'checked' : ''} onchange="bulkToggleId('dishes','${d.id}')">` : ''}
    <div class="row-main" style="min-width:140px">
      <div class="row-title">${esc(d.name)}${d.id ? `<span class="dish-id" style="margin-left:6px;vertical-align:1px">${esc(d.id)}</span>` : ''}${(ui.dishAdminSearch || ui.dishAdminCat === STAR_CAT) && d.category ? `<span class="tag">${esc(d.category)}</span>` : ''}</div>
    </div>
    <div class="row-price">${fmt(d.price)}</div>
    <div class="row-actions" style="flex-wrap:wrap">
      <button type="button" class="btn btn-ghost btn-sm ${d.star ? 'star-on' : ''}" style="min-width:34px;font-size:15px;padding:4px 8px;line-height:1.2" onclick="toggleDishStar('${d.id}')" aria-label="设为常用" title="${d.star ? '取消常用星标' : '设为常用（加入「★ 常用」）'}">${d.star ? '★' : '☆'}</button>
      <button type="button" class="btn btn-ghost btn-sm move-btn" onclick="moveDishVisible('${d.id}',-1)" aria-label="上移" ${vi <= 0 ? 'disabled' : ''}>↑</button>
      <button type="button" class="btn btn-ghost btn-sm move-btn" onclick="moveDishVisible('${d.id}',1)" aria-label="下移" ${vi < 0 || vi >= visibleList.length - 1 ? 'disabled' : ''}>↓</button>
      <button type="button" class="btn btn-ghost btn-sm" onclick="openDishForm('${d.id}')">编辑</button>
      <button type="button" class="btn btn-danger-ghost btn-sm" onclick="deleteDish('${d.id}')">删除</button>
    </div>
  </div>`;
} // 结束当前代码块

function renderDishAdminArea() { // 定义函数 渲染 菜品 Admin Area
  const el = document.getElementById('dishAdminArea'); // 定义常量 el，值为 获取 id 为 dishAdminArea 的元素
  if (el) el.innerHTML = dishAdminAreaHTML(); // 如果 el el.innerHTML = 菜品AdminAreaHTML 则执行
  const bb = document.getElementById('dishBulkBar'); // 定义常量 bb，值为 获取 id 为 dishBulkBar 的元素
  if (bb && bulkOn('dishes')) bb.innerHTML = bulkBarHTML('dishes', dishAdminList().map((d) => d.id)); // 如果 bb 存在，且 bulkOn '菜品列表' bb.innerHTML = bulk… 则执行
} // 结束当前代码块
function setDishAdminCat(c) { ui.dishAdminCat = c; ui.dishAdminSearch = ''; const si = document.querySelector('input[oninput*="onDishAdminSearch"]'); if (si) si.value = ''; renderDishAdminArea(); } // 定义函数 设置 菜品 Admin Cat
function onDishAdminSearch(v) { ui.dishAdminSearch = v; renderDishAdminArea(); } // 定义函数 on 菜品 Admin 搜索

/* 在当前显示的列表顺序里上移/下移（分类内移动不会串到别的分类去） */
function moveDishVisible(id, delta) { // 定义函数 移动 菜品 Visible
  const visIds = dishAdminList().map((d) => d.id); // 定义常量 vis ID 列表（箭头函数）
  const pos = visIds.indexOf(id); // 定义常量 pos，值为 index Of
  const target = pos + delta; // 定义常量 target，值为 pos + delta
  if (pos < 0 || target < 0 || target >= visIds.length) return; // 如果 pos 小于 0，或 target 小于 0，或 target 不小于 vis Ids.length 则执行
  const g1 = db.dishes.findIndex((d) => d.id === id); // 定义常量 g1（箭头函数）
  const g2 = db.dishes.findIndex((d) => d.id === visIds[target]); // 定义常量 g2（箭头函数）
  if (g1 < 0 || g2 < 0) return; // 如果 g1 小于 0，或 g2 小于 0 则执行
  const t = db.dishes[g1]; db.dishes[g1] = db.dishes[g2]; db.dishes[g2] = t; // 定义常量 t，值为 db.菜品列表[g1]; db.菜品列表[g1] = db…
  save(); // 保存数据到本地并安排同步
  renderDishAdminArea(); // 调用 渲染 菜品 Admin Area
} // 结束当前代码块

function moveDish(id, delta) { // 定义函数 移动 菜品
  const list = db.dishes; // 定义常量 列表，值为 db.菜品列表
  const i = list.findIndex((x) => x.id === id); // 定义常量 i（箭头函数）
  const j = i + delta; // 定义常量 j，值为 i + delta
  if (i < 0 || j < 0 || j >= list.length) return; // 如果 i 小于 0，或 j 小于 0，或 j 不小于 list.length 则执行
  const t = list[i]; list[i] = list[j]; list[j] = t; // 定义常量 t，值为 列表[i]; 列表[i] = 列表[j]; 列表[j] =…
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
} // 结束当前代码块

function openDishForm(id, presetCat) { // 定义函数 打开 菜品 表单
  const d = id ? db.dishes.find((x) => x.id === id) : null; // 定义常量 d，值为 ID ? db.菜品列表.find((x) => x.ID…
  openFormModal({ // 调用 打开 表单 弹窗
    title: d ? '编辑菜品' : '添加菜品', // 属性 标题：d ? '编辑菜品' : '添加菜品'
    fields: [ // 属性 fields：列表数据
      { key: 'name', label: '菜品名称', placeholder: '如：鸡柳卷饼（6元）' }, // 处理 { 键: '名称', label: '菜品名称', place…
      { key: 'category', label: '分类（选填）', placeholder: '如：炒面类 / 炒河粉类 / 炒年糕类' }, // 处理 { 键: 'category', label: '分类（选填）…
      { key: 'price', label: '单价（元）', type: 'number', placeholder: '0.00' } // 处理 { 键: '价格', label: '单价（元）', type…
    ], // 处理 ],
    values: d ? { name: d.name, category: d.category || '', price: String(d.price) } : { name: '', category: presetCat || '', price: '' }, // 处理 values: d ? { 名称: d.名称, categor…
    onSubmit(out) { // 调用 on Submit
      if (!out.name) { toast('请填写菜品名称'); return false; } // 如果 !out.名称 轻提示 '请填写菜品名称' 则执行
      const price = Number(out.price); // 定义常量 价格，值为 Number
      if (out.price === '' || !isFinite(price) || price <= 0) { toast('请填写大于 0 的单价'); return false; } // 如果 out.price 等于 ，或 !是否为Finite 价格，或 价格 小于 = 0) { toast(… 则执行
      if (d) { d.name = out.name; d.category = out.category; d.price = r2(price); delete d.flavor; } // 如果 d d.名称 = out.名称; d.category = out… 则执行
      else db.dishes.push({ id: uid('d_'), name: out.name, category: out.category, price: r2(price) }); // 向数组追加元素
      save(); // 保存数据到本地并安排同步
      render(); // 重新渲染当前视图
      toast(d ? '菜品已更新' : '菜品已添加'); // 调用 轻提示
      return true; // 返回 true
    } // 结束当前代码块
  }); // 结束回调或链式调用
} // 结束当前代码块

function deleteDish(id) { // 定义函数 删除 菜品
  const d = db.dishes.find((x) => x.id === id); // 定义常量 d（箭头函数）
  if (!d) return; // 如果 d 不存在 则执行
  if (!confirm(`确定删除菜品「${d.name}」吗？已生成的历史订单不受影响。`)) return; // 如果 !确认 `确定删除菜品「 d.名称 」吗？已生成的历史订单不受影响… 则执行
  db.dishes = db.dishes.filter((x) => x.id !== id); // 按条件过滤数组
  ui.form.cart = cartLines().filter((l) => l.dishId !== id); // 按条件过滤数组
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
  toast('菜品已删除'); // 提示用户：菜品已删除
} // 结束当前代码块

/* =========================================================
   视图：顾客
   ========================================================= */
function viewCustomers() { // 定义函数 视图 顾客列表
  const total = db.customers.length; // 定义常量 合计，值为 db.顾客列表.length
  const orderCount = (id) => db.orders.filter((o) => o.customerId === id).length; // 定义常量 订单 统计（箭头函数）
  const bulk = bulkOn('customers'); // 定义常量 bulk，值为 bulk On
  const ids = bulkIds('customers'); // 定义常量 ID 列表，值为 bulk ID 列表
  /* 以下多行模板生成「视图 顾客列表」的页面 HTML 结构 */
  return `
  <div class="page-head"><h1>顾客管理</h1>
  </div>
  <div class="manage-head">
    <div style="font-size:13.5px;color:#77837a">共 ${total} 位顾客</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      ${total ? `<button type="button" class="btn ${bulk ? 'btn-primary' : 'btn-ghost'}" onclick="bulkToggleMode('customers')">${bulk ? '退出批量' : '批量管理'}</button>` : ''}
      <button type="button" class="btn btn-primary" onclick="openCustomerForm()">＋ 添加顾客</button>
    </div>
  </div>
  ${bulk ? bulkBarHTML('customers', db.customers.map((c) => c.id)) : ''}
  ${total
    ? `<div class="table-card">${db.customers.map((c, idx) => `
        <div class="row-item ${bulk ? 'bulk-on' : ''} ${ids.includes(c.id) ? 'sel' : ''}">
          ${bulk ? `<input type="checkbox" class="bulk-check" ${ids.includes(c.id) ? 'checked' : ''} onchange="bulkToggleId('customers','${c.id}')">` : ''}
          <span class="avatar">${esc(initial(c.name))}</span>
          <div class="row-main">
            <div class="row-title">${esc(c.name)}</div>
            <div class="row-sub">${[c.phone ? '电话：' + esc(c.phone) : '', c.note ? '备注：' + esc(c.note) : '', '历史订单 ' + orderCount(c.id) + ' 笔'].filter(Boolean).join(' · ')}</div>
          </div>
          <div class="row-actions">
            <button type="button" class="btn btn-ghost btn-sm move-btn" onclick="moveCustomer('${c.id}',-1)" aria-label="上移" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="btn btn-ghost btn-sm move-btn" onclick="moveCustomer('${c.id}',1)" aria-label="下移" ${idx === db.customers.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="openCustomerForm('${c.id}')">编辑</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" onclick="deleteCustomer('${c.id}')">删除</button>
          </div>
        </div>`).join('')}</div>`
    : `<div class="empty"><strong>还没有顾客</strong>点击右上角「添加顾客」，把固定顾客建好，点单时就能直接点选。</div>`}`;
} // 结束当前代码块

function openCustomerForm(id) { // 定义函数 打开 顾客 表单
  const c = id ? db.customers.find((x) => x.id === id) : null; // 定义常量 c，值为 ID ? db.顾客列表.find((x) => x.ID…
  openFormModal({ // 调用 打开 表单 弹窗
    title: c ? '编辑顾客' : '添加顾客', // 属性 标题：c ? '编辑顾客' : '添加顾客'
    fields: [ // 属性 fields：列表数据
      { key: 'name', label: '顾客姓名 / 称呼', placeholder: '如：陈阿姨' }, // 处理 { 键: '名称', label: '顾客姓名 / 称呼', …
      { key: 'phone', label: '联系电话（选填）', placeholder: '' }, // 处理 { 键: '电话', label: '联系电话（选填）', p…
      { key: 'note', label: '顾客备注（选填）', type: 'textarea', placeholder: '如：口味清淡、不吃香菜' } // 处理 { 键: '备注', label: '顾客备注（选填）', t…
    ], // 处理 ],
    values: c ? { name: c.name, phone: c.phone || '', note: c.note || '' } : { name: '', phone: '', note: '' }, // 属性 values：c ? { 名称: c.名称, 电话: c.电话 || '…
    onSubmit(out) { // 调用 on Submit
      const name = String(out.name || '').trim(); // 顾客姓名去掉首尾空白
      if (!name) { toast('请填写顾客姓名或称呼'); return false; } // 如果 !名称 轻提示 '请填写顾客姓名或称呼' 则执行
      const newId = customerIdFromName(name); // 顾客 ID = 姓名 SHA-256 前 8 位
      if (db.customers.some((x) => x.id === newId && (!c || x.id !== c.id))) { toast('已经存在同名顾客（顾客 ID 相同）'); return false; } // 防止同名顾客 ID 冲突
      if (c) { // 如果 c 存在 则执行
        const oldId = c.id; // 旧 ID（改名时同步迁移关联数据）
        c.name = name; c.phone = out.phone; c.note = out.note;
        if (oldId !== newId) { // 姓名变化 → 顾客 ID 跟着重算
          c.id = newId;
          remapCustomerRefs({ [oldId]: newId });
          ui.form.customerIds = (ui.form.customerIds || []).map((x) => (x === oldId ? newId : x)); // 表单已选顾客同步换新 ID
        }
      } else db.customers.push({ id: newId, name, phone: out.phone, note: out.note }); // 向数组追加元素
      save(); // 保存数据到本地并安排同步
      render(); // 重新渲染当前视图
      toast(c ? '顾客已更新' : '顾客已添加'); // 调用 轻提示
      return true; // 返回 true
    } // 结束当前代码块
  }); // 结束回调或链式调用
} // 结束当前代码块

function moveCustomer(id, delta) { // 定义函数 移动 顾客
  const list = db.customers; // 定义常量 列表，值为 db.顾客列表
  const i = list.findIndex((x) => x.id === id); // 定义常量 i（箭头函数）
  const j = i + delta; // 定义常量 j，值为 i + delta
  if (i < 0 || j < 0 || j >= list.length) return; // 如果 i 小于 0，或 j 小于 0，或 j 不小于 list.length 则执行
  const t = list[i]; list[i] = list[j]; list[j] = t; // 定义常量 t，值为 列表[i]; 列表[i] = 列表[j]; 列表[j] =…
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
} // 结束当前代码块

function deleteCustomer(id) { // 定义函数 删除 顾客
  const c = db.customers.find((x) => x.id === id); // 定义常量 c（箭头函数）
  if (!c) return; // 如果 c 不存在 则执行
  if (!confirm(`确定删除顾客「${c.name}」吗？历史订单和结算记录仍会保留。`)) return; // 如果 !确认 `确定删除顾客「 c.名称 」吗？历史订单和结算记录仍会保… 则执行
  db.customers = db.customers.filter((x) => x.id !== id); // 按条件过滤数组
  ui.form.customerIds = (ui.form.customerIds || []).filter((x) => x !== id); // 按条件过滤数组
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
  toast('顾客已删除，历史订单仍保留'); // 提示用户：顾客已删除，历史订单仍保留
} // 结束当前代码块

/* =========================================================
   视图：口味
   ========================================================= */
/* ===== 格式配置文件（CSV）：可导出 / 导入 / 直接手改或交给豆包修改；存于 db.settings，随云同步一起同步 ===== */
