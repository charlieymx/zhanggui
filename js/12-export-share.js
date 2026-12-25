/* 分享面板、菜品单导出、弹窗通用 */
/* ============ 分享面板（iPad 关键：必须在点击手势里调用 share） ============ */
let shareQueue = []; // 定义变量 分享 队列 列表
function shareFilesNow(list) { // 定义函数 分享 文件 Now
  if (!list || !list.length) return; // 如果 列表 不存在，或 列表 为空 则执行
  const files = list.map((it) => new File([it.blob], it.name, { type: it.blob.type || 'image/png' })); // 定义常量 文件（箭头函数）
  const fallback = (msg) => { // 定义常量 fallback（箭头函数）
    if (msg) toast(msg); // 如果 提示信息 轻提示 提示信息 则执行
    list.forEach((it, k) => setTimeout(() => downloadBlob(it.blob, it.name), k * 180)); // 延迟执行回调
  }; // 结束回调或链式调用
  if (navigator.canShare && navigator.canShare({ files })) { // 如果 navigator.can 分享 存在，且 navigator.是否可分享 文件 则执行
    navigator.share({ files, title: list[0].name }).catch((err) => { // 调用 分享
      if (err && err.name === 'AbortError') return; // 如果 err 存在，且 err.name 等于 AbortError 则执行
      fallback('分享面板没打开，已改为下载'); // 调用 fallback
    }); // 结束回调或链式调用
  } else { // 否则执行以下分支
    fallback('这个浏览器不支持分享面板，已改为下载'); // 调用 fallback
  } // 结束当前代码块
} // 结束当前代码块
function shareOne(i) { shareFilesNow(shareQueue[i] ? [shareQueue[i]] : null); } // 定义函数 分享 One
function shareAll() { shareFilesNow(shareQueue); } // 定义函数 分享 全部

function openShareModal(items, title) { // 定义函数 打开 分享 弹窗
  if (!items || !items.length) return; // 如果 菜品条目 不存在，或 菜品条目 为空 则执行
  shareQueue = items.slice(); // 更新 分享 队列：slice
  const rows = shareQueue.map((it, i) => { // 定义常量 行（箭头函数）
    const isImg = /^image\//.test(it.blob.type || ''); // 定义常量 是否为 图片，值为 /^图片\//.test(it.文件块.type || '…
    const url = isImg ? URL.createObjectURL(it.blob) : ''; // 定义常量 服务地址，值为 是否为图片 ? 服务地址.创建Object服务地址(it.…
    const kb = Math.max(1, Math.round((it.blob.size || 0) / 1024)); // 定义常量 kb，值为 max
    /* 以下多行模板生成「打开 分享 弹窗」的页面 HTML 结构 */
    return `<div class="share-item">
      ${isImg ? `<img src="${url}" class="share-thumb" alt="">` : `<div class="share-doc">PDF</div>`}
      <div class="share-meta"><div class="share-name">${esc(it.name)}</div><div class="share-sub">${kb} KB</div></div>
      <button type="button" class="btn btn-primary btn-sm" onclick="shareOne(${i})">分享 / 保存</button>
    </div>`;
  }).join(''); // 处理 }).join('');
  /* 以下多行模板生成「打开 分享 弹窗」的页面 HTML 结构 */
  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal wide" role="dialog" aria-modal="true" aria-label="分享与保存">
      <div class="modal-head"><h3>${esc(title || '导出完成')}</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <div class="share-list">${rows}</div>
      <div class="modal-actions">
        ${shareQueue.length > 1 ? `<button type="button" class="btn btn-amber" onclick="shareAll()">一次分享全部 ${shareQueue.length} 张</button>` : ''}
        <button type="button" class="btn btn-ghost" onclick="closeModal()">关闭</button>
      </div>
    </div>
  </div>`;
} // 结束当前代码块

/* 是不是 iPhone / iPad（iPadOS 13+ 的 Safari 会把自己报成 Macintosh，要靠触摸点数区分） */
function isIOSDevice() { // 定义函数 是否为 IOS Device
  const ua = navigator.userAgent || ''; // 定义常量 ua，值为 navigator.用户Agent || ''
  if (/iPad|iPhone|iPod/.test(ua)) return true; // 如果 /iPad|i电话|iPod/.test ua 则执行
  if ((navigator.platform === 'MacIntel' || /Macintosh/.test(ua)) && (navigator.maxTouchPoints || 0) > 1) return true; // 如果 navigator.platform === 'MacIntel'，或 /Macintosh/.tes… 则执行
  return false; // 返回 false
} // 结束当前代码块

/* 多个文件一起交付：
   - Windows / Mac 电脑：直接逐个下载，不弹分享面板
   - iPhone / iPad：一次把所有文件交给系统共享面板（可一次「存储 N 张图像」到相册） */
async function deliverFiles(items) { // 定义异步函数 配送 文件
  if (!items || !items.length) return false; // 如果 菜品条目 不存在，或 菜品条目 为空 则执行
  items = items.map((it) => Object.assign({}, it, { name: formatExportFileName(it.name) })); // 逐项转换生成新数组
  if (!isIOSDevice()) { // 如果 !是否为IOSDevice 则执行
    items.forEach((it, k) => setTimeout(() => downloadBlob(it.blob, it.name), k * 180)); // 延迟执行回调
    toast(items.length > 1 ? `已开始下载 ${items.length} 个文件` : '已开始下载'); // 调用 轻提示
    return true; // 返回 true
  } // 结束当前代码块
  try { // 异常保护：尝试执行
    if (navigator.canShare) { // 如果 navigator.can 分享 存在 则执行
      const files = items.map((it) => new File([it.blob], it.name, { type: it.blob.type || 'image/png' })); // 定义常量 文件（箭头函数）
      if (navigator.canShare({ files })) { // 如果 navigator.是否可分享 文件 则执行
        await navigator.share({ files, title: items[0].name }); // 等待异步操作 分享
        return true; // 返回 true
      } // 结束当前代码块
    } // 结束当前代码块
  } catch (err) { // 捕获异常，避免流程中断
    if (err && err.name === 'AbortError') return true; // 如果 err 存在，且 err.name 等于 AbortError 则执行
    console.warn('直接分享不成立（多半是异步后失去手势），改用分享面板', err); // 输出调试日志
  } // 结束当前代码块
  openShareModal(items, `导出完成 · 共 ${items.length} 张`); // 调用 打开 分享 弹窗
  return false; // 返回 false
} // 结束当前代码块

function formatExportFileName(filename) { // 定义函数 格式化 导出 文件 名称
  const raw = String(filename || '导出').trim(); // 定义常量 raw，值为 String
  const app = (typeof sanitizeFileName === 'function' ? sanitizeFileName(appName()) : appName()).replace(/\s+/g, '') || APP_NAME_DEFAULT; // 当前应用名称（用于文件名，去掉非法字符）
  const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const appRe = escRe(app);
  if (new RegExp('^\\d{4}-\\d{2}-\\d{2}_\\d{2}-\\d{2}-\\d{2}_.+_' + appRe + '(\\.[A-Za-z0-9]+)?$').test(raw)) return raw;
  const dot = raw.lastIndexOf('.'); // 定义常量 dot，值为 last Index Of
  const ext = (dot > 0 && dot >= raw.length - 6) ? raw.slice(dot) : ''; // 定义常量 ext，值为 (dot > 0 && dot >= raw.length…
  let base = (dot > 0 && ext) ? raw.slice(0, dot) : raw; // 定义变量 base，值为 (dot > 0 && ext) ? raw.slice(…
  base = base.replace(/^Amazing![-_]/i, ''); // 兼容旧前缀
  base = base.replace(new RegExp('^' + appRe + '[-_]'), ''); // 去掉当前应用名前缀
  base = base.replace(/_Amazing!$/i, ''); // 兼容旧后缀
  base = base.replace(new RegExp('_' + appRe + '$'), ''); // 去掉当前应用名后缀
  base = base.replace(/_20\d{2}-\d{2}-\d{2}$/, ''); // 更新 base：replace
  base = base.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '').replace(/-+$/g, '');
  if (!base) base = '数据';
  const np = bjParts(new Date());
  const d = `${np.y}-${pad(np.mo)}-${pad(np.d)}`;
  const t = `${pad(np.hh)}-${pad(np.mi)}-${pad(np.ss)}`;
  return `${d}_${t}_${base}_${app}${ext}`;
}

function downloadBlob(blob, filename) {
  filename = formatExportFileName(filename);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* Windows / Mac：直接下载。iPad/iPhone：优先弹系统「共享」面板；异步后拿不到手势时，改为弹「分享 / 保存」窗口，点按钮再调 share */
async function deliverFile(blob, filename) {
  filename = formatExportFileName(filename);
  if (!isIOSDevice()) {
    downloadBlob(blob, filename);
    toast('已开始下载：' + filename);
    return true;
  }
  const type = blob.type || (/\.pdf$/i.test(filename) ? 'application/pdf' : 'image/png');
  try {
    const file = new File([blob], filename, { type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: filename });
      return true;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return true;
    console.warn('直接分享不成立（多半是异步后失去手势），改用分享面板', err);
  }
  openShareModal([{ blob, name: filename }], filename);
  return false;
}

async function exportReceiptPNG(d) {
  try {
    toast('正在生成图片…');
    const canvas = await captureReceipt(d);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('生成图片失败');
    await deliverFile(blob, fileBase(d) + '.png');
    toast('图片已生成，点「分享 / 保存」弹系统面板');
  } catch (err) {
    console.error(err);
    toast('图片导出失败：' + ((err && err.message) || '请稍后重试'));
  }
}

function canvasToPdf(canvases, orient) {
  const jsPDFCtor = (window.jspdf && window.jspdf.jsPDF) || null;
  if (!jsPDFCtor) throw new Error('PDF 组件未加载，请检查网络后刷新重试');
  const useOrient = orient || 'portrait';
  const isLand = useOrient === 'landscape';
  const pdf = new jsPDFCtor({ orientation: isLand ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const pageW = isLand ? 297 : 210, pageH = isLand ? 210 : 297, margin = 8;
  const contentW = pageW - 2 * margin;
  const contentH = pageH - 2 * margin;
  let firstPage = true;

  canvases.forEach((canvas) => {
    const imgW = Math.min(contentW, canvas.width * 25.4 / 96);
    const imgX = margin + (contentW - imgW) / 2;
    const imgH = canvas.height * imgW / canvas.width;
    if (imgH <= contentH) {
      if (!firstPage) pdf.addPage();
      firstPage = false;
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', imgX, margin, imgW, imgH);
    } else {
      const pxPerPage = canvas.width * contentH / imgW;
      let y = 0;
      while (y < canvas.height - 0.5) {
        const sliceH = Math.min(pxPerPage, canvas.height - y);
        const c = document.createElement('canvas');
        c.width = canvas.width;
        c.height = Math.ceil(sliceH);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(canvas, 0, y, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
        if (!firstPage) pdf.addPage();
        firstPage = false;
        pdf.addImage(c.toDataURL('image/jpeg', 0.95), 'JPEG', imgX, margin, imgW, sliceH * imgW / canvas.width);
        y += sliceH;
      }
    }
  });
  return pdf;
}

async function exportReceiptPDF(d) {
  try {
    toast('正在生成 PDF…');
    const canvas = await captureReceipt(d);
    const pdf = canvasToPdf([canvas], 'portrait');
    await deliverFile(pdf.output('blob'), fileBase(d) + '.pdf');
    toast('PDF 已生成，点「分享 / 保存」弹系统面板');
  } catch (err) {
    console.error(err);
    toast('PDF 导出失败：' + ((err && err.message) || '请稍后重试'));
  }
}

function exportCurrentReceipt(kind) {
  if (!receiptModalCtx) return;
  const d = receiptModalCtx;
  if (kind === 'png') exportReceiptPNG(d); else exportReceiptPDF(d);
}

function exportCustomer(customerId, kind) {
  const d = receiptData(customerId);
  if (!d) { toast('该顾客在所选区间暂无收款记录'); return; }
  if (kind === 'png') exportReceiptPNG(d); else exportReceiptPDF(d);
}

function exportPendingCustomer(customerId, kind) {
  const d = pendingReceiptData(customerId);
  if (!d) { toast('该顾客在所选区间暂无待收款'); return; }
  if (kind === 'png') exportReceiptPNG(d); else exportReceiptPDF(d);
}

async function batchExportPendingPDF() {
  return batchPending('pdf');
}

async function batchExportPDF() {
  return batchPaid('pdf');
}

/* 周结算「收款回执」：把所选区间内全部已收款订单汇总成一张总回执 */
function settleReceiptAckData(range) {
  const paid = db.orders.filter((o) => o.status === 'paid' && o.paidAt && inRange(dateKey(new Date(o.paidAt)), range))
    .sort((a, b) => new Date(a.paidAt) - new Date(b.paidAt));
  const due = r2(paid.reduce((s, o) => s + (Number(o.total) || 0), 0));
  const received = r2(paid.reduce((s, o) => s + (Number(o.received) || 0), 0));
  const tip = r2(paid.reduce((s, o) => s + Math.max(0, r2((Number(o.received) || 0) - (Number(o.total) || 0))), 0));
  const disc = r2(paid.reduce((s, o) => s + Math.max(0, r2((Number(o.total) || 0) - (Number(o.received) || 0))), 0));
  const people = new Set(paid.map((o) => o.customerId || o.customerName));
  const receiptNo = 'HK-' + range.start.replace(/-/g, '') + '-' + range.end.replace(/-/g, '');
  return { range, orders: paid, customers: people.size, due, received, tip, disc, receiptNo, issued: dateKey(new Date()) };
}

function receiptAckHTML(d) {
  const fsCls = docFontPx() !== 14 ? ` rc-fs-${docFontPx()}` : '';
  const s = bjParts(parseKey(d.range.start)), e = bjParts(parseKey(d.range.end));
  const dayText = (dd) => `${dd.y}.${pad(dd.mo)}.${pad(dd.d)}`;
  const rangeText = d.range.start === d.range.end ? dayText(s) : `${dayText(s)} – ${dayText(e)}`;
  const issued = d.issued.split('-');
  const rows = d.orders.map((o, i) => {
    const dt = bjParts(o.paidAt);
    const time = `${dt.mo}-${pad(dt.d)} ${pad(dt.hh)}:${pad(dt.mi)}`;
    const diff = r2((Number(o.received) || 0) - (Number(o.total) || 0));
    const diffText = diff > 0.004 ? `+${fmt(diff)}` : diff < -0.004 ? `-${fmt(-diff)}` : '—';
    return `<tr class="rc-main">
      <td>${i + 1}</td>
      <td>${esc(o.customerName || '')}</td>
      <td>#${esc(o.orderNo || '')}</td>
      <td>${time}</td>
      <td class="r">${fmt(o.total)}</td>
      <td class="r">${fmt(o.received || 0)}</td>
      <td class="r">${diffText}</td>
    </tr>`;
  }).join('');
  return `<div class="receipt${fsCls}">
    <div class="rc-top">
      <div><div class="rc-sub">PAYMENT ACKNOWLEDGEMENT · 收款回执</div></div>
      <div class="rc-meta">回执编号<br><strong>NO. ${esc(d.receiptNo)}</strong></div>
    </div>
    <div class="rc-title">收 款 回 执</div>
    <div class="rc-info">
      <div class="rc-info-item"><span>结算周期</span><strong>${rangeText}</strong></div>
      <div class="rc-info-item"><span>已收笔数</span><strong>${d.orders.length} 笔</strong></div>
      <div class="rc-info-item"><span>结算顾客</span><strong>${d.customers} 位</strong></div>
      <div class="rc-info-item"><span>出具日期</span><strong>${issued[0]}年${Number(issued[1])}月${Number(issued[2])}日</strong></div>
    </div>
    <table class="rc-table">
      <thead>
        <tr><th style="width:40px">序号</th><th>顾客</th><th>订单号</th><th>收款时间</th><th class="r">应收</th><th class="r">实收</th><th class="r">差额</th></tr>
      </thead>
      <tbody>${rows || '<tr><td colspan="7" style="text-align:center;color:#8b948d;padding:18px">本周期暂无已收款记录</td></tr>'}</tbody>
    </table>
    <div class="rc-totals">
      <div class="rc-total-row"><span>应收合计</span><strong>${fmt(d.due)}</strong></div>
      ${d.disc > 0 ? `<div class="rc-total-row"><span style="color:#b94336">少收 / 折扣</span><strong style="color:#b94336">-${fmt(d.disc)}</strong></div>` : ''}
      <div class="rc-total-row tip-strong"><span>小费合计</span><strong>${fmt(d.tip)}</strong></div>
      <div class="rc-total-row grand"><span>实收合计</span><strong>${fmt(d.received)}</strong></div>
    </div>
    ${tipThanksHTML(d.tip)}
    <div class="rc-foot">
      <span>本回执为所选周期款项收讫汇总凭证，供对账参考。</span>
      <span>收款回执 · ${rangeText}</span>
    </div>
  </div>`;
}

async function exportSettleReceiptAck() {
  const range = currentRange();
  const d = settleReceiptAckData(range);
  if (!d.orders.length) { toast('当前区间暂无已收款记录'); return; }
  if (typeof html2canvas === 'undefined') { toast('导出组件未加载，请检查网络后刷新重试'); return; }
  if (!window.jspdf) { toast('PDF 组件未加载，请检查网络后刷新重试'); return; }
  try {
    toast('正在生成收款回执…');
    try { await document.fonts.ready; } catch (e) {}
    const stage = document.getElementById('receiptStage');
    stage.style.width = '720px';
    stage.innerHTML = receiptAckHTML(d);
    const node = stage.querySelector('.receipt');
    await new Promise((r) => setTimeout(r, 40));
    const canvas = await html2canvas(node, { scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true });
    const pdf = canvasToPdf([canvas], 'portrait');
    await deliverFile(pdf.output('blob'), `收款回执_${range.start}_至_${range.end}.pdf`);
    toast('收款回执已生成，点「分享 / 保存」弹系统面板');
  } catch (err) {
    console.error(err);
    toast('收款回执导出失败：' + ((err && err.message) || '请稍后重试'));
  }
}

/* 批量：kind='png' 出多张图片（可一次存到相册），kind='pdf' 出一个多页 PDF；均优先走系统分享面板 */
async function batchPending(kind) {
  const range = currentRange();
  const { cards } = settleData(range);
  const list = cards.filter((c) => c.pending.length > 0);
  if (!list.length) { toast('当前区间暂无待收款记录'); return; }
  if (typeof html2canvas === 'undefined') { toast('导出组件未加载，请检查网络后刷新重试'); return; }
  try {
    const entries = [];
    for (let i = 0; i < list.length; i++) {
      toast(`正在生成待收款单 ${i + 1}/${list.length}：${list[i].name}`);
      const d = pendingReceiptData(list[i].customerId);
      if (!d) continue;
      const canvas = await captureReceipt(d);
      entries.push({ canvas, name: `${fileBase(d)}` });
      await new Promise((r) => setTimeout(r, 40));
    }
    if (!entries.length) { toast('没有可导出的待收款单'); return; }
    if (kind === 'png') {
      const items = [];
      for (const e of entries) {
        const blob = await new Promise((res) => e.canvas.toBlob(res, 'image/png'));
        if (blob) items.push({ blob, name: e.name + '.png' });
      }
      await deliverFiles(items);
      toast(`待收款单图片 ${items.length} 张已就绪`);
    } else {
      if (!window.jspdf) { toast('PDF 组件未加载，请检查网络后刷新重试'); return; }
      const pdf = canvasToPdf(entries.map((e) => e.canvas), 'portrait');
      await deliverFile(pdf.output('blob'), `待收款单_${range.start}_至_${range.end}_共${entries.length}人.pdf`);
      toast(`已生成 ${entries.length} 张待收款单 PDF，点「分享 / 保存」弹系统面板`);
    }
  } catch (err) {
    console.error(err);
    toast('批量导出失败：' + ((err && err.message) || '请稍后重试'));
  }
}

async function batchPaid(kind) {
  const range = currentRange();
  const { cards } = settleData(range);
  const list = cards.filter((c) => c.count > 0);
  if (!list.length) { toast('当前区间暂无已收款记录'); return; }
  if (typeof html2canvas === 'undefined') { toast('导出组件未加载，请检查网络后刷新重试'); return; }
  try {
    const entries = [];
    for (let i = 0; i < list.length; i++) {
      toast(`正在生成收款单 ${i + 1}/${list.length}：${list[i].name}`);
      const d = receiptData(list[i].customerId);
      if (!d) continue;
      const canvas = await captureReceipt(d);
      entries.push({ canvas, name: `${fileBase(d)}` });
      await new Promise((r) => setTimeout(r, 40));
    }
    if (!entries.length) { toast('没有可导出的收款单'); return; }
    if (kind === 'png') {
      const items = [];
      for (const e of entries) {
        const blob = await new Promise((res) => e.canvas.toBlob(res, 'image/png'));
        if (blob) items.push({ blob, name: e.name + '.png' });
      }
      await deliverFiles(items);
      toast(`收款单图片 ${items.length} 张已就绪`);
    } else {
      if (!window.jspdf) { toast('PDF 组件未加载，请检查网络后刷新重试'); return; }
      const pdf = canvasToPdf(entries.map((e) => e.canvas), 'portrait');
      await deliverFile(pdf.output('blob'), `收款单_${range.start}_至_${range.end}_共${entries.length}人.pdf`);
      toast(`已生成 ${entries.length} 张收款单 PDF，点「分享 / 保存」弹系统面板`);
    }
  } catch (err) {
    console.error(err);
    toast('批量导出失败：' + ((err && err.message) || '请稍后重试'));
  }
}

/* =========================================================
   菜品单导出（按分类顺序排列，不含价格）
   ========================================================= */
function dishListHTML() {
  const groups = new Map();
  db.dishes.forEach((d) => {
    const c = d.category || '未分类';
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push(d);
  });
  const now = new Date();
  const sections = Array.from(groups.entries()).map(([c, items]) => `
    <div class="dl-cat">
      <div class="dl-cat-name">${esc(c)}</div>
      <div class="dl-items">${items.map((d) => `<div class="dl-item"><span>${esc(d.name)}</span></div>`).join('')}</div>
    </div>`).join('');
  return `<div class="dishlist">
    <div class="dl-top">
      <div><div class="dl-top-title">菜品单</div><div class="dl-sub">按分类排序 · 不含价格</div></div>
      <div class="dl-date">导出日期：${bjParts(now).y}年${bjParts(now).mo}月${bjParts(now).d}日<br>共 ${db.dishes.length} 个菜品</div>
    </div>
    <div class="dl-title">菜 品 单</div>
    ${sections}
    <div class="dl-foot"><span>按分类顺序排列 · 不含价格</span></div>
  </div>`;
}

async function exportDishList(kind) {
  if (!db.dishes.length) { toast('还没有菜品'); return; }
  if (typeof html2canvas === 'undefined') { toast('导出组件未加载，请检查网络后刷新重试'); return; }
  try {
    toast(kind === 'pdf' ? '正在生成菜品单 PDF…' : '正在生成菜品单图片…');
    try { await document.fonts.ready; } catch (e) {}
    const stage = document.getElementById('receiptStage');
    stage.innerHTML = dishListHTML();
    const node = stage.querySelector('.dishlist');
    await new Promise((r) => setTimeout(r, 40));
    const canvas = await html2canvas(node, { scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true });
    const ds = dateKey(new Date());
    if (kind === 'pdf') {
      const pdf = canvasToPdf([canvas]);
      await deliverFile(pdf.output('blob'), `菜品单_${ds}.pdf`);
      toast('菜品单 PDF 已生成，点「分享 / 保存」弹系统面板');
    } else {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('生成图片失败');
      await deliverFile(blob, `菜品单_${ds}.png`);
      toast('菜品单图片已生成，点「分享 / 保存」弹系统面板');
    }
  } catch (err) {
    console.error(err);
    toast('导出失败：' + ((err && err.message) || '请稍后重试'));
  }
}

/* =========================================================
   弹窗通用
   ========================================================= */
function closeModal() {
  const root = document.getElementById('modalRoot');
  if (root) root.innerHTML = '';
  window.__demoSheetOrders = null;
  payCtx = null;
  receiptModalCtx = null;
  if (typeof flavorCtx !== 'undefined') flavorCtx = null;
  if (typeof editOrderPicked !== 'undefined') editOrderPicked = [];
  if (typeof orderDetailKey !== 'undefined') orderDetailKey = '';
  window.removeEventListener('resize', fitReceiptPreview);
}
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

function openFormModal(cfg) {
  const fields = cfg.fields;
  const values = cfg.values || {};
  const inputs = fields.map((f, i) => {
    const val = esc(values[f.key] == null ? '' : values[f.key]);
    const ph = esc(f.placeholder || '');
    if (f.type === 'textarea') {
      return `<div class="field"><label>${esc(f.label)}</label><textarea id="mf_${i}" placeholder="${ph}">${val}</textarea></div>`;
    }
    const extra = f.type === 'number' ? 'step="0.01" min="0" inputmode="decimal"' : '';
    return `<div class="field"><label>${esc(f.label)}</label><input id="mf_${i}" type="${f.type || 'text'}" ${extra} placeholder="${ph}" value="${val}"></div>`;
  }).join('');

  document.getElementById('modalRoot').innerHTML = `
  <div class="modal-mask" onclick="if(event.target===this) closeModal()">
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${esc(cfg.title)}</h3><button type="button" class="modal-close" onclick="closeModal()">✕</button></div>
      <form id="modalForm" novalidate>
        ${inputs}
        <div class="modal-actions" style="margin-top:6px">
          <button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button>
          <button type="submit" class="btn btn-primary">保存</button>
        </div>
      </form>
    </div>
  </div>`;

  const form = document.getElementById('modalForm');
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const out = {};
    fields.forEach((f, i) => { const el = document.getElementById('mf_' + i); out[f.key] = el ? el.value.trim() : ''; });
    if (cfg.onSubmit(out) === true) closeModal();
  });
  /* 不自动聚焦首个输入框，避免一打开就弹键盘 */
}

