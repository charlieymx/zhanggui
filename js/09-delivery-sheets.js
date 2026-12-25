/* 点菜单（按商家 / 全部） */
/* =========================================================
   点菜单
   ========================================================= */
function deliverySheetData(dates) { // 定义函数 配送 点菜单 数据
  const useDates = (dates && dates.length) ? dates : deliveryDates(); // 定义常量 use Dates，值为 (dates && dates.length) ? dat…
  const days = []; // 定义常量 days 列表
  useDates.forEach((dk) => { // 遍历数组逐项处理
    const list = db.orders.filter((o) => o.deliverAt && String(o.deliverAt).split('T')[0] === dk); // 定义常量 列表（箭头函数）
    if (!list.length) return; // 如果 列表 为空 则执行
    const groups = {}; // 定义常量 groups 对象
    list.forEach((o) => { // 遍历数组逐项处理
      const t = String(o.deliverAt).split('T')[1] || '—'; // 定义常量 t，值为 String
      (groups[t] = groups[t] || []).push(o); // 向数组追加元素
    }); // 结束回调或链式调用
    const times = Object.keys(groups).sort().map((t) => ({ // 定义常量 times（箭头函数）
      time: t, // 属性 时间：t
      orders: groups[t].slice().sort((a, b) => String(a.customerName).localeCompare(String(b.customerName), 'zh')) // 对数组排序
    })); // 处理 }));
    const all = list.slice(); // 定义常量 全部，值为 slice
    days.push({ // 向数组追加元素
      date: dk, // 属性 日期：dk
      times, // 处理 times,
      orderCount: all.length, // 属性 订单 统计：全部.length
      qty: all.reduce((s, o) => s + (o.items || []).reduce((x, i) => x + i.qty, 0), 0), // 归并计算数组
      amount: r2(all.reduce((s, o) => s + o.total, 0)), // 归并计算数组
      pendingCount: all.filter((o) => o.status === 'pending').length // 按条件过滤数组
    }); // 结束回调或链式调用
  }); // 结束回调或链式调用
  return days; // 返回 days
} // 结束当前代码块

/* ---------- 商家：菜品按分类归到商家，点菜单按商家各出一张 ---------- */
const SHOP_BY_CATEGORY = { // 定义常量 商家 BY CATEGORY 对象
  '卷饼': '鸡柳卷饼', // 处理 '卷饼': '鸡柳卷饼',
  '饭团': '饭团', // 处理 '饭团': '饭团',
  '鸡蛋饼': '鸡蛋饼', // 处理 '鸡蛋饼': '鸡蛋饼',
  '水饺类': '天旺', // 处理 '水饺类': '天旺',
  '炒饭类': '天旺', // 处理 '炒饭类': '天旺',
  '炒面类': '天旺', // 处理 '炒面类': '天旺',
  '炒河粉类': '天旺', // 处理 '炒河粉类': '天旺',
  '炒年糕类': '天旺', // 处理 '炒年糕类': '天旺',
  '饮料': '饮料' // 处理 '饮料': '饮料'
}; // 结束回调或链式调用

function dishShop(dish) { // 定义函数 菜品 商家
  if (!dish) return '其他'; // 如果 菜品 不存在 则执行
  if (dish.shop) return String(dish.shop); // 如果 菜品.商家 return String 菜品.商家 则执行
  const cat = dish.category || '未分类'; // 定义常量 cat，值为 菜品.category || '未分类'
  return SHOP_BY_CATEGORY[cat] || cat; // 返回 商家BYCATEGORY[cat] || cat
} // 结束当前代码块

function dishOfItem(it) { // 定义函数 菜品 Of 菜品条目
  return db.dishes.find((d) => d.id === it.dishId) || db.dishes.find((d) => d.name === it.name) || null; // 返回 find
} // 结束当前代码块

function isDrinkDish(d) { const c = String((d && d.category) || ''); const s = String(dishShop(d) || ''); return !!d && (c.indexOf('饮料') >= 0 || c.indexOf('饮品') >= 0 || s === '饮料' || s === '饮品'); } // 定义函数 是否为 Drink 菜品
function ssrShopForOrder(o) { // 定义函数 ssr 商家 For 订单
  const set = []; // 定义常量 设置 列表
  ((o && o.items) || []).forEach((x) => { // 遍历数组逐项处理
    if (isSsrName(x.name)) return; // 如果 是否为Ssr名称 x.名称 则执行
    const sh = (x && x.shop) ? String(x.shop) : dishShop(dishOfItem(x)); // 定义常量 sh，值为 (x && x.商家) ? String(x.商家) : …
    if (sh && sh !== '饮料' && sh !== '饮品' && !set.includes(sh)) set.push(sh); // 如果 sh 存在，且 sh 不等于 饮料，且 sh 不等于 饮品，且 !设置.includes sh 设置.… 则执行
  }); // 结束回调或链式调用
  /* 只点了一个商家 → 酸酸乳算那个商家；点了多个商家（或没点别的）→ 全部算鸡蛋饼 */
  return set.length === 1 ? set[0] : '鸡蛋饼'; // 返回 设置.length === 1 ? 设置[0] : '鸡蛋…
} // 结束当前代码块
function itemShop(it, o) { // 定义函数 菜品条目 商家
  if (it && isSsrName(it.name)) return ssrShopForOrder(o); // 如果 it 存在，且 是否为Ssr名称 it.名称 return ssr商家For订单 o 则执行
  return (it && it.shop) ? String(it.shop) : dishShop(dishOfItem(it)); // 返回 (it && it.商家) ? String(it.商家)…
} // 结束当前代码块
function orderItemsInShop(o, shop) { // 定义函数 订单 菜品条目 In 商家
  return (o.items || []).filter((it) => itemShop(it, o) === shop); // 返回 (o.菜品条目 || []).筛选((it) => 菜品条…
} // 结束当前代码块

function merchantsInDates(dates) { // 定义函数 merchants In Dates
  const useDates = (dates && dates.length) ? dates : deliveryDates(); // 定义常量 use Dates，值为 (dates && dates.length) ? dat…
  const set = new Set(); // 定义常量 设置，值为 新建 设置()
  db.orders.forEach((o) => { // 遍历数组逐项处理
    if (!o.deliverAt) return; // 如果 o.deliver At 不存在 则执行
    if (!useDates.includes(String(o.deliverAt).split('T')[0])) return; // 如果 !useDates.includes String o.配送At … 则执行
    (o.items || []).forEach((it) => set.add(itemShop(it, o))); // 遍历数组逐项处理
  }); // 结束回调或链式调用
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh')); // 返回 from
} // 结束当前代码块

function shopSheetData(dates, shop) { // 定义函数 商家 点菜单 数据
  const srcOrders = window.__demoSheetOrders || db.orders; // 定义常量 src 订单列表，值为 window.demo点菜单订单列表 || db.订单列表
  const useDates = (dates && dates.length) ? dates : deliveryDates(); // 定义常量 use Dates，值为 (dates && dates.length) ? dat…
  const days = []; // 定义常量 days 列表
  useDates.forEach((dk) => { // 遍历数组逐项处理
    const list = srcOrders.filter((o) => { // 定义常量 列表（箭头函数）
      if (!o.deliverAt) return false; // 如果 o.deliver At 不存在 则执行
      if (String(o.deliverAt).split('T')[0] !== dk) return false; // 如果 String o.配送At .split 'T' [0] !== … 则执行
      return orderItemsInShop(o, shop).length > 0; // 返回 订单 菜品条目 In 商家
    }); // 结束回调或链式调用
    if (!list.length) return; // 如果 列表 为空 则执行
    const groups = {}; // 定义常量 groups 对象
    list.forEach((o) => { // 遍历数组逐项处理
      const t = String(o.deliverAt).split('T')[1] || '—'; // 定义常量 t，值为 String
      (groups[t] = groups[t] || []).push(o); // 向数组追加元素
    }); // 结束回调或链式调用
    const times = Object.keys(groups).sort().map((t) => { // 定义常量 times（箭头函数）
      const rows = groups[t].slice() // 定义常量 行，值为 groups[t].slice()
        .sort((a, b) => String(a.customerName).localeCompare(String(b.customerName), 'zh')) // 对数组排序
        .map((o) => { // 逐项转换生成新数组
          const items = orderItemsInShop(o, shop); // 定义常量 菜品条目，值为 订单 菜品条目 In 商家
          return { o, items, qty: items.reduce((s, i) => s + i.qty, 0), amount: r2(items.reduce((s, i) => s + i.price * i.qty, 0)) }; // 返回 对象数据
        }); // 结束回调或链式调用
      return { time: t, rows, qty: rows.reduce((s, r) => s + r.qty, 0) }; // 返回 对象数据
    }); // 结束回调或链式调用
    days.push({ // 向数组追加元素
      date: dk, // 属性 日期：dk
      times, // 处理 times,
      orderCount: list.length, // 属性 订单 统计：列表.length
      qty: times.reduce((s, g) => s + g.qty, 0), // 归并计算数组
      amount: r2(times.reduce((s, g) => s + g.rows.reduce((x, r) => x + r.amount, 0), 0)), // 归并计算数组
      pendingCount: list.filter((o) => o.status === 'pending').length // 按条件过滤数组
    }); // 结束回调或链式调用
  }); // 结束回调或链式调用
  return days; // 返回 days
} // 结束当前代码块

/* ===== 点菜单排序：一堆一堆的 =====
   先按「类别」排（份数多的类别在前）→ 同类里按「菜品」排（份数多的菜在前）→ 同一道菜再按「口味」排（份数多的口味在前）。 */
function itemCatName(it) { // 定义函数 菜品条目 Cat 名称
  const d = dishOfItem(it); // 定义常量 d，值为 菜品 Of 菜品条目
  return (d && d.category) ? String(d.category) : '未分类'; // 返回 (d && d.category) ? String(d.…
} // 结束当前代码块
function itemFlavorOf(it, o) { // 定义函数 菜品条目 口味 Of
  return String(it.remark || (o && o.remark) || '').trim(); // 返回 String
} // 结束当前代码块
/* 旧订单的口味存在整单 remark 上：启动时迁到每份菜，避免改版后旧订单口味“消失” */
/* 之前被并成口味「酸酸乳」的单 → 变回单独菜品「酸酸乳」2 元，并把多收的 2 元口味加价去掉 */
function migrateSsrFlavorBackToDish() { // 定义函数 migrate Ssr 口味 Back To 菜品
  let changed = 0; // 定义变量 changed，值为 数值 0
  [db.orders || [], db.trashOrders || []].forEach((arr) => { // 遍历数组逐项处理
    arr.forEach((o) => { // 遍历数组逐项处理
      const items = o.items || []; // 定义常量 菜品条目，值为 o.菜品条目 || []
      if (!items.length) return; // 如果 菜品条目 为空 则执行
      let n = 0; // 定义变量 n，值为 数值 0
      items.forEach((it) => { // 遍历数组逐项处理
        const fs = splitRemark(itemFlavorOf(it, o)); // 定义常量 fs，值为 split 备注
        if (!fs.includes(SSR_FLAVOR)) return; // 如果 !fs.includes SSR口味 则执行
        it.remark = fs.filter((x) => x !== SSR_FLAVOR).join('；'); // 按条件过滤数组
        it.price = r2((Number(it.price) || 0) - 2); // 更新 it.price：r2
        n++; // 处理 n++;
      }); // 结束回调或链式调用
      if (!n) return; // 如果 n 不存在 则执行
      const d = (db.dishes || []).find((x) => isSsrName(x.name)); // 定义常量 d（箭头函数）
      for (let i = 0; i < n; i++) items.push({ dishId: d ? d.id : 'YL01', name: SSR_FLAVOR, price: SSR_PRICE, qty: 1, remark: '' }); // 遍历 let i = 0; i < n; i++) 菜品条目.推送({ …
      o.total = r2(items.reduce((s2, x) => s2 + (Number(x.price) || 0) * (Number(x.qty) || 0), 0)); // 归并计算数组
      changed++; // 处理 changed++;
    }); // 结束回调或链式调用
  }); // 结束回调或链式调用
  return changed; // 返回 changed
} // 结束当前代码块
function migrateLegacyOrderFlavors() { // 定义函数 migrate Legacy 订单 口味列表
  let changed = 0; // 定义变量 changed，值为 数值 0
  [db.orders || [], db.trashOrders || []].forEach((arr) => { // 遍历数组逐项处理
    arr.forEach((o) => { // 遍历数组逐项处理
      const legacy = String(o.remark || '').trim(); // 定义常量 legacy，值为 String
      if (!legacy || !(o.items || []).length) return; // 如果 legacy 不存在，或 ! o.菜品条目，或 [] .length 则执行
      let hit = false; // 定义变量 hit，值为 false
      (o.items || []).forEach((it) => { if (!String(it.remark || '').trim()) { it.remark = legacy; hit = true; } }); // 遍历数组逐项处理
      if (hit) { o.remark = ''; changed++; } // 如果 hit 存在 则执行
    }); // 结束回调或链式调用
  }); // 结束回调或链式调用
  if (changed) { try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch (e) {} } // 如果 changed try localStorage.设置菜品条目 S… 则执行
  return changed; // 返回 changed
} // 结束当前代码块
function sheetSlices(orders, shopFilter) { // 定义函数 点菜单 Slices
  const rows = []; // 定义常量 行 列表
  (orders || []).forEach((o) => { // 遍历数组逐项处理
    (o.items || []).forEach((it) => { // 遍历数组逐项处理
      if (shopFilter && itemShop(it, o) !== shopFilter) return; // 如果 商家 筛选 存在，且 菜品条目商家 it, o !== 商家筛选 则执行
      rows.push({ o, it, cat: itemCatName(it), dish: it.name || '—', flavor: itemFlavorOf(it, o), q: Number(it.qty) || 0 }); // 向数组追加元素
    }); // 结束回调或链式调用
  }); // 结束回调或链式调用
  const catQty = {}, dishQty = {}, flavQty = {}; // 定义常量 cat 份数 对象
  rows.forEach((r) => { // 遍历数组逐项处理
    const dk = r.cat + '\u0001' + r.dish; // 定义常量 dk，值为 r.cat + '\u0001' + r.菜品
    const fk = dk + '\u0001' + r.flavor; // 定义常量 fk，值为 dk + '\u0001' + r.口味
    catQty[r.cat] = (catQty[r.cat] || 0) + r.q; // 更新 cat Qty[r.cat]：(cat份数[r.cat] || 0) + r.q
    dishQty[dk] = (dishQty[dk] || 0) + r.q; // 更新 菜品 Qty[dk]：(菜品份数[dk] || 0) + r.q
    flavQty[fk] = (flavQty[fk] || 0) + r.q; // 更新 flav Qty[fk]：(flav份数[fk] || 0) + r.q
  }); // 结束回调或链式调用
  rows.forEach((r) => { // 遍历数组逐项处理
    const dk = r.cat + '\u0001' + r.dish; // 定义常量 dk，值为 r.cat + '\u0001' + r.菜品
    r.catQty = catQty[r.cat] || 0; // 更新 r.cat 份数：cat份数[r.cat] || 0
    r.dishQty = dishQty[dk] || 0; // 更新 r.dish 份数：菜品份数[dk] || 0
    r.flavQty = flavQty[dk + '\u0001' + r.flavor] || 0; // 更新 r.flav 份数：flav份数[dk + '\u0001' + r.口味] …
  }); // 结束回调或链式调用
  rows.sort((a, b) => // 对数组排序
    (b.catQty - a.catQty) || // 处理 (b.cat份数 - a.cat份数) ||
    a.cat.localeCompare(b.cat, 'zh') || // 调用 locale Compare
    (b.dishQty - a.dishQty) || // 处理 (b.菜品份数 - a.菜品份数) ||
    a.dish.localeCompare(b.dish, 'zh') || // 调用 locale Compare
    (b.flavQty - a.flavQty) || // 处理 (b.flav份数 - a.flav份数) ||
    a.flavor.localeCompare(b.flavor, 'zh') || // 调用 locale Compare
    String(a.o.customerName || '').localeCompare(String(b.o.customerName || ''), 'zh')); // 调用 String
  const ids = new Set(); // 定义常量 ID 列表，值为 新建 设置()
  let totalQty = 0; // 定义变量 合计 份数，值为 数值 0
  rows.forEach((r) => { ids.add(r.o.id || (r.o.orderNo || r.o.customerName)); totalQty += r.q; }); // 遍历数组逐项处理
  return { rows, orderCount: ids.size, totalQty }; // 返回 对象数据
} // 结束当前代码块

/* 给商家的点菜单：同一道菜 + 同一口味合并成一行；同菜不同口味要分开列 */
function shopAggRows(orders, shop) { // 定义函数 商家 Agg 行
  const entries = {}; // 定义常量 entries 对象
  const orderIds = new Set(); // 定义常量 订单 ID 列表，值为 新建 设置()
  let totalQty = 0; // 定义变量 合计 份数，值为 数值 0
  (orders || []).forEach((o) => { // 遍历数组逐项处理
    (o.items || []).forEach((it) => { // 遍历数组逐项处理
      if (itemShop(it, o) !== shop) return; // 如果 菜品条目商家 it, o !== 商家 则执行
      const cat = itemCatName(it); // 定义常量 cat，值为 菜品条目 Cat 名称
      const dish = it.name || '—'; // 定义常量 菜品，值为 it.名称 || '—'
      const q = Number(it.qty) || 0; // 定义常量 q，值为 Number
      const flavor = itemFlavorOf(it, o); // 定义常量 口味，值为 菜品条目 口味 Of
      const key = cat + '\u0001' + dish + '\u0001' + flavor; // 定义常量 键，值为 cat + '\u0001' + 菜品 + '\u0001…
      if (!entries[key]) entries[key] = { cat, dish, flavor, qty: 0, names: {}, allPaid: true, orderIds: new Set() }; // 如果 !entries[键] entries[键] = cat, 菜品,… 则执行
      const e = entries[key]; // 定义常量 e，值为 entries[键]
      e.qty += q; // 更新 e.qty：q
      const nm = String(o.customerName || ''); // 定义常量 nm，值为 String
      e.names[nm] = (e.names[nm] || 0) + q; // 更新 e.names[nm]：(e.names[nm] || 0) + q
      if (o.status !== 'paid') e.allPaid = false; // 如果 o.status 不等于 paid 则执行
      e.orderIds.add(o.id || o.orderNo || nm); // 调用 添加
      orderIds.add(o.id || o.orderNo || nm); // 调用 添加
      totalQty += q; // 更新 合计 份数：q
    }); // 结束回调或链式调用
  }); // 结束回调或链式调用
  const catQty = {}, dishQty = {}; // 定义常量 cat 份数 对象
  Object.keys(entries).forEach((k) => { // 遍历数组逐项处理
    const e = entries[k]; // 定义常量 e，值为 entries[k]
    catQty[e.cat] = (catQty[e.cat] || 0) + e.qty; // 更新 cat Qty[e.cat]：(cat份数[e.cat] || 0) + e.份数
    const dk = e.cat + '\u0001' + e.dish; // 定义常量 dk，值为 e.cat + '\u0001' + e.菜品
    dishQty[dk] = (dishQty[dk] || 0) + e.qty; // 更新 菜品 Qty[dk]：(菜品份数[dk] || 0) + e.份数
  }); // 结束回调或链式调用
  const rows = Object.keys(entries).map((k) => { // 定义常量 行（箭头函数）
    const e = entries[k]; // 定义常量 e，值为 entries[k]
    const namesText = Object.keys(e.names).filter(Boolean).map((n) => (e.names[n] > 1 ? n + '×' + e.names[n] : n)).join('、'); // 定义常量 names 文本（箭头函数）
    return { cat: e.cat, dish: e.dish, flavor: e.flavor || '—', q: e.qty, namesText, paid: e.allPaid, catQty: catQty[e.cat] || 0, dishQty: dishQty[e.cat + '\u0001' + e.dish] || 0 }; // 返回 对象数据
  }); // 结束回调或链式调用
  rows.sort((a, b) => (b.catQty - a.catQty) || a.cat.localeCompare(b.cat, 'zh') || (b.dishQty - a.dishQty) || a.dish.localeCompare(b.dish, 'zh') || (b.q - a.q) || a.flavor.localeCompare(b.flavor, 'zh')); // 对数组排序
  rows.sort((a, b) => (isSsrName(a.dish) ? 1 : 0) - (isSsrName(b.dish) ? 1 : 0)); // 对数组排序
  return { rows, orderCount: orderIds.size, totalQty }; // 返回 对象数据
} // 结束当前代码块

function shopSheetHTML(dates, shop, showName) { // 定义函数 商家 点菜单 HTML
  const withName = showName !== false; // 定义常量 with 名称，值为 显示名称 !== false
  const days = shopSheetData(dates, shop); // 定义常量 days，值为 商家 点菜单 数据
  const totalOrders = days.reduce((s, d) => s + d.orderCount, 0); // 定义常量 合计 订单列表（箭头函数）
  const totalQty = days.reduce((s, d) => s + d.qty, 0); // 定义常量 合计 份数（箭头函数）
  const totalAmt = r2(days.reduce((s, d) => s + d.amount, 0)); // 定义常量 合计 Amt（箭头函数）
  const dateLabel = days.length === 1 // 定义常量 日期 Label，值为 days.length === 1
    ? deliverText(days[0].date + 'T00:00').replace(' 00:00', '') // 处理 ? 配送文本(days[0].日期 + 'T00:00').r…
    : (days.length ? `${days[0].date} 至 ${days[days.length - 1].date}` : '—'); // 处理 : (days.length ? `{days[0].日期} …

  const addSt = withName; /* 给商家的点菜单不列「收款」那一栏 */
  const isMob = ensureSettings().sheetOrient === 'mobile'; // 定义常量 是否为 Mob，值为 确保 设置
  const showFlav = ensureSettings().sheetShowFlavor !== false; // 定义常量 显示 Flav，值为 确保 设置
  const showExTime = ensureSettings().showExportTime !== false; // 定义常量 显示 Ex 时间，值为 确保 设置
  const cols = isMob // 定义常量 cols，值为 是否为Mob
    ? (1 + (showFlav ? 1 : 0) + (addSt ? 1 : 0)) // 处理 ? (1 + (显示Flav ? 1 : 0) + (添加St…
    : (2 + (withName ? 1 : 0) + (showFlav ? 1 : 0) + (addSt ? 1 : 0)); // 处理 : (2 + (with名称 ? 1 : 0) + (显示Fl…
  const sheetW = sheetPaperW(); // 定义常量 点菜单 W，值为 点菜单 纸张 W
  const innerW = isMob ? (sheetW - 36) : (sheetW - 88); // 定义常量 inner W，值为 是否为Mob ? (点菜单W - 36) : (点菜单W …
  const u = innerW / 706; // 定义常量 u，值为 innerW / 706
  const wNum = Math.round(38 * u), wCust = Math.round(104 * u), wFlav = isMob ? 114 : Math.round(205 * u), wSt = isMob ? 52 : Math.round(66 * u); // 定义常量 w 编号，值为 round
  const bodyHTML = days.map((d) => { // 定义常量 body HTML（箭头函数）
    const groupsHTML = d.times.map((g) => { // 定义常量 groups HTML（箭头函数）
      const sl = shopAggRows(g.rows.map((r) => r.o), shop); // 定义常量 sl（箭头函数）
      let lastCat = ''; // 定义变量 last Cat，值为 
      let no = 0; // 定义变量 编号，值为 数值 0
      const trs = sl.rows.map((p) => { // 定义常量 trs（箭头函数）
        let head = ''; // 定义变量 head，值为 
        if (p.cat !== lastCat) { // 如果 p.cat 不等于 last Cat 则执行
          lastCat = p.cat; // 更新 last Cat：p.cat
          head = `<tr class="ds-cat"><td colspan="${cols}">${esc(p.cat)} · 共 ${p.catQty} 份</td></tr>`; // 更新 head：`<tr class="ds-cat"><td colsp…
        } // 结束当前代码块
        no += 1; // 更新 编号：数值 1
        if (isMob) { // 如果 是否为 Mob 存在 则执行
          /* 以下多行模板生成「商家 点菜单 HTML」的页面 HTML 结构 */
          return head + `<tr>
              <td class="items"><div>${esc(p.dish)} ×${p.q}</div>${withName ? `<div class="m-sub">${esc(p.namesText)}</div>` : ''}</td>
              ${showFlav ? `<td class="flav">${p.flavor ? esc(p.flavor) : '—'}</td>` : ''}
              ${addSt ? `<td class="st ${p.paid ? 'paid' : ''}">${p.paid ? '已收' : '待收'}</td>` : ''}
            </tr>`;
        } // 结束当前代码块
        /* 以下多行模板生成「商家 点菜单 HTML」的页面 HTML 结构 */
        return head + `<tr>
              <td class="num">${no}</td>
              ${withName ? `<td class="cust">${esc(p.namesText)}</td>` : ''}
              <td class="items">${esc(p.dish)} ×${p.q}</td>
              ${showFlav ? `<td class="flav">${p.flavor ? esc(p.flavor) : '—'}</td>` : ''}
              ${addSt ? `<td class="st ${p.paid ? 'paid' : ''}">${p.paid ? '已收' : '待收'}</td>` : ''}
            </tr>`;
      }).join(''); // 处理 }).join('');
      const headCells = isMob // 定义常量 head Cells，值为 是否为Mob
        ? `<th class="items">菜品${withName ? ' / 顾客' : ''}</th>${showFlav ? `<th class="flav" style="width:${wFlav}px">口味</th>` : ''}${addSt ? `<th class="st" style="width:${wSt}px">收款</th>` : ''}` // 处理 ? `<th class="菜品条目">菜品{with名称 ?…
        : `<th class="num" style="width:${wNum}px">#</th>${withName ? `<th class="cust" style="width:${wCust}px">顾客</th>` : ''}<th class="items">菜品</th>${showFlav ? `<th class="flav" style="width:${wFlav}px">口味</th>` : ''}${addSt ? `<th class="st" style="width:${wSt}px">收款</th>` : ''}`; // 处理 : `<th class="编号" style="宽度:{w编…
      /* 以下多行模板生成「商家 点菜单 HTML」的页面 HTML 结构 */
      return `
      <div class="ds-group">
        <div class="ds-group-head">${g.time}<span>${sl.orderCount} 单 · ${sl.totalQty} 份</span></div>
        <table class="ds-table ds-fixed">
          <thead><tr>${headCells}</tr></thead>
          <tbody>${trs}</tbody>
        </table>
      </div>`;
    }).join(''); // 处理 }).join('');
    return `<div class="ds-day">${deliverText(d.date + 'T00:00').replace(' 00:00', '')}</div>${groupsHTML}`; // 返回 `<div class="ds-日">{配送文本(d.日期…
  }).join(''); // 处理 }).join('');

  /* 以下多行模板生成「商家 点菜单 HTML」的页面 HTML 结构 */
  return `<div class="receipt ds-sheet${isMob ? ' ds-mobile' : ''}" style="width:${sheetW}px;--doc-fs:${sheetFontPx()}px">
    <div class="ds-top">
      <div><div class="ds-sub">ORDER SHEET · 点菜单</div></div>    <div class="ds-no">共 ${totalOrders} 单</div>
    </div>
    <div class="ds-title">点 菜 单</div>
    <div class="ds-shop">商家：${esc(shop)}</div>
    <div class="ds-sum">
      <span>配送日期 <strong>${esc(dateLabel)}</strong></span>
      <span>订单 <strong>${totalOrders}</strong> 单</span>
    </div>
    ${bodyHTML}
    <div class="ds-grand">
      <div class="ds-grand-qty"><span>菜品份数</span><strong>${totalQty}</strong><em>份</em></div>
      <div class="ds-grand-amt"><span>金额</span><strong>${fmt(totalAmt)}</strong></div>
    </div>
    <div class="ds-foot">${showExTime ? `<span>导出时间 ${fmtDateTime(bjISO())}</span>` : '<span></span>'}<span>点菜单 · ${esc(shop)}</span></div>
  </div>`;
} // 结束当前代码块

let deliverySheetDates = null; // 定义变量 配送 点菜单 Dates，值为 null
let deliverySheetShops = []; // 定义变量 配送 点菜单 商家 列表


function openDeliverySheet() { // 定义函数 打开 配送 点菜单
  window.__demoSheetOrders = null; // 更新 window. demo 点菜单 订单列表：null
  const tomorrow = dateKey(addDays(new Date(), 1)); // 定义常量 明天，值为 日期 键
  const dates = ui.ordersDate ? [ui.ordersDate] : [tomorrow]; // 定义常量 dates，值为 ui.订单列表日期 ? [ui.订单列表日期] : [明天]
  const shops = merchantsInDates(dates); // 定义常量 商家，值为 merchants In Dates
  if (!shops.length) { // 如果 商家 为空 则执行
    toast(ui.ordersDate ? '所选日期没有配送订单' : `明天（${deliverText(tomorrow + 'T00:00').replace(' 00:00', '')}）还没有配送订单`); // 调用 轻提示
    return; // 直接返回，结束当前函数
  } // 结束当前代码块
  deliverySheetDates = dates; // 更新 配送 点菜单 Dates：dates
  deliverySheetShops = shops.slice(); // 更新 配送 点菜单 商家：slice
  renderSheetPreviewModal('点菜单预览 · ' + (dates.length === 1 ? esc(deliverText(dates[0] + 'T00:00').replace(' 00:00', '')) : dates.length + ' 天'), false); // 调用 渲染 点菜单 预览 弹窗
} // 结束当前代码块
function renderSheetPreviewModal(title, isDemo) { // 定义函数 渲染 点菜单 预览 弹窗
  /* 以下多行模板生成「渲染 点菜单 预览 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal wide" role="dialog" aria-modal="true" aria-label="点菜单预览">
      <div class="modal-head">
        <h3>${title}</h3>
        <div>
          ${isDemo ? '' : `<button type="button" class="btn btn-ghost btn-sm" onclick="exportDelivery('png')">给商家 · 图片</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="exportDelivery('pdf')">给商家 · PDF</button>`}
          <button type="button" class="modal-close" onclick="closeModal()">✕</button>
        </div>
      </div>
      ${isDemo ? '' : `<div class="ds-shop-bar" id="dsShopBar">
        <span class="deliver-bar-label">商家</span>
        ${merchantsInDates(deliverySheetDates || []).concat(deliverySheetShops.filter((x) => merchantsInDates(deliverySheetDates || []).indexOf(x) < 0)).filter((v, i, a) => a.indexOf(v) === i).map((s) => `<button type="button" class="dv-chip ${deliverySheetShops.includes(s) ? 'active' : ''}" data-shop="${esc(s)}" onclick="toggleShopSheet(this.dataset.shop)">${esc(s)}</button>`).join('')}
      </div>`}
      <div class="ds-live-bar" id="dsLiveBar">${dsLiveBarHTML()}</div>
      <div class="delivery-wrap" id="deliveryWrap">${deliverySheetHTML()}</div>
    </div>
  </div>`;
  fitDeliveryPreview(); // 调用 fit 配送 预览
} // 结束当前代码块

function dsLiveBarHTML() { // 定义函数 ds 实时 Bar HTML
  const st = ensureSettings(); // 定义常量 st，值为 确保 设置
  const chip = (active, label, fn) => `<button type="button" class="dv-chip ${active ? 'active' : ''}" onclick="${fn}">${label}</button>`; // 定义常量 chip（箭头函数）
  /* 以下多行模板生成「ds 实时 Bar HTML」的页面 HTML 结构 */
  return `<div class="ds-live-inner" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 2px 10px">
    <span style="font-weight:700;color:#4b5a51;font-size:13px">字号</span>
    ${chip(st.sheetFontSize === '16', '标准', "previewSheetPref('sheetFontSize','16')")}
    ${chip(st.sheetFontSize === '18', '大', "previewSheetPref('sheetFontSize','18')")}
    ${chip(st.sheetFontSize === '20', '特大', "previewSheetPref('sheetFontSize','20')")}
    ${chip(st.sheetFontSize === '22', '超大', "previewSheetPref('sheetFontSize','22')")}
    <span style="width:8px"></span>
    <span style="font-weight:700;color:#4b5a51;font-size:13px">纸张</span>
    ${chip(st.sheetOrient === 'portrait', 'A4 竖版', "previewSheetPref('sheetOrient','portrait')")}
    ${chip(st.sheetOrient === 'landscape', 'A4 横版', "previewSheetPref('sheetOrient','landscape')")}
    ${chip(st.sheetOrient === 'mobile', '手机大小', "previewSheetPref('sheetOrient','mobile')")}
    ${chip(st.showNameShop, '带姓名', "previewSheetToggleName()")}
    ${chip(st.showExportTime !== false, '导出时间', "previewSheetToggleTime()")}
  </div>`;
} // 结束当前代码块
function previewSheetPref(key, val) { // 定义函数 预览 点菜单 Pref
  ensureSettings()[key] = val; // 补齐并规范化设置项
  save(); // 保存数据到本地并安排同步
  const bar = document.getElementById('dsLiveBar'); // 定义常量 bar，值为 获取 id 为 dsLiveBar 的元素
  if (bar) bar.innerHTML = dsLiveBarHTML(); // 如果 bar bar.innerHTML = ds实时BarHTML 则执行
  const wrap = document.getElementById('deliveryWrap'); // 定义常量 wrap，值为 获取 id 为 deliveryWrap 的元素
  if (wrap) wrap.innerHTML = deliverySheetHTML(); // 如果 wrap wrap.innerHTML = 配送点菜单HTML 则执行
  fitDeliveryPreview(); // 调用 fit 配送 预览
} // 结束当前代码块
function previewSheetToggleTime() { // 定义函数 预览 点菜单 切换 时间
  const st = ensureSettings(); // 定义常量 st，值为 确保 设置
  previewSheetPref('showExportTime', st.showExportTime === false); // 调用 预览 点菜单 Pref
} // 结束当前代码块
function previewSheetToggleName() { // 定义函数 预览 点菜单 切换 名称
  const st = ensureSettings(); // 定义常量 st，值为 确保 设置
  st.showNameShop = !st.showNameShop; // 更新 st.show 名称 商家：!st.显示名称商家
  previewSheetPref('showNameShop', st.showNameShop); // 调用 预览 点菜单 Pref
} // 结束当前代码块

function deliverySheetHTML() { // 定义函数 配送 点菜单 HTML
  return deliverySheetShops.map((s) => `<div class="sheet-box"><div class="sheet-scale">${shopSheetHTML(deliverySheetDates, s, settingShowName('shop'))}</div></div>`).join(''); // 返回 map
} // 结束当前代码块
function fitDeliveryPreview() { // 定义函数 fit 配送 预览
  const wrap = document.getElementById('deliveryWrap'); // 定义常量 wrap，值为 获取 id 为 deliveryWrap 的元素
  if (!wrap) return; // 如果 wrap 不存在 则执行
  const avail = (wrap.clientWidth || 800) - 28; // 定义常量 avail，值为 (wrap.client宽度 || 800) - 28
  Array.from(wrap.querySelectorAll('.sheet-box')).forEach((box) => { // 遍历数组逐项处理
    const sc = box.querySelector('.sheet-scale'); // 定义常量 sc，值为 query Selector
    const node = box.querySelector('.ds-sheet'); // 定义常量 node，值为 query Selector
    if (!sc || !node) return; // 如果 sc 不存在，或 node 不存在 则执行
    const w = node.offsetWidth || sheetPaperW(); // 定义常量 w，值为 node.offset宽度 || 点菜单纸张W()
    const scale = Math.min(1, avail / w); // 定义常量 scale，值为 min
    sc.style.transform = `scale(${scale})`; // 调整元素内联样式
    box.style.width = Math.round(w * scale) + 'px'; // 调整元素内联样式
    box.style.height = Math.round(node.offsetHeight * scale) + 'px'; // 调整元素内联样式
    box.style.margin = '0 auto 14px'; // 调整元素内联样式
  }); // 结束回调或链式调用
} // 结束当前代码块

function toggleShopSheet(shop) { // 定义函数 切换 商家 点菜单
  const i = deliverySheetShops.indexOf(shop); // 定义常量 i，值为 index Of
  if (i >= 0) { // 如果 i 不小于 0 则执行
    if (deliverySheetShops.length === 1) { toast('至少保留一张点菜单'); return; } // 如果 配送 点菜单 Shops.length 等于 1) { toast('至少保留一张点菜单' 则执行
    deliverySheetShops.splice(i, 1); // 删除或插入数组元素
  } else { // 否则执行以下分支
    deliverySheetShops.push(shop); // 向数组追加元素
  } // 结束当前代码块
  const bar = document.getElementById('dsShopBar'); // 定义常量 bar，值为 获取 id 为 dsShopBar 的元素
  if (bar) { // 如果 bar 存在 则执行
    Array.from(bar.querySelectorAll('[data-shop]')).forEach((b) => { // 遍历数组逐项处理
      b.classList.toggle('active', deliverySheetShops.includes(b.dataset.shop)); // 判断是否包含指定值
    }); // 结束回调或链式调用
  } // 结束当前代码块
  const wrap = document.getElementById('deliveryWrap'); // 定义常量 wrap，值为 获取 id 为 deliveryWrap 的元素
  if (wrap) wrap.innerHTML = deliverySheetHTML(); // 如果 wrap wrap.innerHTML = 配送点菜单HTML 则执行
  fitDeliveryPreview(); // 调用 fit 配送 预览
} // 结束当前代码块

function deliveryFileBase(shops, dates) { // 定义函数 配送 文件 Base
  const d = (dates && dates.length) ? (dates.length === 1 ? dates[0] : `${dates[0]}_至_${dates[dates.length - 1]}`) : dateKey(new Date()); // 定义常量 d，值为 (dates && dates.length) ? (da…
  if (shops && shops.length === 1) return `点菜单_${sanitizeFileName(shops[0])}_${d}`; // 如果 商家 存在，且 shops.length 等于 1) return `点菜单 {sanitize 文件… 则执行
  return `点菜单_${d}_共${(shops || []).length}家`; // 返回 `点菜单{d}共{(商家 || []).length}家`
} // 结束当前代码块

async function captureShopSheet(dates, shop, scope) { // 定义异步函数 capture 商家 点菜单
  if (typeof html2canvas === 'undefined') throw new Error('导出组件未加载，请检查网络后刷新重试'); // 如果 typeof html2canvas === 'undefined… 则执行
  try { await document.fonts.ready; } catch (e) {} // 异常保护：尝试执行
  const stage = document.getElementById('receiptStage'); // 定义常量 舞台，值为 获取 id 为 receiptStage 的元素
  stage.style.width = sheetPaperW() + 'px'; // 调整元素内联样式
  stage.innerHTML = shopSheetHTML(dates, shop, settingShowName(scope === 'self' ? 'self' : 'shop')); // 更新元素内部 HTML
  const node = stage.querySelector('.ds-sheet'); // 定义常量 node，值为 query Selector
  await new Promise((r) => setTimeout(r, 40)); // 等待异步操作 新建 Promise((r) => 设置Timeout(r…
  return await html2canvas(node, { scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true }); // 返回 html2canvas
} // 结束当前代码块

/* ---------- 全部点菜单（一条长清单，不分商家） ---------- */
function allSheetData(dates) { // 定义函数 全部 点菜单 数据
  const useDates = (dates && dates.length) ? dates : deliveryDates(); // 定义常量 use Dates，值为 (dates && dates.length) ? dat…
  const days = []; // 定义常量 days 列表
  useDates.forEach((dk) => { // 遍历数组逐项处理
    const list = db.orders.filter((o) => o.deliverAt && String(o.deliverAt).split('T')[0] === dk && (o.items || []).length > 0); // 定义常量 列表（箭头函数）
    if (!list.length) return; // 如果 列表 为空 则执行
    const groups = {}; // 定义常量 groups 对象
    list.forEach((o) => { // 遍历数组逐项处理
      const t = String(o.deliverAt).split('T')[1] || '—'; // 定义常量 t，值为 String
      (groups[t] = groups[t] || []).push(o); // 向数组追加元素
    }); // 结束回调或链式调用
    const times = Object.keys(groups).sort().map((t) => { // 定义常量 times（箭头函数）
      const rows = groups[t].slice() // 定义常量 行，值为 groups[t].slice()
        .sort((a, b) => String(a.customerName).localeCompare(String(b.customerName), 'zh')) // 对数组排序
        .map((o) => { // 逐项转换生成新数组
          const items = (o.items || []).slice(); // 定义常量 菜品条目，值为 (o.菜品条目 || []).slice()
          const shopSet = []; // 定义常量 商家 设置 列表
          items.forEach((it) => { const s = itemShop(it, o); if (!shopSet.includes(s)) shopSet.push(s); }); // 遍历数组逐项处理
          return { // 返回 对象数据
            o, // 处理 o,
            items, // 处理 菜品条目,
            shops: shopSet, // 属性 商家：商家设置
            qty: items.reduce((s, i) => s + i.qty, 0), // 归并计算数组
            amount: r2(items.reduce((s, i) => s + i.price * i.qty, 0)) // 归并计算数组
          }; // 结束回调或链式调用
        }); // 结束回调或链式调用
      return { time: t, rows, qty: rows.reduce((s, r) => s + r.qty, 0) }; // 返回 对象数据
    }); // 结束回调或链式调用
    days.push({ // 向数组追加元素
      date: dk, // 属性 日期：dk
      times, // 处理 times,
      orderCount: list.length, // 属性 订单 统计：列表.length
      qty: times.reduce((s, g) => s + g.qty, 0), // 归并计算数组
      amount: r2(times.reduce((s, g) => s + g.rows.reduce((x, r) => x + r.amount, 0), 0)) // 归并计算数组
    }); // 结束回调或链式调用
  }); // 结束回调或链式调用
  return days; // 返回 days
} // 结束当前代码块

function allSheetHTML(dates) { // 定义函数 全部 点菜单 HTML
  const withName = settingShowName('self'); // 定义常量 with 名称，值为 设置 显示 名称
  const days = allSheetData(dates); // 定义常量 days，值为 全部 点菜单 数据
  const totalOrders = days.reduce((s, d) => s + d.orderCount, 0); // 定义常量 合计 订单列表（箭头函数）
  const totalQty = days.reduce((s, d) => s + d.qty, 0); // 定义常量 合计 份数（箭头函数）
  const totalAmt = r2(days.reduce((s, d) => s + d.amount, 0)); // 定义常量 合计 Amt（箭头函数）
  const dateLabel = days.length === 1 // 定义常量 日期 Label，值为 days.length === 1
    ? deliverText(days[0].date + 'T00:00').replace(' 00:00', '') // 处理 ? 配送文本(days[0].日期 + 'T00:00').r…
    : (days.length ? `${days[0].date} 至 ${days[days.length - 1].date}` : '—'); // 处理 : (days.length ? `{days[0].日期} …
  const addSt = withName; // 定义常量 添加 St，值为 with名称
  const isMob = ensureSettings().sheetOrient === 'mobile'; // 定义常量 是否为 Mob，值为 确保 设置
  const showFlav = ensureSettings().sheetShowFlavor !== false; // 定义常量 显示 Flav，值为 确保 设置
  const showExTime = ensureSettings().showExportTime !== false; // 定义常量 显示 Ex 时间，值为 确保 设置
  const cols = isMob // 定义常量 cols，值为 是否为Mob
    ? (1 + (showFlav ? 1 : 0) + (addSt ? 1 : 0)) // 处理 ? (1 + (显示Flav ? 1 : 0) + (添加St…
    : (3 + (withName ? 1 : 0) + (showFlav ? 1 : 0) + (addSt ? 1 : 0)); // 处理 : (3 + (with名称 ? 1 : 0) + (显示Fl…
  const sheetW = sheetPaperW(); // 定义常量 点菜单 W，值为 点菜单 纸张 W
  const innerW = isMob ? (sheetW - 36) : (sheetW - 88); // 定义常量 inner W，值为 是否为Mob ? (点菜单W - 36) : (点菜单W …
  const u = innerW / 706; // 定义常量 u，值为 innerW / 706
  const wNum = Math.round(38 * u), wCust = Math.round(104 * u), wShop = Math.round(116 * u), wFlav = isMob ? 114 : Math.round(205 * u), wSt = isMob ? 52 : Math.round(66 * u); // 定义常量 w 编号，值为 round
  const bodyHTML = days.map((d) => { // 定义常量 body HTML（箭头函数）
    const groupsHTML = d.times.map((g) => { // 定义常量 groups HTML（箭头函数）
      const sl = sheetSlices(g.rows.map((r) => r.o), null); // 定义常量 sl（箭头函数）
      let lastCat = ''; // 定义变量 last Cat，值为 
      let no = 0; // 定义变量 编号，值为 数值 0
      const trs = sl.rows.map((p) => { // 定义常量 trs（箭头函数）
        let head = ''; // 定义变量 head，值为 
        if (p.cat !== lastCat) { // 如果 p.cat 不等于 last Cat 则执行
          lastCat = p.cat; // 更新 last Cat：p.cat
          head = `<tr class="ds-cat"><td colspan="${cols}">${esc(p.cat)} · 共 ${p.catQty} 份</td></tr>`; // 更新 head：`<tr class="ds-cat"><td colsp…
        } // 结束当前代码块
        no += 1; // 更新 编号：数值 1
        if (isMob) { // 如果 是否为 Mob 存在 则执行
          /* 以下多行模板生成「全部 点菜单 HTML」的页面 HTML 结构 */
          return head + `<tr>
              <td class="items"><div>${esc(p.dish)} ×${p.q}</div><div class="m-sub">${withName ? esc(p.o.customerName) + ' · ' : ''}${esc(itemShop(p.it, p.o))}</div></td>
              ${showFlav ? `<td class="flav">${p.flavor ? esc(p.flavor) : '—'}</td>` : ''}
              ${addSt ? `<td class="st ${p.o.status === 'paid' ? 'paid' : ''}">${p.o.status === 'paid' ? '已收' : '待收'}</td>` : ''}
            </tr>`;
        } // 结束当前代码块
        /* 以下多行模板生成「全部 点菜单 HTML」的页面 HTML 结构 */
        return head + `<tr>
              <td class="num">${no}</td>
              ${withName ? `<td class="cust">${esc(p.o.customerName)}</td>` : ''}
              <td class="shopcol">${esc(itemShop(p.it, p.o))}</td>
              <td class="items">${esc(p.dish)} ×${p.q}</td>
              ${showFlav ? `<td class="flav">${p.flavor ? esc(p.flavor) : '—'}</td>` : ''}
              ${addSt ? `<td class="st ${p.o.status === 'paid' ? 'paid' : ''}">${p.o.status === 'paid' ? '已收' : '待收'}</td>` : ''}
            </tr>`;
      }).join(''); // 处理 }).join('');
      const headCells = isMob // 定义常量 head Cells，值为 是否为Mob
        ? `<th class="items">菜品 / 来源</th>${showFlav ? `<th class="flav" style="width:${wFlav}px">口味</th>` : ''}${addSt ? `<th class="st" style="width:${wSt}px">收款</th>` : ''}` // 处理 ? `<th class="菜品条目">菜品 / 来源</th…
        : `<th class="num" style="width:${wNum}px">#</th>${withName ? `<th class="cust" style="width:${wCust}px">顾客</th>` : ''}<th class="shopcol" style="width:${wShop}px">商家</th><th class="items">菜品</th>${showFlav ? `<th class="flav" style="width:${wFlav}px">口味</th>` : ''}${addSt ? `<th class="st" style="width:${wSt}px">收款</th>` : ''}`; // 处理 : `<th class="编号" style="宽度:{w编…
      /* 以下多行模板生成「全部 点菜单 HTML」的页面 HTML 结构 */
      return `
      <div class="ds-group">
        <div class="ds-group-head">${g.time}<span>${sl.orderCount} 单 · ${sl.totalQty} 份</span></div>
        <table class="ds-table ds-fixed">
          <thead><tr>${headCells}</tr></thead>
          <tbody>${trs}</tbody>
        </table>
      </div>`;
    }).join(''); // 处理 }).join('');
    return `<div class="ds-day">${deliverText(d.date + 'T00:00').replace(' 00:00', '')}</div>${groupsHTML}`; // 返回 `<div class="ds-日">{配送文本(d.日期…
  }).join(''); // 处理 }).join('');

  /* 以下多行模板生成「全部 点菜单 HTML」的页面 HTML 结构 */
  return `<div class="receipt ds-sheet${isMob ? ' ds-mobile' : ''}" style="width:${sheetW}px;--doc-fs:${sheetFontPx()}px">
    <div class="ds-top">
      <div><div class="ds-sub">ORDER SHEET · 点菜单（全部）</div></div>    <div class="ds-no">共 ${totalOrders} 单</div>
    </div>
    <div class="ds-title">点 菜 单</div>
    <div class="ds-shop">全部商家 · 一条长清单</div>
    <div class="ds-sum">
      <span>配送日期 <strong>${esc(dateLabel)}</strong></span>
      <span>订单 <strong>${totalOrders}</strong> 单</span>
    </div>
    ${bodyHTML}
    <div class="ds-grand">
      <div class="ds-grand-qty"><span>菜品份数</span><strong>${totalQty}</strong><em>份</em></div>
      <div class="ds-grand-amt"><span>金额</span><strong>${fmt(totalAmt)}</strong></div>
    </div>
    <div class="ds-foot">${showExTime ? `<span>导出时间 ${fmtDateTime(bjISO())}</span>` : '<span></span>'}<span>全部点菜单 · 自己留档</span></div>
  </div>`;
} // 结束当前代码块

async function captureAllSheet(dates) { // 定义异步函数 capture 全部 点菜单
  if (typeof html2canvas === 'undefined') throw new Error('导出组件未加载，请检查网络后刷新重试'); // 如果 typeof html2canvas === 'undefined… 则执行
  try { await document.fonts.ready; } catch (e) {} // 异常保护：尝试执行
  const stage = document.getElementById('receiptStage'); // 定义常量 舞台，值为 获取 id 为 receiptStage 的元素
  stage.style.width = sheetPaperW() + 'px'; // 调整元素内联样式
  stage.innerHTML = allSheetHTML(dates); // 更新元素内部 HTML
  const node = stage.querySelector('.ds-sheet'); // 定义常量 node，值为 query Selector
  await new Promise((r) => setTimeout(r, 40)); // 等待异步操作 新建 Promise((r) => 设置Timeout(r…
  return await html2canvas(node, { scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true }); // 返回 html2canvas
} // 结束当前代码块

/* 导出全部点菜单：所选日期（默认明天；若选「全部日期」则所有有单的日期）× 所有商家，合成一条长清单（不分商家）。
   默认带姓名（看「设置 → 点菜单 · 自己留档」，默认开），带「收款」列。 */
async function exportAllDelivery() { // 定义异步函数 导出 全部 配送
  const dates = ui.ordersDate ? [ui.ordersDate] : deliveryDates(); // 定义常量 dates，值为 ui.订单列表日期 ? [ui.订单列表日期] : 配送D…
  if (!dates.length) { // 如果 dates 为空 则执行
    const tomorrow = dateKey(addDays(new Date(), 1)); // 定义常量 明天，值为 日期 键
    toast(`明天（${deliverText(tomorrow + 'T00:00').replace(' 00:00', '')}）还没有点菜单可导出`); // 调用 轻提示
    return; // 直接返回，结束当前函数
  } // 结束当前代码块
  if (typeof html2canvas === 'undefined' || !window.jspdf) { toast('导出组件未加载，请检查网络后刷新重试'); return; } // 如果 html2canvas 是 undefined 类型，或 !window.jspdf 轻提示 '导出组… 则执行
  try { // 异常保护：尝试执行
    toast('正在生成全部点菜单（一条长清单）…'); // 提示用户：正在生成全部点菜单（一条长清单）…
    const canvas = await captureAllSheet(dates); // 定义常量 画布，值为 capture 全部 点菜单
    const pdf = canvasToPdf([canvas], ensureSettings().sheetOrient); // 定义常量 PDF，值为 画布 To PDF
    const d = dates.length === 1 ? dates[0] : `${dates[0]}_至_${dates[dates.length - 1]}`; // 定义常量 d，值为 dates.length === 1 ? dates[0]…
    await deliverFile(pdf.output('blob'), `点菜单_全部_${d}.pdf`); // 等待异步操作 配送 文件
    toast('已生成全部点菜单（一条长清单），点「分享 / 保存」弹系统面板'); // 提示用户：已生成全部点菜单（一条长清单），点「分享 / 保存…
  } catch (err) { // 捕获异常，避免流程中断
    console.error(err); // 输出调试日志
    toast('导出失败：' + ((err && err.message) || '请稍后重试')); // 提示用户：导出失败：
  } // 结束当前代码块
} // 结束当前代码块

async function exportDelivery(kind) { // 定义异步函数 导出 配送
  const dates = deliverySheetDates || (ui.ordersDate ? [ui.ordersDate] : deliveryDates()); // 定义常量 dates，值为 配送点菜单Dates || (ui.订单列表日期 ? [u…
  const shops = (deliverySheetShops && deliverySheetShops.length) ? deliverySheetShops : merchantsInDates(dates); // 定义常量 商家，值为 (配送点菜单商家 && 配送点菜单商家.length) ?…
  if (!dates.length || !shops.length) { toast('没有可导出的点菜单'); return; } // 如果 dates 为空，或 !商家.length 轻提示 '没有可导出的点菜单' 则执行
  try { // 异常保护：尝试执行
    if (kind === 'png') { // 如果 kind 等于 png 则执行
      if (typeof html2canvas === 'undefined') { toast('导出组件未加载，请检查网络后刷新重试'); return; } // 如果 typeof html2canvas === 'undefined… 则执行
      /* 先把所有商家的点菜单全部渲染好，再一次性交付，避免每张覆盖掉上一张的分享窗口 */
      const items = []; // 定义常量 菜品条目 列表
      for (let i = 0; i < shops.length; i++) { // 遍历 let i = 0; i < 商家.length; i++
        toast(`正在生成图片 ${i + 1}/${shops.length}：${shops[i]}`); // 提示用户：正在生成图片 ${i + 1}/${shops.l…
        const canvas = await captureShopSheet(dates, shops[i]); // 定义常量 画布，值为 capture 商家 点菜单
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png')); // 定义常量 文件块（箭头函数）
        if (!blob) throw new Error('生成图片失败'); // 如果 !文件块 throw 新建 Error '生成图片失败' 则执行
        items.push({ blob, name: deliveryFileBase([shops[i]], dates) + '.png' }); // 向数组追加元素
        await new Promise((r) => setTimeout(r, 40)); // 等待异步操作 新建 Promise((r) => 设置Timeout(r…
      } // 结束当前代码块
      await deliverFiles(items); // 等待异步操作 配送 文件
      toast(isIOSDevice() // 调用 轻提示
        ? `已生成 ${items.length} 张点菜单图片，一起分享到系统面板` // 处理 ? `已生成 {菜品条目.length} 张点菜单图片，一起分…
        : `已生成 ${items.length} 张点菜单图片，已开始下载`); // 处理 : `已生成 {菜品条目.length} 张点菜单图片，已开始…
    } else { // 否则执行以下分支
      const canvases = []; // 定义常量 canvases 列表
      for (let i = 0; i < shops.length; i++) { // 遍历 let i = 0; i < 商家.length; i++
        toast(`正在生成 PDF ${i + 1}/${shops.length}：${shops[i]}`); // 提示用户：正在生成 PDF ${i + 1}/${shops…
        canvases.push(await captureShopSheet(dates, shops[i])); // 向数组追加元素
        await new Promise((r) => setTimeout(r, 40)); // 等待异步操作 新建 Promise((r) => 设置Timeout(r…
      } // 结束当前代码块
      const pdf = canvasToPdf(canvases, ensureSettings().sheetOrient); // 定义常量 PDF，值为 画布 To PDF
      await deliverFile(pdf.output('blob'), deliveryFileBase(shops, dates) + '.pdf'); // 等待异步操作 配送 文件
      toast(`已生成点菜单 PDF，点「分享 / 保存」弹系统面板`); // 提示用户：已生成点菜单 PDF，点「分享 / 保存」弹系统面板
    } // 结束当前代码块
  } catch (err) { // 捕获异常，避免流程中断
    console.error(err); // 输出调试日志
    toast('导出失败：' + ((err && err.message) || '请稍后重试')); // 提示用户：导出失败：
  } // 结束当前代码块
} // 结束当前代码块

