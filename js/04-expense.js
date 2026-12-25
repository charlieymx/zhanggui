/* 支出与订单回收站 */
/* =========================================================
   支出（选择商家 · 自动算预计 · 实付 · 支付方式）与订单回收站
   ========================================================= */
function expenseShops() { // 定义函数 支出 商家
  const set = new Set(); // 定义常量 设置，值为 新建 设置()
  if (typeof SHOP_BY_CATEGORY !== 'undefined') { // 如果 商家 BY CATEGORY 不是 undefined 类型 则执行
    Object.keys(SHOP_BY_CATEGORY).forEach((k) => { const v = SHOP_BY_CATEGORY[k]; if (v && v !== '饮料' && v !== '其他') set.add(String(v)); }); // 遍历数组逐项处理
  } // 结束当前代码块
  db.orders.forEach((o) => (o.items || []).forEach((it) => { const s = itemShop(it, o); if (s && s !== '饮料') set.add(String(s)); })); // 遍历数组逐项处理
  String(ensureSettings().expenseShops || '').split(/[、,，;；]/).map((x) => x.trim()).filter(Boolean).forEach((x) => { if (x !== '饮料') set.add(x); }); // 补齐并规范化设置项
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh')); // 返回 from
} // 结束当前代码块
function expenseExpectedFor(shop, deliverDate) { // 定义函数 支出 Expected For
  const agg = {}; // 定义常量 agg 对象
  const orderList = []; // 定义常量 订单 列表 列表
  let qty = 0, expected = 0; // 定义变量 份数，值为 数值 0, expected = 
  db.orders.forEach((o) => { // 遍历数组逐项处理
    const d = o.deliverAt ? String(o.deliverAt).split('T')[0] : ''; // 定义常量 d，值为 o.配送At ? String(o.配送At).split…
    if (d !== deliverDate) return; // 如果 d 不等于 配送 日期 则执行
    (o.items || []).forEach((it) => { // 遍历数组逐项处理
      if (itemShop(it, o) !== shop) return; // 如果 菜品条目商家 it, o !== 商家 则执行
      const n = Number(it.qty) || 0; // 定义常量 n，值为 Number
      const a = r2((Number(it.price) || 0) * n); // 定义常量 a，值为 r2
      qty += n; expected = r2(expected + a); // 更新 份数：n; expected = r2(expected + a)
      const key = (it.name || '菜品') + '|' + (it.remark || ''); // 定义常量 键，值为 (it.名称 || '菜品') + '|' + (it.备…
      if (!agg[key]) agg[key] = { name: it.name || '菜品', remark: it.remark || '', qty: 0, amount: 0 }; // 如果 !agg[键] 则执行
      agg[key].qty += n; agg[key].amount = r2(agg[key].amount + a); // 更新 agg[key].qty：n; agg[键].金额 = r2(agg[键].金额 +…
      if (o.customerName && !orderList.includes(o.customerName)) orderList.push(o.customerName); // 如果 o.customer 名称 存在，且 !订单列表.includes o.顾客名称 订单列表.推送 o.… 则执行
    }); // 结束回调或链式调用
  }); // 结束回调或链式调用
  return { expected, qty, items: Object.keys(agg).map((k) => agg[k]), customers: orderList }; // 返回 对象数据
} // 结束当前代码块
function expState() { // 定义函数 exp 状态
  if (!ui.expDeliverDate) ui.expDeliverDate = dateKey(addDays(new Date(), 1)); // 如果 !ui.exp配送日期 ui.exp配送日期 = 日期键 添加Da… 则执行
  const shops = expenseShops(); // 定义常量 商家，值为 支出 商家
  if (!ui.expShop || !shops.includes(ui.expShop)) ui.expShop = shops[0] || '天旺'; // 如果 ui.exp 商家 不存在，或 !商家.includes ui.exp商家 则执行
  if (!ui.expPayMethod) ui.expPayMethod = ensureSettings().lastExpenseMethod || '微信'; // 如果 !ui.exp收款Method ui.exp收款Method = … 则执行
  return { shop: ui.expShop, deliverDate: ui.expDeliverDate, method: ui.expPayMethod, shops }; // 返回 对象数据
} // 结束当前代码块
function expDefaultAmount(shop, deliverDate) { // 定义函数 exp Default 金额
  const rec = (db.expenses || []).find((e) => e.shop === shop && e.deliverDate === deliverDate); // 定义常量 rec（箭头函数）
  if (rec) return String(rec.amount); // 如果 rec return String rec.金额 则执行
  return expenseExpectedFor(shop, deliverDate).expected.toFixed(2); // 返回 支出 Expected For
} // 结束当前代码块
function setExpShop(shop) { expState(); ui.expShop = shop; ui.expDraftAmount = undefined; render(); } // 定义函数 设置 Exp 商家
function setExpDeliverDate(d) { if (!d) return; expState(); ui.expDeliverDate = d; ui.expDraftAmount = undefined; render(); } // 定义函数 设置 Exp 配送 日期
function setExpPayMethod(m) { // 定义函数 设置 Exp 收款 Method
  const inp = document.getElementById('expAmountInput'); // 定义常量 inp，值为 获取 id 为 expAmountInput 的元素
  if (inp) ui.expDraftAmount = inp.value; // 如果 inp 存在 则执行
  ui.expPayMethod = m; // 更新 ui.exp 收款 Method：m
  render(); // 重新渲染当前视图
} // 结束当前代码块
function resetExpAmountToExpected() { // 定义函数 重置 Exp 金额 To Expected
  const st = expState(); // 定义常量 st，值为 exp 状态
  const inp = document.getElementById('expAmountInput'); // 定义常量 inp，值为 获取 id 为 expAmountInput 的元素
  const val = expenseExpectedFor(st.shop, st.deliverDate).expected.toFixed(2); // 定义常量 值，值为 支出 Expected For
  if (inp) inp.value = val; // 如果 inp 存在 则执行
  ui.expDraftAmount = val; // 更新 ui.exp 草稿 金额：值
} // 结束当前代码块
function openAddExpenseShopModal() { // 定义函数 打开 添加 支出 商家 弹窗
  /* 以下多行模板生成「打开 添加 支出 商家 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="添加商家" style="max-width:360px">
      <div class="modal-head"><h3>添加商家</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <input id="expNewShopInput" placeholder="输入店名" style="width:100%;box-sizing:border-box;border:1.5px solid #d8d2c4;border-radius:10px;padding:12px;font-size:16px;margin-bottom:14px">
      <button type="button" class="btn btn-primary btn-block" style="width:100%" onclick="confirmAddExpenseShop()">确定添加</button>
    </div>
  </div>`;
} // 结束当前代码块
function confirmAddExpenseShop() { // 定义函数 确认 添加 支出 商家
  const inp = document.getElementById('expNewShopInput'); // 定义常量 inp，值为 获取 id 为 expNewShopInput 的元素
  const v = inp ? inp.value.trim() : ''; // 定义常量 v，值为 inp ? inp.值.trim() : ''
  if (!v) { toast('请输入店名'); return; } // 如果 !v 轻提示 '请输入店名' 则执行
  const s = ensureSettings(); // 定义常量 s，值为 确保 设置
  const arr = String(s.expenseShops || '').split(/[、,，;；]/).map((x) => x.trim()).filter(Boolean); // 定义常量 arr（箭头函数）
  if (!arr.includes(v) && v !== '饮料') { arr.push(v); s.expenseShops = arr.join('、'); } // 如果 !arr.includes v，且 v 不等于 '饮料') { arr.push(v); s.expe… 则执行
  ui.expShop = v; ui.expDraftAmount = undefined; // 更新 ui.exp 商家：v; ui.exp草稿金额 = undefined
  closeModal(); // 关闭当前弹窗
  save(); render(); // 保存数据到本地并安排同步
} // 结束当前代码块
function saveExpenseRecord() { // 定义函数 保存 支出 Record
  const st = expState(); // 定义常量 st，值为 exp 状态
  const inp = document.getElementById('expAmountInput'); // 定义常量 inp，值为 获取 id 为 expAmountInput 的元素
  const raw = inp ? inp.value.trim() : ''; // 定义常量 raw，值为 inp ? inp.值.trim() : ''
  const amt = Number(raw); // 定义常量 amt，值为 Number
  if (raw === '' || !isFinite(amt) || amt < 0) { toast('请填写支出金额'); return; } // 如果 raw 等于 ，或 !是否为Finite amt，或 amt 小于 0) { toast('请填写支出… 则执行
  const info = expenseExpectedFor(st.shop, st.deliverDate); // 定义常量 info，值为 支出 Expected For
  const nowIso = bjISO(); // 定义常量 now Iso，值为 bj ISO
  if (!Array.isArray(db.expenses)) db.expenses = []; // 如果 db.expenses 不是数组 则执行
  let rec = db.expenses.find((e) => e.shop === st.shop && e.deliverDate === st.deliverDate); // 定义变量 rec（箭头函数）
  if (rec) { // 如果 rec 存在 则执行
    rec.amount = r2(amt); rec.method = st.method; rec.expected = info.expected; rec.updatedAt = nowIso; // 更新 rec.amount：r2
  } else { // 否则执行以下分支
    db.expenses.push({ id: uid('exp_'), payDate: dateKey(new Date()), deliverDate: st.deliverDate, shop: st.shop, expected: info.expected, amount: r2(amt), method: st.method, note: '', createdAt: nowIso, updatedAt: nowIso }); // 向数组追加元素
  } // 结束当前代码块
  ensureSettings().lastExpenseMethod = st.method; // 补齐并规范化设置项
  ui.expDraftAmount = undefined; // 更新 ui.exp 草稿 金额：undefined
  save(); render(); // 保存数据到本地并安排同步
  toast(`已保存：${st.shop} 支出 ${fmt(r2(amt))}（${st.method}）`); // 提示用户：已保存：${st.shop} 支出 ${fmt(r…
} // 结束当前代码块
function loadExpenseToForm(id) { // 定义函数 加载 支出 To 表单
  const rec = (db.expenses || []).find((e) => e.id === id); // 定义常量 rec（箭头函数）
  if (!rec) return; // 如果 rec 不存在 则执行
  ui.expShop = rec.shop; ui.expDeliverDate = rec.deliverDate; ui.expDraftAmount = String(rec.amount); ui.expPayMethod = rec.method; // 更新 ui.exp 商家：rec.商家; ui.exp配送日期 = rec.配送日期…
  render(); // 重新渲染当前视图
  window.scrollTo(0, 0); // 调用 scroll To
} // 结束当前代码块
function deleteExpenseRecord(id) { // 定义函数 删除 支出 Record
  if (!confirm('确定删除这条支出记录吗？')) return; // 如果 !确认 '确定删除这条支出记录吗？' 则执行
  db.expenses = (db.expenses || []).filter((e) => e.id !== id); // 按条件过滤数组
  save(); render(); // 保存数据到本地并安排同步
  toast('已删除支出记录'); // 提示用户：已删除支出记录
} // 结束当前代码块
function viewExpense() { // 定义函数 视图 支出
  const st = expState(); // 定义常量 st，值为 exp 状态
  const day = st.deliverDate; // 定义常量 日，值为 st.配送日期
  const info = expenseExpectedFor(st.shop, day); // 定义常量 info，值为 支出 Expected For
  const dateLabel = deliverText(day + 'T00:00').replace(' 00:00', ''); // 定义常量 日期 Label，值为 配送 文本
  const todayK = dateKey(new Date()), tomK = dateKey(addDays(new Date(), 1)), dayAfterK = dateKey(addDays(new Date(), 2)); // 定义常量 今天 K，值为 日期 键
  const amountVal = (typeof ui.expDraftAmount === 'string') ? ui.expDraftAmount : expDefaultAmount(st.shop, day); // 定义常量 金额 值，值为 (typeof ui.exp草稿金额 === 'strin…
  const chip = (active, label, fn, style) => `<button type="button" class="dv-chip ${active ? 'active' : ''}" style="${style || 'font-size:15px;padding:9px 16px;font-weight:800'}" onclick="${fn}">${esc(label)}</button>`; // 定义常量 chip（箭头函数）
  const recs = (db.expenses || []).filter((e) => e.deliverDate === day).sort((a, b) => String(a.updatedAt || '').localeCompare(String(b.updatedAt || ''))); // 定义常量 recs（箭头函数）
  const paidSum = r2(recs.reduce((s, e) => s + (Number(e.amount) || 0), 0)); // 定义常量 已收款 Sum（箭头函数）
  const expectedAllSum = r2(st.shops.reduce((s, sh) => s + expenseExpectedFor(sh, day).expected, 0)); // 定义常量 expected 全部 Sum（箭头函数）
  const paySum = (m) => r2(recs.filter((e) => e.method === m).reduce((s, e) => s + (Number(e.amount) || 0), 0)); // 定义常量 收款 Sum（箭头函数）
  /* 以下多行模板生成「视图 支出」的页面 HTML 结构 */
  return `
  <div class="page-head"><h1>支出</h1></div>
  <section class="panel" style="margin-bottom:14px">
    <div class="setting-label" style="margin-bottom:8px;font-weight:800;font-size:16px">选择商家</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
      ${st.shops.map((s) => chip(s === st.shop, s, `setExpShop('${s.replace(/'/g, "\\'")}')`)).join('')}
      <button type="button" class="btn btn-ghost btn-sm" style="padding:5px 11px;font-size:12.5px;border-radius:999px;font-weight:700" onclick="openAddExpenseShopModal()">＋ 添加商家</button>
    </div>

    <div class="setting-row" style="margin-top:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div class="setting-label" style="font-weight:800;font-size:15px">配送日期</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        <input type="date" value="${day}" onchange="setExpDeliverDate(this.value)" style="border:1.5px solid #d8d2c4;border-radius:10px;padding:7px 10px;font-size:14px;font-weight:700">
        ${chip(day === todayK, '今天', `setExpDeliverDate('${todayK}')`)}
        ${chip(day === tomK, '明天', `setExpDeliverDate('${tomK}')`)}
        ${chip(day === dayAfterK, '后天', `setExpDeliverDate('${dayAfterK}')`)}
      </div>
    </div>

    <div style="background:#f2f9f5;border:1.5px solid #cfe8da;border-radius:14px;padding:14px 16px;margin-top:14px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap">
        <div style="font-size:17px;font-weight:800;color:#175543">${esc(st.shop)} · ${esc(dateLabel)}预计要付</div>
        <div style="font-size:32px;font-weight:900;color:#1f6f54;line-height:1.1">¥${info.expected.toFixed(2)}</div>
      </div>
      ${info.items.length ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">${info.items.map((it) => `<span style="background:#fff;border:1px solid #cfe8da;border-radius:8px;padding:5px 10px;font-size:14px;font-weight:700;color:#2b3a31">${esc(it.name)}${it.remark ? '·' + esc(it.remark) : ''} ×${it.qty}（${fmt(it.amount)}）</span>`).join('')}</div>` : ''}
    </div>

    <div class="setting-row" style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div class="setting-label" style="font-weight:800;font-size:15px">我实际支出（元）</div>
      <div style="display:flex;gap:8px;align-items:center">
        <input id="expAmountInput" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(amountVal)}" style="width:150px;border:2px solid #1f6f54;border-radius:10px;padding:10px 12px;font-size:20px;font-weight:800;color:#175543;text-align:right">
        <button type="button" class="btn btn-ghost btn-sm" onclick="resetExpAmountToExpected()">按预计填</button>
      </div>
    </div>

    <div class="setting-row" style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div class="setting-label" style="font-weight:800;font-size:15px">支付方式</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        ${['支付宝', '微信', '现金'].map((m) => chip(st.method === m, m, `setExpPayMethod('${m}')`)).join('')}
      </div>
    </div>

    <div style="margin-top:16px"><button type="button" class="btn btn-primary btn-lg btn-block" style="width:100%;font-size:17px;font-weight:800;padding:14px" onclick="saveExpenseRecord()">保存给「${esc(st.shop)}」的支出</button></div>
  </section>

  <section class="panel">
    <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px;margin-bottom:12px">
      <h2 style="margin:0;font-size:17px;font-weight:800">支出汇总 · ${esc(dateLabel)}</h2>
      <div style="font-size:15px;font-weight:700;color:#55655c">全店预计 ¥${expectedAllSum.toFixed(2)} ｜ 实付合计 <strong style="color:#1f6f54;font-size:22px;font-weight:900">¥${paidSum.toFixed(2)}</strong></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px">
      ${['支付宝', '微信', '现金'].map((m) => `<div style="background:#f7f8f5;border:1px solid #e5e8e0;border-radius:12px;padding:10px 12px;text-align:center"><div style="font-size:14px;font-weight:800;color:#55655c">${m}</div><div style="font-size:22px;font-weight:900;color:#1f3a2e;margin-top:4px">¥${paySum(m).toFixed(2)}</div></div>`).join('')}
    </div>
    <div class="exp-csv-actions" style="display:flex;gap:8px;margin-bottom:12px">
      <button type="button" class="btn btn-primary" style="flex:1" onclick="exportExpenseDayCSV()">导出本日支出 CSV</button>
      <button type="button" class="btn btn-ghost" style="flex:1" onclick="exportExpenseAllCSV()">导出全部支出 CSV</button>
    </div>
    ${recs.length ? recs.map((e) => `
      <div class="row-item" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 4px;border-top:1px solid #eee;flex-wrap:wrap">
        <div style="cursor:pointer" onclick="loadExpenseToForm('${e.id}')">
          <div style="font-weight:800;font-size:16px">${esc(e.shop)} <span style="color:#1f6f54">· ${fmt(Number(e.amount) || 0)}</span></div>
          <div style="font-size:13px;color:#66766c;font-weight:700;margin-top:2px">${esc(e.method)} ｜ 预计 ¥${e.expected === null || e.expected === undefined ? '-' : Number(e.expected).toFixed(2)}</div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" onclick="deleteExpenseRecord('${e.id}')">删除</button>
      </div>`).join('') : `<div style="padding:12px 0;color:#7a887f;font-weight:700">这一天还没有保存支出记录</div>`}
  </section>`;
} // 结束当前代码块

/* ---------------- 订单回收站 ---------------- */
function moveOrdersToTrash(ids) { // 定义函数 移动 订单列表 To 回收站
  const idSet = new Set(ids || []); // 定义常量 ID 设置，值为 新建 设置(ID 列表 || [])
  if (!idSet.size) return 0; // 如果 ID Set.size 不存在 则执行
  const nowIso = bjISO(); // 定义常量 now Iso，值为 bj ISO
  const moved = db.orders.filter((o) => idSet.has(o.id)).map((o) => JSON.parse(JSON.stringify(Object.assign({}, o, { deletedAt: nowIso })))); // 定义常量 moved（箭头函数）
  if (!moved.length) return 0; // 如果 moved 为空 则执行
  if (!Array.isArray(db.trashOrders)) db.trashOrders = []; // 如果 db.trash 订单列表 不是数组 则执行
  db.trashOrders = moved.concat(db.trashOrders); // 更新 db.trash 订单列表：concat
  db.orders = db.orders.filter((o) => !idSet.has(o.id)); // 按条件过滤数组
  save(); render(); // 保存数据到本地并安排同步
  return moved.length; // 返回 moved.length
} // 结束当前代码块
function openTrashModal() {
  const list = (db.trashOrders || []).slice();
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true" aria-label="订单回收站" data-trash-modal="1" style="max-width:620px">
      <div class="modal-head">
        <h3>订单回收站（${list.length}）</h3>
        <div style="display:flex;gap:8px;align-items:center">
          ${list.length ? `<button type="button" class="btn btn-primary btn-sm" onclick="restoreAllTrash()">全部恢复</button><button type="button" class="btn btn-ghost btn-sm" style="color:#b5483a;border-color:#e5b9b3" onclick="clearTrash()">清空回收站</button>` : ''}
          <button type="button" class="modal-close" onclick="closeModal()">✕</button>
        </div>
      </div>
      ${list.length ? `<div style="display:flex;flex-direction:column;gap:10px">${list.map((o) => {
        const dtTxt = (o.deletedAt && !isNaN(new Date(o.deletedAt).getTime())) ? (() => { const p = bjParts(o.deletedAt); return `${pad(p.mo)}-${pad(p.d)} ${pad(p.hh)}:${pad(p.mi)}`; })() : '';
        return `<div style="border:1.5px solid #e6e2d8;border-radius:12px;padding:11px 13px;background:#fff">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
            <strong style="font-size:16px">${esc(o.customerName || '顾客')} · ${fmt(Number(o.total) || 0)}</strong>
            <span style="display:flex;gap:6px;align-items:center">${o.cancelledAt ? '<span class="badge" style="background:#f7e5e2;color:#b5483a;border-color:#e5b9b3">顾客取消</span>' : ''}<span style="font-size:13px;font-weight:700;color:#6b786f">${esc(o.deliverAt ? deliverText(o.deliverAt).replace(' 00:00', '') : '')}</span></span>
          </div>
          <div style="font-size:14px;color:#33433a;margin-top:5px;line-height:1.55">${(o.items || []).map((it) => { const f = itemFlavorOf(it, o); return `${esc(it.name)}×${it.qty}${f ? '（' + esc(f) + '）' : ''}`; }).join('、')}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px">
            <span style="font-size:12px;color:#8a938d;font-weight:600">${dtTxt ? (o.cancelledAt ? '取消于 ' : '删于 ') + dtTxt : ''}</span>
            <div style="display:flex;gap:8px">
              <button type="button" class="btn btn-primary btn-sm" onclick="restoreTrashOrder('${o.id}')">恢复</button>
              <button type="button" class="btn btn-ghost btn-sm" style="color:#b5483a;border-color:#e5b9b3" onclick="hardDeleteTrashOrder('${o.id}')">彻底删除</button>
            </div>
          </div>
        </div>`;
      }).join('')}</div>` : `<div style="padding:28px 0;text-align:center;font-size:16px;font-weight:800;color:#5b6b61">回收站是空的</div>`}
    </div>
  </div>`;
}
function trashModalStillOpen() { return !!document.querySelector('#modalRoot [data-trash-modal]'); } // 定义函数 回收站 弹窗 Still 打开
function restoreTrashOrder(id) { // 定义函数 恢复 回收站 订单
  if (!Array.isArray(db.trashOrders)) db.trashOrders = []; // 如果 db.trash 订单列表 不是数组 则执行
  const idx = db.trashOrders.findIndex((o) => o.id === id); // 定义常量 idx（箭头函数）
  if (idx < 0) return; // 如果 idx 小于 0 则执行
  const o = JSON.parse(JSON.stringify(db.trashOrders[idx])); // 定义常量 o，值为 解析 JSON 字符串
  delete o.deletedAt; // 删除旧字段 o.deleted At
  if (db.orders.some((x) => x.id === o.id)) { o.id = uid('o_'); o.orderNo = nextOrderNo(); } // 如果 db.订单列表.some x => x.ID === o.ID o… 则执行
  db.orders.push(o); // 向数组追加元素
  db.trashOrders.splice(idx, 1); // 删除或插入数组元素
  save(); render(); // 保存数据到本地并安排同步
  if (trashModalStillOpen()) openTrashModal(); // 如果 回收站弹窗Still打开 打开回收站弹窗 则执行
  toast('订单已恢复'); // 提示用户：订单已恢复
} // 结束当前代码块
function restoreAllTrash() { // 定义函数 恢复 全部 回收站
  const arr = (db.trashOrders || []).slice(); // 定义常量 arr，值为 (db.回收站订单列表 || []).slice()
  arr.forEach((item) => { // 遍历数组逐项处理
    const o = JSON.parse(JSON.stringify(item)); // 定义常量 o，值为 解析 JSON 字符串
    delete o.deletedAt; // 删除旧字段 o.deleted At
    if (db.orders.some((x) => x.id === o.id)) { o.id = uid('o_'); o.orderNo = nextOrderNo(); } // 如果 db.订单列表.some x => x.ID === o.ID o… 则执行
    db.orders.push(o); // 向数组追加元素
  }); // 结束回调或链式调用
  db.trashOrders = []; // 更新 db.trash 订单列表：列表数据
  save(); render(); // 保存数据到本地并安排同步
  if (trashModalStillOpen()) openTrashModal(); // 如果 回收站弹窗Still打开 打开回收站弹窗 则执行
  toast(`已恢复 ${arr.length} 笔订单`); // 提示用户：已恢复 ${arr.length} 笔订单
} // 结束当前代码块
function hardDeleteTrashOrder(id) { // 定义函数 hard 删除 回收站 订单
  if (!confirm('彻底删除后无法恢复，确定吗？')) return; // 如果 !确认 '彻底删除后无法恢复，确定吗？' 则执行
  db.trashOrders = (db.trashOrders || []).filter((o) => o.id !== id); // 按条件过滤数组
  save(); render(); // 保存数据到本地并安排同步
  if (trashModalStillOpen()) openTrashModal(); // 如果 回收站弹窗Still打开 打开回收站弹窗 则执行
  toast('已彻底删除'); // 提示用户：已彻底删除
} // 结束当前代码块
function clearTrash() { // 定义函数 清空 回收站
  const n = (db.trashOrders || []).length; // 定义常量 n，值为 (db.回收站订单列表 || []).length
  if (!n) return; // 如果 n 不存在 则执行
  if (!confirm(`确定清空回收站里的 ${n} 笔订单吗？清空后无法恢复。`)) return; // 如果 !确认 `确定清空回收站里的 n 笔订单吗？清空后无法恢复。` 则执行
  db.trashOrders = []; // 更新 db.trash 订单列表：列表数据
  save(); render(); // 保存数据到本地并安排同步
  if (trashModalStillOpen()) openTrashModal(); // 如果 回收站弹窗Still打开 打开回收站弹窗 则执行
  toast('回收站已清空'); // 提示用户：回收站已清空
} // 结束当前代码块

