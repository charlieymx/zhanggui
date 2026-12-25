/* 批量管理（菜品 / 顾客 / 口味 / 订单） */
/* =========================================================
   批量管理（菜品 / 顾客 / 口味 / 订单 共用）
   ========================================================= */
function bulkInit() { if (!ui.bulk || !Array.isArray(ui.bulk.ids)) ui.bulk = { kind: '', ids: [] }; return ui.bulk; } // 定义函数 bulk 初始化
function bulkOn(kind) { return bulkInit().kind === kind; } // 定义函数 bulk On
function bulkIds(kind) { return bulkOn(kind) ? bulkInit().ids : []; } // 定义函数 bulk ID 列表
function bulkToggleMode(kind) { // 定义函数 bulk 切换 Mode
  const b = bulkInit(); // 定义常量 b，值为 bulk 初始化
  if (b.kind === kind) { ui.bulk = { kind: '', ids: [] }; } // 如果 b.kind 等于 kind 则执行
  else { ui.bulk = { kind, ids: [] }; } // 否则执行以下分支
  render(); // 重新渲染当前视图
} // 结束当前代码块
function bulkToggleId(kind, id) { // 定义函数 bulk 切换 ID
  const b = bulkInit(); // 定义常量 b，值为 bulk 初始化
  if (b.kind !== kind) return; // 如果 b.kind 不等于 kind 则执行
  const i = b.ids.indexOf(id); // 定义常量 i，值为 index Of
  if (i >= 0) b.ids.splice(i, 1); else b.ids.push(id); // 如果 i 不小于 0) b.ids.splice(i, 1); else b.ids.push(id 则执行
  render(); // 重新渲染当前视图
} // 结束当前代码块
/* 订单页已按「顾客+配送日」合并成账单卡：勾一下选整张账单里的全部订单 */
function bulkToggleOrderIds(ids) { // 定义函数 bulk 切换 订单 ID 列表
  const b = bulkInit(); // 定义常量 b，值为 bulk 初始化
  if (b.kind !== 'orders') return; // 如果 b.kind 不等于 orders 则执行
  const allOn = ids.length > 0 && ids.every((id) => b.ids.includes(id)); // 定义常量 全部 On（箭头函数）
  if (allOn) b.ids = b.ids.filter((x) => !ids.includes(x)); // 如果 全部On b.ID 列表 = b.ID 列表.筛选 x => !I… 则执行
  else ids.forEach((id) => { if (!b.ids.includes(id)) b.ids.push(id); }); // 遍历数组逐项处理
  render(); // 重新渲染当前视图
} // 结束当前代码块
function bulkSelectAll(kind, allIds) { // 定义函数 bulk 选择 全部
  const b = bulkInit(); // 定义常量 b，值为 bulk 初始化
  if (b.kind !== kind) return; // 如果 b.kind 不等于 kind 则执行
  b.ids = allIds.every((id) => b.ids.includes(id)) ? [] : allIds.slice(); // 判断是否全部符合条件
  render(); // 重新渲染当前视图
} // 结束当前代码块
function bulkMoveList(list, ids, delta) { // 定义函数 bulk 移动 列表
  const set = new Set(ids); // 定义常量 设置，值为 新建 设置(ID 列表)
  if (delta < 0) { // 如果 delta 小于 0 则执行
    for (let i = 1; i < list.length; i++) { // 遍历 let i = 1; i < 列表.length; i++
      if (set.has(list[i].id) && !set.has(list[i - 1].id)) { const t = list[i - 1]; list[i - 1] = list[i]; list[i] = t; } // 如果 设置.是否包含 列表[i].ID，且 !设置.是否包含 列表[i - 1].ID 则执行
    } // 结束当前代码块
  } else { // 否则执行以下分支
    for (let i = list.length - 2; i >= 0; i--) { // 遍历 let i = 列表.length - 2; i >= 0; i--
      if (set.has(list[i].id) && !set.has(list[i + 1].id)) { const t = list[i + 1]; list[i + 1] = list[i]; list[i] = t; } // 如果 设置.是否包含 列表[i].ID，且 !设置.是否包含 列表[i + 1].ID 则执行
    } // 结束当前代码块
  } // 结束当前代码块
} // 结束当前代码块
function bulkMove(kind, delta) { // 定义函数 bulk 移动
  const ids = bulkIds(kind); // 定义常量 ID 列表，值为 bulk ID 列表
  if (!ids.length) { toast('先勾选要移动的条目'); return; } // 如果 !ID 列表.length 轻提示 '先勾选要移动的条目' 则执行
  const list = kind === 'dishes' ? db.dishes : kind === 'customers' ? db.customers : kind === 'remarks' ? db.flavors : null; // 定义常量 列表，值为 kind === '菜品列表' ? db.菜品列表 : k…
  if (!list) return; // 如果 列表 不存在 则执行
  bulkMoveList(list, ids, delta); // 调用 bulk 移动 列表
  save(); // 保存数据到本地并安排同步
  render(); // 重新渲染当前视图
} // 结束当前代码块
function bulkDelete(kind) { // 定义函数 bulk 删除
  const ids = bulkIds(kind); // 定义常量 ID 列表，值为 bulk ID 列表
  if (!ids.length) { toast('先勾选要删除的条目'); return; } // 如果 !ID 列表.length 轻提示 '先勾选要删除的条目' 则执行
  const n = ids.length; // 定义常量 n，值为 ID 列表.length
  if (kind === 'orders') { // 如果 kind 等于 orders 则执行
    moveOrdersToTrash(ids); // 调用 移动 订单列表 To 回收站
    ui.bulk = { kind: 'orders', ids: [] }; // 更新 ui.bulk：对象数据
    save(); render(); // 保存数据到本地并安排同步
    toast(`已将 ${n} 笔订单移入回收站（可恢复）`); // 提示用户：已将 ${n} 笔订单移入回收站（可恢复）
    return; // 直接返回，结束当前函数
  } // 结束当前代码块
  if (kind === 'dishes') { // 如果 kind 等于 dishes 则执行
    if (!confirm(`确定删除选中的 ${n} 道菜品吗？已生成的历史订单不受影响。`)) return; // 如果 !确认 `确定删除选中的 n 道菜品吗？已生成的历史订单不受影响。` 则执行
    db.dishes = db.dishes.filter((d) => !ids.includes(d.id)); // 按条件过滤数组
    ui.form.cart = cartLines().filter((l) => !ids.includes(l.dishId)); // 按条件过滤数组
    ui.bulk = { kind: 'dishes', ids: [] }; // 更新 ui.bulk：对象数据
    save(); render(); // 保存数据到本地并安排同步
    toast(`已删除 ${n} 道菜品`); // 提示用户：已删除 ${n} 道菜品
    return; // 直接返回，结束当前函数
  } // 结束当前代码块
  if (kind === 'customers') { // 如果 kind 等于 customers 则执行
    if (!confirm(`确定删除选中的 ${n} 位顾客吗？历史订单与结算记录仍会保留。`)) return; // 如果 !确认 `确定删除选中的 n 位顾客吗？历史订单与结算记录仍会保留… 则执行
    db.customers = db.customers.filter((c) => !ids.includes(c.id)); // 按条件过滤数组
    ui.form.customerIds = (ui.form.customerIds || []).filter((x) => !ids.includes(x)); // 按条件过滤数组
    ui.bulk = { kind: 'customers', ids: [] }; // 更新 ui.bulk：对象数据
    save(); render(); // 保存数据到本地并安排同步
    toast(`已删除 ${n} 位顾客`); // 提示用户：已删除 ${n} 位顾客
    return; // 直接返回，结束当前函数
  } // 结束当前代码块
  if (kind === 'remarks') { // 如果 kind 等于 remarks 则执行
    if (!confirm(`确定删除选中的 ${n} 条口味吗？`)) return; // 如果 !确认 `确定删除选中的 n 条口味吗？` 则执行
    const removed = db.flavors.filter((r) => ids.includes(r.id)).map((r) => r.text); // 定义常量 removed（箭头函数）
    db.flavors = db.flavors.filter((r) => !ids.includes(r.id)); // 按条件过滤数组
    ui.form.chips = (ui.form.chips || []).filter((t) => !removed.includes(t)); // 按条件过滤数组
    ui.bulk = { kind: 'remarks', ids: [] }; // 更新 ui.bulk：对象数据
    save(); render(); // 保存数据到本地并安排同步
    toast(`已删除 ${n} 条口味`); // 提示用户：已删除 ${n} 条口味
  } // 结束当前代码块
} // 结束当前代码块
/* 批量确认收款：按应收金额原价入账，不填小费 */
function bulkPayOrders() { // 定义函数 bulk 收款 订单列表
  const ids = bulkIds('orders'); // 定义常量 ID 列表，值为 bulk ID 列表
  const list = db.orders.filter((o) => ids.includes(o.id) && o.status === 'pending'); // 定义常量 列表（箭头函数）
  if (!list.length) { toast('选中的订单里没有待收款单'); return; } // 如果 !列表.length 轻提示 '选中的订单里没有待收款单' 则执行
  const sum = list.reduce((a, o) => a + Number(o.total || 0), 0); // 定义常量 sum（箭头函数）
  if (!confirm(`把选中的 ${list.length} 笔待收款单按应收原价（合计 ${fmt(sum)}）确认收款？`)) return; // 如果 !确认 `把选中的 列表.length 笔待收款单按应收原价（合计… 则执行
  const now = bjISO(); // 定义常量 now，值为 bj ISO
  list.forEach((o) => { o.status = 'paid'; o.received = r2(o.total); o.paidAt = now; }); // 遍历数组逐项处理
  ui.bulk = { kind: 'orders', ids: [] }; // 更新 ui.bulk：对象数据
  save(); render(); // 保存数据到本地并安排同步
  toast(`已确认收款 ${list.length} 笔，合计 ${fmt(sum)}`); // 提示用户：已确认收款 ${list.length} 笔，合计…
} // 结束当前代码块
function bulkBarHTML(kind, allIds, extra) { // 定义函数 bulk Bar HTML
  const ids = bulkIds(kind); // 定义常量 ID 列表，值为 bulk ID 列表
  const allOn = allIds.length > 0 && allIds.every((id) => ids.includes(id)); // 定义常量 全部 On（箭头函数）
  /* 以下多行模板生成「bulk Bar HTML」的页面 HTML 结构 */
  return `<div class="bulk-bar">
    <span class="bulk-count">已选 ${ids.length} / ${allIds.length}</span>
    <button type="button" class="btn btn-ghost btn-sm" onclick="bulkSelectAll('${kind}', ${JSON.stringify(allIds).replace(/"/g, '&quot;')})">${allOn ? '取消全选' : '全选'}</button>
    ${extra || ''}
    <button type="button" class="btn btn-ghost btn-sm" onclick="bulkMove('${kind}',-1)">↑ 上移</button>
    <button type="button" class="btn btn-ghost btn-sm" onclick="bulkMove('${kind}',1)">↓ 下移</button>
    <button type="button" class="btn btn-danger-ghost btn-sm" onclick="bulkDelete('${kind}')">批量删除</button>
    <button type="button" class="btn btn-ghost btn-sm" onclick="bulkToggleMode('${kind}')">完成</button>
  </div>`;
} // 结束当前代码块

/* 点单页：这位顾客今天有没有点过单（按今天录入的订单算） */
function orderedToday(customerId) { // 定义函数 ordered 今天
  const today = dateKey(new Date()); // 定义常量 今天，值为 日期 键
  return db.orders.some((o) => o.customerId === customerId && o.createdAt && dateKey(new Date(o.createdAt)) === today); // 返回 some
} // 结束当前代码块
/* 今天（按下单日期）该顾客已点的菜品总份数，写在绿点/灰点里 */
function todayDishCount(customerId) { // 定义函数 今天 菜品 统计
  const today = dateKey(new Date()); // 定义常量 今天，值为 日期 键
  return db.orders.filter((o) => o.customerId === customerId && o.createdAt && dateKey(new Date(o.createdAt)) === today) // 返回 筛选
    .reduce((sum, o) => sum + (o.items || []).reduce((a, it) => a + (Number(it.qty) || 0), 0), 0); // 归并计算数组
} // 结束当前代码块

