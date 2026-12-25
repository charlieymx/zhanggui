/* 导出视图 */
/* =========================================================
   视图：导出（三个独立 CSV 导出块：订单 / 口味·顾客·菜品 / 周结算）
   ========================================================= */
ui.expOrderStatus = ui.expOrderStatus || 'all'; // 更新 ui.exp 订单 状态：ui.exp订单状态 || '全部'
ui.expOrderDate = ui.expOrderDate || ''; // 更新 ui.exp 订单 日期：ui.exp订单日期 || ''

function exportRawDatabaseCSV() { // 定义函数 导出 Raw Database CSV
  const csv = dataToCSV(exportPayload()); // 定义常量 CSV，值为 数据 To CSV
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `Amazing!-原始数据_${dateKey(new Date())}.csv`); // 调用 下载 文件块
  toast('已导出原始数据 CSV'); // 提示用户：已导出原始数据 CSV
} // 结束当前代码块
function exportRawDatabaseJSON() { // 定义函数 导出 Raw Database JSON
  const raw = JSON.stringify(bjNormalizeTimestamps(db), null, 2); // 定义常量 raw，值为 转成 JSON 字符串
  downloadBlob(new Blob([raw], { type: 'application/json;charset=utf-8' }), `Amazing!-database原始_${dateKey(new Date())}.json`); // 调用 下载 文件块
  toast('已导出原始 JSON 备份'); // 提示用户：已导出原始 JSON 备份
} // 结束当前代码块
function xmlEscape(s) { // 定义函数 xml Escape
  return String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/\r/g, '&#13;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ''); // 返回 String
} // 结束当前代码块
function buildSimpleXlsxBlob(sheetName, rows2D) { // 定义函数 构建 Simple Xlsx 文件块
  const sheets = Array.isArray(sheetName) ? sheetName : [{ name: sheetName || 'Sheet1', rows: rows2D || [] }]; // 定义常量 sheets，值为 是否为 Array
  const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); return c >>> 0; }); // 定义常量 crc Table（箭头函数）
  const crc32 = (bytes) => { let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }; // 定义常量 crc32（箭头函数）
  const enc = new TextEncoder(); // 定义常量 enc，值为 新建 文本Encoder()
  const colLetter = (idx) => { let n = idx + 1, out = ''; while (n > 0) { const m = (n - 1) % 26; out = String.fromCharCode(65 + m) + out; n = Math.floor((n - 1) / 26); } return out; }; // 定义常量 列 Letter（箭头函数）
  const sheetXml = (rows) => { // 定义常量 点菜单 Xml（箭头函数）
    const body = (rows || []).map((row, rIdx) => { // 定义常量 body（箭头函数）
      const cells = (row || []).map((val, cIdx) => { // 定义常量 cells（箭头函数）
        const ref = colLetter(cIdx) + (rIdx + 1); // 定义常量 ref，值为 列 Letter
        if (typeof val === 'number' && isFinite(val)) return `<c r="${ref}" s="1"><v>${val}</v></c>`; // 如果 值 是 number 类型，且 是否为Finite 值 则执行
        const style = rIdx === 0 ? 2 : 1; // 定义常量 style，值为 rIdx === 0 ? 2 : 1
        return `<c r="${ref}" t="inlineStr" s="${style}"><is><t xml:space="preserve">${xmlEscape(val)}</t></is></c>`; // 返回 `<c r="{ref}" t="inlineStr" s…
      }).join(''); // 处理 }).join('');
      return `<row r="${rIdx + 1}">${cells}</row>`; // 返回 `<行 r="{rIdx + 1}">{cells}</行…
    }).join(''); // 处理 }).join('');
    const colCount = (rows || []).reduce((mx, r) => Math.max(mx, (r || []).length), 0); // 定义常量 列 统计（箭头函数）
    const widths = []; // 定义常量 widths 列表
    for (let c = 0; c < colCount; c++) { // 遍历 let c = 0; c < 列统计; c++
      let w = 8; // 定义变量 w，值为 数值 8
      (rows || []).forEach((r) => { // 遍历数组逐项处理
        const v = r && r[c] !== undefined && r[c] !== null ? String(r[c]) : ''; // 定义常量 v，值为 r && r[c] !== undefined && r[…
        let len = 0; // 定义变量 len，值为 数值 0
        for (let i = 0; i < v.length; i++) len += v.charCodeAt(i) > 255 ? 2 : 1; // 遍历 let i = 0; i < v.length; i++) len…
        if (len > w) w = len; // 如果 len 大于 w 则执行
      }); // 结束回调或链式调用
      widths.push(Math.min(w + 2, 60)); // 向数组追加元素
    } // 结束当前代码块
    const colsXml = widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : ''; // 定义常量 cols Xml，值为 widths.length ? `<cols>{width…
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${colsXml}<sheetData>${body}</sheetData></worksheet>`; // 返回 `<?xml version="1.0" encoding…
  }; // 结束回调或链式调用
  const safeName = (n, i) => String(n || ('Sheet' + (i + 1))).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31) || ('Sheet' + (i + 1)); // 定义常量 safe 名称（箭头函数）
  const files = [ // 定义常量 文件 列表
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`], // 逐项转换生成新数组
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`], // 处理 ['rels/.rels', `<?xml version="…
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xmlEscape(safeName(s.name, i))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`], // 逐项转换生成新数组
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`], // 逐项转换生成新数组
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8F5E9"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment wrapText="0" vertical="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`], // 处理 ['xl/styles.xml', `<?xml versio…
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s.rows)]) // 逐项转换生成新数组
  ]; // 处理 ];
  const chunks = [], central = []; // 定义常量 chunks 列表
  let offset = 0; // 定义变量 offset，值为 数值 0
  files.forEach(([name, text]) => { // 遍历数组逐项处理
    const nb = enc.encode(name), data = enc.encode(text); // 定义常量 nb，值为 encode
    const crc = crc32(data); // 定义常量 crc，值为 crc32
    const lh = new Uint8Array(30 + nb.length); // 定义常量 lh，值为 新建 Uint8Array(30 + nb.length)
    const lv = new DataView(lh.buffer); // 定义常量 lv，值为 新建 数据视图(lh.buffer)
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true); // 调用 设置 Uint32
    lv.setUint16(10, 0, true); lv.setUint16(12, 0x21, true); lv.setUint32(14, crc, true); // 调用 设置 Uint16
    lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true); lv.setUint16(26, nb.length, true); lv.setUint16(28, 0, true); // 调用 设置 Uint32
    lh.set(nb, 30); // 调用 设置
    chunks.push(lh, data); // 向数组追加元素
    const ch = new Uint8Array(46 + nb.length); // 定义常量 ch，值为 新建 Uint8Array(46 + nb.length)
    const cv = new DataView(ch.buffer); // 定义常量 cv，值为 新建 数据视图(ch.buffer)
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true); // 调用 设置 Uint32
    cv.setUint16(12, 0, true); cv.setUint16(14, 0x21, true); cv.setUint32(16, crc, true); // 调用 设置 Uint16
    cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, nb.length, true); // 调用 设置 Uint32
    cv.setUint16(30, 0, true); cv.setUint16(32, 0, true); cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, offset, true); // 调用 设置 Uint16
    ch.set(nb, 46); // 调用 设置
    central.push(ch); // 向数组追加元素
    offset += lh.length + data.length; // 更新 offset：lh.length + 数据.length
  }); // 结束回调或链式调用
  const centralSize = central.reduce((sum, c) => sum + c.length, 0); // 定义常量 central 尺寸（箭头函数）
  const endRec = new Uint8Array(22); // 定义常量 end Rec，值为 新建 Uint8Array(22)
  const ev = new DataView(endRec.buffer); // 定义常量 ev，值为 新建 数据视图(endRec.buffer)
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(4, 0, true); ev.setUint16(6, 0, true); // 调用 设置 Uint32
  ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); // 调用 设置 Uint16
  ev.setUint32(12, centralSize, true); ev.setUint32(16, offset, true); ev.setUint16(20, 0, true); // 调用 设置 Uint32
  return new Blob([...chunks, ...central, endRec], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }); // 返回 新建 文件块([...chunks, ...central…
} // 结束当前代码块
async function cloudFetchAllRawRows() {
  if (!cloudConfigured()) throw new Error('请先在设置里登录云端');
  if (cloudCfg.role !== 'owner') throw new Error('只有炊事员可以导出云端原始表');
  const j = await cloudCall('raw_export');
  return Array.isArray(j.rows) ? j.rows : [];
}
async function exportCloudRawTableXLSX() { // 定义异步函数 导出 云端 Raw Table XLSX
  try { // 异常保护：尝试执行
    toast('正在从云端拉取整表原始数据…'); // 提示用户：正在从云端拉取整表原始数据…
    const rows = await cloudFetchAllRawRows(); // 定义常量 行，值为 云端 请求 全部 Raw 行
    if (!rows.length) { toast('云端表里没有数据'); return; } // 如果 !行.length 轻提示 '云端表里没有数据' 则执行
    const map = new Map(); // 多表分组：每张表一个 sheet
    rows.forEach((r) => {
      const t = String(r.table || (String(r.id || '').split(':')[0]) || 'data').replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31) || 'data';
      if (!map.has(t)) map.set(t, [['id', 'updated_at', 'data']]);
      map.get(t).push([r.id, bjISOfy(r.updated_at), typeof r.data === 'string' ? r.data : JSON.stringify(r.data)]);
    });
    const sheets = Array.from(map.entries()).map(([name, tableRows]) => ({ name, rows: tableRows }));
    downloadBlob(buildSimpleXlsxBlob(sheets), `${appName()}-云端原始表_${dateKey(new Date())}.xlsx`);
    toast(`已导出云端原始表 Excel（${sheets.length} 张表 / ${rows.length} 行）`); // 提示用户：已导出云端原始表 Excel
  } catch (e) { toast('导出失败：' + (e && e.message ? e.message : e)); } // 捕获异常，避免流程中断
} // 结束当前代码块
async function exportCloudRawTableJSON() { // 定义异步函数 导出 云端 Raw Table JSON
  try { // 异常保护：尝试执行
    const rows = await cloudFetchAllRawRows(); // 定义常量 行，值为 云端 请求 全部 Raw 行
    const bjRows = rows.map((r) => Object.assign({}, r, { updated_at: bjISOfy(r.updated_at) })); // 定义常量 bj 行（箭头函数）
    downloadBlob(new Blob([JSON.stringify(bjRows, null, 2)], { type: 'application/json;charset=utf-8' }), `${appName()}-云端原始表_${dateKey(new Date())}.json`); // 序列化为 JSON 字符串
    toast(`已导出云端原始表 JSON（${rows.length} 行）`); // 提示用户：已导出云端原始表 JSON（${rows.leng…
  } catch (e) { toast('导出失败：' + (e && e.message ? e.message : e)); } // 捕获异常，避免流程中断
} // 结束当前代码块

function buildExpenseFlatCSV(list) { // 定义函数 构建 支出 Flat CSV
  const sorted = list.slice().sort((a, b) => String(a.deliverDate || '').localeCompare(String(b.deliverDate || '')) || String(a.shop || '').localeCompare(String(b.shop || ''))); // 定义常量 sorted（箭头函数）
  const rows = [['支出日期', '配送日期', '商家', '预计金额', '实付金额', '支付方式', '备注']]; // 定义常量 行 列表
  let expSum = 0, paidSum = 0; // 定义变量 exp Sum，值为 数值 0, paidSum = 0
  sorted.forEach((e) => { // 遍历数组逐项处理
    const ex = e.expected === null || e.expected === undefined || e.expected === '' ? '' : (Number(e.expected) || 0); // 定义常量 ex，值为 e.expected === null || e.expe…
    const pd = Number(e.amount) || 0; // 定义常量 pd，值为 Number
    if (ex !== '') expSum += ex; // 如果 ex 不等于 则执行
    paidSum += pd; // 更新 已收款 Sum：pd
    rows.push([e.payDate || '', e.deliverDate || '', e.shop || '', ex === '' ? '' : ex.toFixed(2), pd.toFixed(2), e.method || '', e.note || '']); // 向数组追加元素
  }); // 结束回调或链式调用
  rows.push(['合计', '', '共 ' + sorted.length + ' 笔', expSum.toFixed(2), paidSum.toFixed(2), '', '']); // 向数组追加元素
  return '\uFEFF' + rows.map((r) => csvRow(r)).join('\r\n'); // 返回 '\uFEFF' + 行.map((r) => CSV行(…
} // 结束当前代码块
function downloadExpenseListCSV(list, tag) { // 定义函数 下载 支出 列表 CSV
  if (!list || !list.length) { toast('没有可导出的支出记录'); return; } // 如果 列表 不存在，或 !列表.length 轻提示 '没有可导出的支出记录' 则执行
  const fname = `Amazing!-支出${tag ? '_' + tag : ''}_${dateKey(new Date())}.csv`; // 定义常量 fname，值为 `Amazing!-支出{标签 ? '' + 标签 : '…
  downloadBlob(new Blob([buildExpenseFlatCSV(list)], { type: 'text/csv;charset=utf-8' }), fname); // 调用 下载 文件块
  toast(`已导出 ${list.length} 笔支出 CSV`); // 提示用户：已导出 ${list.length} 笔支出 CSV
} // 结束当前代码块
function exportExpenseDayCSV() { // 定义函数 导出 支出 日 CSV
  const st = expState(); // 定义常量 st，值为 exp 状态
  const list = (db.expenses || []).filter((e) => e.deliverDate === st.deliverDate); // 定义常量 列表（箭头函数）
  downloadExpenseListCSV(list, st.deliverDate); // 调用 下载 支出 列表 CSV
} // 结束当前代码块
function exportExpenseAllCSV() { // 定义函数 导出 支出 全部 CSV
  downloadExpenseListCSV((db.expenses || []).slice(), '全部'); // 调用 下载 支出 列表 CSV
} // 结束当前代码块
function setExpCsvDate(d) { ui.expCsvDate = d || ''; render(); } // 定义函数 设置 Exp CSV 日期
function exportExpenseFilteredCSV() { // 定义函数 导出 支出 Filtered CSV
  const d = ui.expCsvDate || ''; // 定义常量 d，值为 ui.expCSV日期 || ''
  const list = (db.expenses || []).filter((e) => !d || e.deliverDate === d); // 定义常量 列表（箭头函数）
  downloadExpenseListCSV(list, d || '全部'); // 调用 下载 支出 列表 CSV
} // 结束当前代码块

function viewExport() { // 定义函数 视图 导出
  const range = currentRange(); // 定义常量 区间，值为 当前 区间
  const dates = deliveryDates(); // 定义常量 dates，值为 配送 Dates
  let oCount = db.orders.length; // 定义变量 o 统计，值为 db.订单列表.length
  if (ui.expOrderStatus !== 'all' || ui.expOrderDate) { // 如果 ui.exp 订单 状态 不等于 all，或 ui.exp 订单 日期 存在 则执行
    oCount = db.orders.filter((o) => (ui.expOrderStatus === 'all' || o.status === ui.expOrderStatus) && (!ui.expOrderDate || String(o.deliverAt || '').slice(0, 10) === ui.expOrderDate)).length; // 按条件过滤数组
  } // 结束当前代码块
  const { cards } = settleData(range); // 解构取出 cards
  const scount = cards.filter((c) => c.count > 0 || c.pending.length > 0).length; // 定义常量 scount（箭头函数）
  const expDateSet = {}; // 定义常量 exp 日期 设置 对象
  (db.expenses || []).forEach((e) => { if (e.deliverDate) expDateSet[e.deliverDate] = true; }); // 遍历数组逐项处理
  const expDates = Object.keys(expDateSet).sort(); // 定义常量 exp Dates，值为 keys
  if (ui.expCsvDate && expDates.indexOf(ui.expCsvDate) < 0) ui.expCsvDate = ''; // 如果 ui.exp CSV 日期 存在，且 exp Dates 不包含 ui.exp CSV 日期 则执行
  /* 以下多行模板生成「视图 导出」的页面 HTML 结构 */
  return `
  <div class="export-view">
  <div class="page-head">
    <h1>导出 CSV 数据</h1>
  </div>

  <section class="panel" style="margin-bottom:14px">
    <div class="panel-title"><h2>① 订单 CSV / Excel</h2></div>
    <div class="toolbar" style="margin:8px 0 12px">
      <div class="seg">
        ${[['all', '全部状态'], ['pending', '待收款'], ['paid', '已收款']].map(([k, l]) => `<button type="button" class="${ui.expOrderStatus === k ? 'active' : ''}" onclick="setExpOrderStatus('${k}')">${l}</button>`).join('')}
      </div>
      <select onchange="setExpOrderDate(this.value)">
        <option value="">全部配送日期</option>
        ${dates.map((d) => `<option value="${d}" ${ui.expOrderDate === d ? 'selected' : ''}>${deliverText(d + 'T00:00').replace(' 00:00', '')}</option>`).join('')}
      </select>
    </div>
    <div class="data-actions" style="max-width:520px">
      <div class="data-row">
        <button type="button" class="btn btn-primary btn-block" onclick="exportOrdersCSV()">导出订单 CSV</button>
        <button type="button" class="btn btn-amber btn-block" onclick="exportOrdersXLSX()">导出订单 Excel（.xlsx）</button>
      </div>
    </div>
  </section>

  <section class="panel" style="margin-bottom:14px">
    <div class="panel-title"><h2>② 口味 · 顾客 · 菜品 CSV</h2></div>
    <div class="data-actions" style="max-width:420px">
      <div class="data-row">
        <button type="button" class="btn btn-primary btn-block" onclick="exportBaseCSV()">导出口味 / 顾客 / 菜品 CSV</button>
        <button type="button" class="btn btn-ghost btn-block" onclick="triggerImportBase()">导入口味 / 顾客 / 菜品 CSV</button>
      </div>
      <input type="file" id="importBaseFile" accept=".csv,.json,text/csv,application/json" style="display:none" onchange="onImportBaseFile(this)">
    </div>
  </section>

  <section class="panel" style="margin-bottom:14px">
    <div class="panel-title"><h2>③ 结算 CSV</h2><span class="summary-hint">${esc(rangeTag(range))} · ${esc(fmtRange(range))}</span></div>
    <div class="toolbar" style="margin:8px 0 10px">
      <button type="button" class="btn btn-ghost btn-sm" onclick="expSettleWeek(0)">本周</button>
      <button type="button" class="btn btn-ghost btn-sm" onclick="expSettleWeek(-1)">上周</button>
      <button type="button" class="btn btn-ghost btn-sm" onclick="weekStep(-1)">上一周期 ‹</button>
      <button type="button" class="btn btn-ghost btn-sm" onclick="weekStep(1)">下一周期 ›</button>
      <button type="button" class="btn btn-ghost btn-sm" onclick="expToggleCustomRange()">${ui.customRange ? '取消自定义' : '自定义区间'}</button>
    </div>
    ${ui.customRange ? `<div class="toolbar" style="margin-bottom:10px"><input type="date" id="expCustomStart" value="${range.start}"> <span class="summary-hint">至</span> <input type="date" id="expCustomEnd" value="${range.end}"> <button type="button" class="btn btn-ghost btn-sm" onclick="expApplyCustomRange()">确定区间</button></div>` : ''}
    <div class="data-actions" style="max-width:360px">
      <button type="button" class="btn btn-amber btn-block" onclick="exportSettleCSV()">导出结算 CSV</button>
    </div>
  </section>
  <section class="panel" style="margin-bottom:14px">
    <div class="panel-title"><h2>④ 支出 CSV</h2></div>
    <div class="toolbar" style="margin:8px 0 12px">
      <select onchange="setExpCsvDate(this.value)">
        <option value="">全部配送日期</option>
        ${expDates.map((d) => `<option value="${d}" ${ui.expCsvDate === d ? 'selected' : ''}>${esc(deliverText(d + 'T00:00').replace(' 00:00', ''))}</option>`).join('')}
      </select>
    </div>
    <div class="data-actions" style="max-width:360px">
      <button type="button" class="btn btn-primary btn-block" onclick="exportExpenseFilteredCSV()">导出支出 CSV</button>
    </div>
  </section>
  <section class="panel" style="margin-bottom:14px">
    <div class="panel-title"><h2>⑤ Database 原始数据（云端整表）</h2></div>
    <div class="data-actions" style="max-width:420px">
      <button type="button" class="btn btn-primary btn-block" onclick="exportCloudRawTableXLSX()">导出云端原始表 Excel（.xlsx）</button>
      <button type="button" class="btn btn-ghost btn-block" onclick="exportCloudRawTableJSON()">导出云端原始表 JSON</button>
      <button type="button" class="btn btn-ghost btn-block" onclick="exportRawDatabaseCSV()">导出本地原始数据 CSV</button>
      <button type="button" class="btn btn-ghost btn-block" onclick="exportRawDatabaseJSON()">导出本地原始 JSON</button>
    </div>
  </section>
  ${formatConfigPanelHTML().replace('<h2>④ 格式配置 CSV</h2>', '<h2>⑥ 格式配置 CSV</h2>').replace('style="margin-top:16px"', 'style="margin-top:14px"')}
  </div>
  `;
} // 结束当前代码块

function setExpOrderStatus(k) { ui.expOrderStatus = k; render(); } // 定义函数 设置 Exp 订单 状态
function setExpOrderDate(v) { ui.expOrderDate = v; render(); } // 定义函数 设置 Exp 订单 日期
function expSettleWeek(off) { ui.customRange = null; ui.weekOffset = off; render(); } // 定义函数 exp 结算 周
function expToggleCustomRange() { // 定义函数 exp 切换 Custom 区间
  if (ui.customRange) { ui.customRange = null; ui.weekOffset = 0; } // 如果 ui.custom 区间 存在 则执行
  else { const r = currentRange(); ui.customRange = { start: r.start, end: r.end }; } // 否则执行以下分支
  render(); // 重新渲染当前视图
} // 结束当前代码块
function expApplyCustomRange() { // 定义函数 exp 应用 Custom 区间
  const s = (document.getElementById('expCustomStart') || {}).value; // 定义常量 s，值为 (document.获取ElementByID('expC…
  const e = (document.getElementById('expCustomEnd') || {}).value; // 定义常量 e，值为 (document.获取ElementByID('expC…
  if (!s || !e || s > e) { toast('请选择正确的起止日期'); return; } // 如果 s 不存在，或 e 不存在，或 s 大于 e) { toast('请选择正确的起止日期' 则执行
  ui.customRange = { start: s, end: e }; // 更新 ui.custom 区间：对象数据
  render(); // 重新渲染当前视图
} // 结束当前代码块

async function exportOrdersCSV() { // 定义异步函数 导出 订单列表 CSV
  const list = db.orders.filter((o) => (ui.expOrderStatus === 'all' || o.status === ui.expOrderStatus) && (!ui.expOrderDate || String(o.deliverAt || '').slice(0, 10) === ui.expOrderDate)); // 定义常量 列表（箭头函数）
  const payload = { customers: db.customers, dishes: db.dishes, flavors: db.flavors, orders: list, settings: db.settings || {} }; // 定义常量 数据载荷 对象
  const blob = new Blob([dataToCSV(payload, { settings: false, customers: false, dishes: false, flavors: false, orders: true })], { type: 'text/csv;charset=utf-8' }); // 定义常量 文件块，值为 新建 文件块([数据ToCSV(数据载荷, { 设置: f…
  downloadBlob(blob, `Amazing!-订单_${dateKey(new Date())}.csv`); // 调用 下载 文件块
  toast(`已开始下载订单 CSV（共 ${list.length} 笔）`); // 提示用户：已开始下载订单 CSV（共 ${list.leng…
} // 结束当前代码块

function exportOrdersXLSX() { // 定义函数 导出 订单列表 XLSX
  const list = db.orders.filter((o) => (ui.expOrderStatus === 'all' || o.status === ui.expOrderStatus) && (!ui.expOrderDate || String(o.deliverAt || '').slice(0, 10) === ui.expOrderDate)); // 定义常量 列表（箭头函数）
  const orderRows = [CSV_PART_HEADERS.orders.slice()]; // 定义常量 订单 行 列表
  const itemRows = [CSV_PART_HEADERS.items.slice()]; // 定义常量 菜品条目 行 列表
  list.forEach((o) => { // 遍历数组逐项处理
    orderRows.push([o.id, o.orderNo || '', o.customerId || '', o.customerName || '', o.status === 'paid' ? '已收款' : '待收款', Number(o.total) || 0, (o.received === null || o.received === undefined || o.received === '') ? '' : (Number(o.received) || 0), bjISOfy(o.createdAt || ''), bjISOfy(o.paidAt || ''), o.deliverAt || '', o.remark || '', o.selfOrder ? 1 : 0, o.orderBy || '', bjFeedbackJSON(o.feedback), bjISOfy(o.acceptedAt || ''), bjISOfy(o.ownerEditedAt || '')]); // 向数组追加元素
    (o.items || []).forEach((it, idx) => itemRows.push([o.id, idx + 1, it.dishId || '', it.name || '', Number(it.price) || 0, Number(it.qty) || 0, itemFlavorOf(it, o), it.shop || ''])); // 遍历数组逐项处理
  }); // 结束回调或链式调用
  const blob = buildSimpleXlsxBlob([{ name: '订单', rows: orderRows }, { name: '订单明细', rows: itemRows }]); // 定义常量 文件块，值为 构建 Simple Xlsx 文件块
  downloadBlob(blob, `Amazing!-订单_${dateKey(new Date())}.xlsx`); // 调用 下载 文件块
  toast(`已开始下载订单 Excel（共 ${list.length} 笔）`); // 提示用户：已开始下载订单 Excel（共 ${list.le…
} // 结束当前代码块

function triggerImportBase() { // 定义函数 trigger 导入 Base
  const inp = document.getElementById('importBaseFile'); // 定义常量 inp，值为 获取 id 为 importBaseFile 的元素
  if (!inp) return; // 如果 inp 不存在 则执行
  inp.value = ''; // 更新输入框的值
  inp.click(); // 调用 click
} // 结束当前代码块

async function onImportBaseFile(input) { // 定义异步函数 on 导入 Base 文件
  const file = input && input.files && input.files[0]; // 定义常量 文件，值为 input && input.文件 && input.文件…
  if (!file) return; // 如果 文件 不存在 则执行
  try { // 异常保护：尝试执行
    const text = await file.text(); // 定义常量 文本，值为 文本
    const parsed = parseDataFileText(text); // 定义常量 parsed，值为 解析 数据 文件 文本
    const hasBase = parsed && (Array.isArray(parsed.customers) || Array.isArray(parsed.dishes) || Array.isArray(parsed.flavors)); // 定义常量 是否包含 Base，值为 parsed && (Array.是否为Array(par…
    if (!hasBase) { toast('这份文件里没有可识别的顾客 / 菜品 / 口味表'); return; } // 如果 !是否包含Base 轻提示 '这份文件里没有可识别的顾客 / 菜品… 则执行
    const names = []; // 定义常量 names 列表
    if (Array.isArray(parsed.customers)) names.push(`顾客 ${parsed.customers.length} 位`); // 如果 Array.是否为Array parsed.顾客列表 names.… 则执行
    if (Array.isArray(parsed.dishes)) names.push(`菜品 ${parsed.dishes.length} 个`); // 如果 Array.是否为Array parsed.菜品列表 names.… 则执行
    if (Array.isArray(parsed.flavors)) names.push(`口味 ${parsed.flavors.length} 条`); // 如果 Array.是否为Array parsed.口味列表 names.… 则执行
    if (!confirm(`将用这份文件里的「${names.join('、')}」替换当前对应的顾客/菜品/口味资料（现有订单保持不变），是否继续？`)) return; // 如果 !确认 `将用这份文件里的「 names.join '、' 」替换… 则执行
    const secs = []; // 定义常量 secs 列表
    const part = { settings: db.settings || {} }; // 定义常量 part 对象
    if (Array.isArray(parsed.customers)) { part.customers = parsed.customers; secs.push('顾客'); } // 如果 Array.是否为Array parsed.顾客列表 part.顾… 则执行
    if (Array.isArray(parsed.dishes)) { part.dishes = parsed.dishes; secs.push('菜品'); } // 如果 Array.是否为Array parsed.菜品列表 part.菜… 则执行
    if (Array.isArray(parsed.flavors)) { part.flavors = parsed.flavors; secs.push('口味'); } // 如果 Array.是否为Array parsed.口味列表 part.口… 则执行
    Object.defineProperty(part, '_csvSections', { value: secs, enumerable: false }); // 调用 define Property
    applyImportedData(part); // 调用 应用 Imported 数据
    ui.dishAdminCat = ''; // 更新 ui.dish Admin Cat：
    save(); // 保存数据到本地并安排同步
    render(); // 重新渲染当前视图
    toast(`已导入口味/顾客/菜品：${names.join('、')}（订单未动）`); // 调用 轻提示
  } catch (e) { // 捕获异常，避免流程中断
    console.error(e); // 输出调试日志
    toast('导入失败：文件格式不正确'); // 提示用户：导入失败：文件格式不正确
  } // 结束当前代码块
} // 结束当前代码块

async function exportBaseCSV() { // 定义异步函数 导出 Base CSV
  const payload = { customers: db.customers, dishes: db.dishes, flavors: db.flavors, orders: db.orders, settings: db.settings || {} }; // 定义常量 数据载荷 对象
  const blob = new Blob([dataToCSV(payload, { settings: false, customers: true, dishes: true, flavors: true, orders: false })], { type: 'text/csv;charset=utf-8' }); // 定义常量 文件块，值为 新建 文件块([数据ToCSV(数据载荷, { 设置: f…
  downloadBlob(blob, `Amazing!-口味顾客菜品_${dateKey(new Date())}.csv`); // 调用 下载 文件块
  toast('已开始下载口味 / 顾客 / 菜品 CSV'); // 提示用户：已开始下载口味 / 顾客 / 菜品 CSV
} // 结束当前代码块

function settleDataToCSV(range) { // 定义函数 结算 数据 To CSV
  const { cards, totals } = settleData(range); // 解构取出 cards, totals
  const lines = []; // 定义常量 lines 列表
  lines.push('#结算汇总'); // 向数组追加元素
  lines.push(csvRow(['开始日期', '结束日期', '顾客', '已收笔数', '应收合计', '实收合计', '小费', '少收折扣', '待收笔数', '待收金额'])); // 向数组追加元素
  cards.forEach((c) => { // 遍历数组逐项处理
    if (!c.count && !c.pending.length) return; // 如果 c.count 不存在，且 c.pending 为空 则执行
    lines.push(csvRow([range.start, range.end, c.name, c.count, c.due, c.received, c.tip, c.disc, c.pending.length, c.pendingTotal])); // 向数组追加元素
  }); // 结束回调或链式调用
  const pendCount = cards.reduce((a, c) => a + c.pending.length, 0); // 定义常量 pend 统计（箭头函数）
  const pendSum = r2(cards.reduce((a, c) => a + c.pendingTotal, 0)); // 定义常量 pend Sum（箭头函数）
  lines.push(csvRow([range.start, range.end, '合计', totals.count, totals.due, totals.received, totals.tip, totals.disc, pendCount, pendSum])); // 向数组追加元素
  lines.push(''); // 向数组追加元素
  lines.push('#结算明细'); // 向数组追加元素
  lines.push(csvRow(['顾客', '订单号', '状态', '配送时间', '下单时间', '收款时间', '菜品及口味明细', '应收', '实收'])); // 向数组追加元素
  const startK = range.start, endK = range.end; // 定义常量 开始 K，值为 区间.开始, endK = 区间.end
  const list = db.orders.filter((o) => { // 定义常量 列表（箭头函数）
    const k = o.status === 'paid' && o.paidAt ? dateKey(new Date(o.paidAt)) : (o.createdAt ? dateKey(new Date(o.createdAt)) : ''); // 定义常量 k，值为 o.状态 === '已收款' && o.已收款At ? 日…
    return k && inRange(k, range); // 返回 k && in区间(k, 区间)
  }).sort((a, b) => String(a.customerName).localeCompare(String(b.customerName), 'zh') || new Date(a.createdAt) - new Date(b.createdAt)); // 对数组排序
  list.forEach((o) => { // 遍历数组逐项处理
    const itemsTxt = (o.items || []).map((it) => `${it.name}${it.remark ? '（' + it.remark + '）' : ''}×${it.qty}`).join('；'); // 定义常量 菜品条目 Txt（箭头函数）
    lines.push(csvRow([o.customerName || '', o.orderNo || '', o.status === 'paid' ? '已收款' : '待收款', o.deliverAt || '', bjISOfy(o.createdAt || ''), bjISOfy(o.paidAt || ''), itemsTxt, o.total, o.received === null || o.received === undefined ? '' : o.received])); // 向数组追加元素
  }); // 结束回调或链式调用
  return csvWrapSections(lines); // 返回 CSV Wrap Sections
} // 结束当前代码块

async function exportSettleCSV() { // 定义异步函数 导出 结算 CSV
  const range = currentRange(); // 定义常量 区间，值为 当前 区间
  const blob = new Blob([settleDataToCSV(range)], { type: 'text/csv;charset=utf-8' }); // 定义常量 文件块，值为 新建 文件块([结算数据ToCSV(区间)], { typ…
  downloadBlob(blob, `Amazing!-结算_${range.start}_${range.end}.csv`); // 调用 下载 文件块
  toast('已开始下载结算 CSV'); // 提示用户：已开始下载结算 CSV
} // 结束当前代码块

