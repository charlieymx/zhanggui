/* 离线版打包与 ZIP 生成 */
const OFF_OPEN_TAG = '<' + 'script>', OFF_CLOSE_TAG = '<' + '/script>'; // 定义常量 OFF 打开 标签，值为 '<' + '脚本>', OFF关闭标签 = '<' + …
window.__offlineLibsCache = window.__offlineLibsCache || {}; // 更新 window. offline Libs 缓存：window.offlineLibs缓存 || {}
let offlinePackBusy = false; // 定义变量 offline Pack Busy，值为 false
async function getCleanHtmlSourceForOffline() { // 定义异步函数 获取 Clean HTML Source For Offline
  if (location.protocol.indexOf('http') === 0) { // 如果 location.protocol.indexOf 'http' … 则执行
    try { // 异常保护：尝试执行
      const res = await fetch(location.origin + location.pathname + location.search, { cache: 'no-store' }); // 定义常量 res，值为 请求
      if (res.ok) { // 如果 res.ok 存在 则执行
        const t = await res.text(); // 定义常量 t，值为 文本
        if (t && t.indexOf('<html') >= 0 && t.indexOf('__PRISTINE_HTML__') >= 0) return t; // 如果 t 存在，且 t 包含 <html，且 t 包含 __PRISTINE_HTML__ 则执行
      } // 结束当前代码块
    } catch (e) {} // 捕获异常，避免流程中断
  } // 结束当前代码块
  if (window.__PRISTINE_HTML__) return window.__PRISTINE_HTML__; // 如果 window. PRISTINE HTML 存在 则执行
  const c = document.documentElement.cloneNode(true); // 定义常量 c，值为 clone Node
  const a = c.querySelector('#app'); if (a) a.innerHTML = ''; // 定义常量 a，值为 query Selector
  const m = c.querySelector('#modalRoot'); if (m) m.innerHTML = ''; // 定义常量 m，值为 query Selector
  return '<!DOCTYPE html>\n' + c.outerHTML; // 返回 '<!DOCTYPE HTML>\n' + c.outer…
} // 结束当前代码块
/* ---------- 极简 ZIP 打包（store / deflate-raw，无第三方库） ---------- */
let _crcTable = null; // 定义变量 crc Table，值为 null
function crc32Bytes(u8) { // 定义函数 crc32 Bytes
  if (!_crcTable) { // 如果 crc Table 不存在 则执行
    _crcTable = new Uint32Array(256); // 更新 crc Table：新建 Uint32Array(256)
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); _crcTable[n] = c >>> 0; } // 遍历 let n = 0; n < 256; n++) { let c …
  } // 结束当前代码块
  let c = 0xFFFFFFFF; // 定义变量 c，值为 数值 0xFFFFFFFF
  for (let i = 0; i < u8.length; i++) c = _crcTable[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); // 遍历 let i = 0; i < u8.length; i++) c …
  return (c ^ 0xFFFFFFFF) >>> 0; // 返回 (c ^ 0xFFFFFFFF) >>> 0
} // 结束当前代码块
async function deflateRawBytes(u8) { // 定义异步函数 deflate Raw Bytes
  if (typeof CompressionStream === 'undefined') return null; // 如果 Compression Stream 是 undefined 类型 则执行
  try { // 异常保护：尝试执行
    const stream = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw')); // 定义常量 stream，值为 新建 文件块([u8]).stream().pipeThr…
    return new Uint8Array(await new Response(stream).arrayBuffer()); // 返回 新建 Uint8Array(await 新建 Respon…
  } catch (e) { return null; } // 捕获异常，避免流程中断
} // 结束当前代码块
async function buildZipBlob(files) { // 定义异步函数 构建 ZIP 文件块
  const enc = new TextEncoder(); // 定义常量 enc，值为 新建 文本Encoder()
  const parts = [], central = []; // 定义常量 parts 列表
  let offset = 0, cdSize = 0; // 定义变量 offset，值为 数值 0, cdSize = 0
  const d = bjParts(new Date()); // 定义常量 d，值为 bj Parts
  const dosTime = ((d.hh << 11) | (d.mi << 5) | (d.ss >> 1)) & 0xffff; // 定义常量 dos 时间，值为 ((d.hh << 11) | (d.mi << 5) |…
  const dosDate = (((d.y - 1980) << 9) | (d.mo << 5) | d.d) & 0xffff; // 定义常量 dos 日期，值为 (((d.y - 1980) << 9) | (d.mo …
  for (const f of files) { // 遍历 const f of 文件
    const nameBytes = enc.encode(f.name); // 定义常量 名称 Bytes，值为 encode
    const raw = (f.data instanceof Uint8Array) ? f.data : enc.encode(String(f.data)); // 定义常量 raw，值为 (f.数据 instanceof Uint8Array) …
    const crc = crc32Bytes(raw); // 定义常量 crc，值为 crc32 Bytes
    let comp = await deflateRawBytes(raw); // 定义变量 comp，值为 deflate Raw Bytes
    let method = 8; // 定义变量 method，值为 数值 8
    if (!comp || comp.length >= raw.length) { comp = raw; method = 0; } // 如果 comp 不存在，或 comp.length 不小于 raw.length 则执行
    const lh = new Uint8Array(30 + nameBytes.length); // 定义常量 lh，值为 新建 Uint8Array(30 + 名称Bytes.le…
    const lv = new DataView(lh.buffer); // 定义常量 lv，值为 新建 数据视图(lh.buffer)
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); // 调用 设置 Uint32
    lv.setUint16(8, method, true); lv.setUint16(10, dosTime, true); lv.setUint16(12, dosDate, true); // 调用 设置 Uint16
    lv.setUint32(14, crc, true); lv.setUint32(18, comp.length, true); lv.setUint32(22, raw.length, true); // 调用 设置 Uint32
    lv.setUint16(26, nameBytes.length, true); lv.setUint16(28, 0, true); // 调用 设置 Uint16
    lh.set(nameBytes, 30); // 调用 设置
    parts.push(lh, comp); // 向数组追加元素
    const ch = new Uint8Array(46 + nameBytes.length); // 定义常量 ch，值为 新建 Uint8Array(46 + 名称Bytes.le…
    const cv = new DataView(ch.buffer); // 定义常量 cv，值为 新建 数据视图(ch.buffer)
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); // 调用 设置 Uint32
    cv.setUint16(10, method, true); cv.setUint16(12, dosTime, true); cv.setUint16(14, dosDate, true); // 调用 设置 Uint16
    cv.setUint32(16, crc, true); cv.setUint32(20, comp.length, true); cv.setUint32(24, raw.length, true); // 调用 设置 Uint32
    cv.setUint16(28, nameBytes.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true); // 调用 设置 Uint16
    cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); // 调用 设置 Uint16
    cv.setUint32(42, offset, true); // 调用 设置 Uint32
    ch.set(nameBytes, 46); // 调用 设置
    central.push(ch); // 向数组追加元素
    offset += lh.length + comp.length; // 更新 offset：lh.length + comp.length
    cdSize += ch.length; // 更新 cd 尺寸：ch.length
  } // 结束当前代码块
  const end = new Uint8Array(22); // 定义常量 end，值为 新建 Uint8Array(22)
  const ev = new DataView(end.buffer); // 定义常量 ev，值为 新建 数据视图(end.buffer)
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); // 调用 设置 Uint32
  ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true); // 调用 设置 Uint32
  return new Blob(parts.concat(central, [end]), { type: 'application/zip' }); // 返回 新建 文件块(parts.concat(central, …
} // 结束当前代码块

async function buildOfflineHtmlSource() { // 定义异步函数 构建 Offline HTML Source
  let html = await getCleanHtmlSourceForOffline(); // 定义变量 HTML，值为 获取 Clean HTML Source For Offline
  const parsedDoc = new DOMParser().parseFromString(html, 'text/html'); // 定义常量 parsed 文档，值为 新建 DOMParser().解析FromString(H…
  const isLocalPath = (u) => u && !/^(https?:)?\/\//i.test(u); // 定义常量 是否为 Local Path（箭头函数）
  /* 本地样式表内联进 <style>，保证离线版 ZIP 里每个 html 都自包含 */
  const cssPairs = Array.from(parsedDoc.querySelectorAll('link[rel="stylesheet"][href]')).map(function (el) { return [el.outerHTML, el.getAttribute('href')]; }).filter((p) => isLocalPath(p[1])); // 定义常量 css Pairs（箭头函数）
  for (const pair of cssPairs) { // 遍历 const pair of cssPairs
    const fullTag = pair[0], u = pair[1]; // 定义常量 full 标签，值为 pair[0], u = pair[1]
    if (!window.__offlineLibsCache[u]) { // 如果 !window.offlineLibs缓存[u] 则执行
      try { // 异常保护：尝试执行
        const r = await fetch(u); // 定义常量 r，值为 请求
        if (r.ok) window.__offlineLibsCache[u] = await r.text(); // 如果 r.ok window.offlineLibs缓存[u] = aw… 则执行
      } catch (e) {} // 捕获异常，避免流程中断
    } // 结束当前代码块
    const code = window.__offlineLibsCache[u]; // 定义常量 code，值为 window.offlineLibs缓存[u]
    if (!code) throw new Error('无法读取本地样式 ' + u + '，请通过本地 HTTP 服务打开页面后再打包离线版'); // 如果 !code throw 新建 Error '无法读取本地样式 ' … 则执行
    html = html.split(fullTag).join('<style>' + String.fromCharCode(10) + code + String.fromCharCode(10) + '</style>'); // 更新 HTML：split
  } // 结束当前代码块
  const tagPairs = Array.from(parsedDoc.querySelectorAll('script[src]')).map(function (el) { return [el.outerHTML, el.getAttribute('src')]; }); // 定义常量 标签 Pairs，值为 from
  const missingLocal = []; // 定义常量 missing Local 列表
  for (const pair of tagPairs) { // 遍历 const pair of 标签Pairs
    const fullTag = pair[0], u = pair[1]; // 定义常量 full 标签，值为 pair[0], u = pair[1]
    if (!u) continue; // 如果 u 不存在 则执行
    if (!window.__offlineLibsCache[u]) { // 如果 !window.offlineLibs缓存[u] 则执行
      const abs = u.indexOf('//') === 0 ? (location.protocol + u) : u; // 定义常量 abs，值为 index Of
      try { // 异常保护：尝试执行
        const r = await fetch(abs); // 定义常量 r，值为 请求
        if (r.ok) window.__offlineLibsCache[u] = await r.text(); // 如果 r.ok window.offlineLibs缓存[u] = aw… 则执行
      } catch (e) {} // 捕获异常，避免流程中断
    } // 结束当前代码块
    const code = window.__offlineLibsCache[u]; // 定义常量 code，值为 window.offlineLibs缓存[u]
    if (code) { // 如果 code 存在 则执行
      const safeCode = code.split(OFF_CLOSE_TAG).join('<' + String.fromCharCode(92) + '/script>').split(OFF_CLOSE_TAG.toUpperCase()).join('<' + String.fromCharCode(92) + '/script>'); // 定义常量 safe Code，值为 split
      const wrapped = OFF_OPEN_TAG + String.fromCharCode(10) + safeCode + String.fromCharCode(10) + OFF_CLOSE_TAG; // 定义常量 wrapped，值为 OFF打开标签 + String.fromCharCode…
      html = html.split(fullTag).join(wrapped); // 更新 HTML：split
    } else if (isLocalPath(u)) { // 否则当 是否为LocalPath u 时执行
      missingLocal.push(u); // 向数组追加元素
    } // 结束当前代码块
  } // 结束当前代码块
  if (missingLocal.length) throw new Error('无法读取本地模块 ' + missingLocal.join('、') + '，请通过本地 HTTP 服务打开页面后再打包离线版'); // 如果 missingLocal.length throw 新建 Erro… 则执行
  const seedPayload = JSON.stringify(JSON.stringify(db)).replace(/</g, '\\u003c'); // 定义常量 seed 数据载荷，值为 转成 JSON 字符串
  const cfgPayload = JSON.stringify(JSON.stringify({ url: CLOUD_QUICK.url, key: CLOUD_QUICK.key })).replace(/</g, '\\u003c');
  const metaPayload = JSON.stringify(JSON.stringify(Object.assign({}, cloudMeta, { localUpdatedAt: cloudMeta.localUpdatedAt || Date.now() }))).replace(/</g, '\\u003c'); // 定义常量 元信息 数据载荷，值为 转成 JSON 字符串
  const lsSet = function (k, v) { return 'try{if(!localStorage.getItem(' + JSON.stringify(k) + ')){localStorage.setItem(' + JSON.stringify(k) + ',' + v + ');}}catch(e){}'; }; // 定义常量 ls 设置（函数表达式）
  const seedTag = OFF_OPEN_TAG + lsSet(STORE_KEY, seedPayload) + lsSet(CLOUD_LS_KEY, cfgPayload) + lsSet(CLOUD_META_KEY, metaPayload) + OFF_CLOSE_TAG; // 定义常量 seed 标签，值为 OFF打开标签 + ls设置(STORE键, seed数据…
  const mainScriptMark = OFF_OPEN_TAG + String.fromCharCode(10) + 'window.__PRISTINE_HTML__ ='; // 定义常量 main 脚本 Mark，值为 OFF打开标签 + String.fromCharCode…
  if (html.indexOf(mainScriptMark) >= 0) html = html.replace(mainScriptMark, seedTag + String.fromCharCode(10) + mainScriptMark); // 如果 HTML.indexOf main脚本Mark >= 0 HTML… 则执行
  return html; // 返回 HTML
} // 结束当前代码块
function offlineModuleHtml(baseHtml, view) { // 定义函数 offline 模块 HTML
  const startTag = OFF_OPEN_TAG + 'window.__OFFLINE_START_VIEW__=' + JSON.stringify(view) + ';' + OFF_CLOSE_TAG; // 定义常量 开始 标签，值为 OFF打开标签 + 'window.OFFLINE开始视图…
  const mark = OFF_OPEN_TAG + String.fromCharCode(10) + 'window.__PRISTINE_HTML__ ='; // 定义常量 mark，值为 OFF打开标签 + String.fromCharCode…
  if (baseHtml.indexOf(mark) >= 0) return baseHtml.replace(mark, startTag + String.fromCharCode(10) + mark); // 如果 baseHTML.indexOf mark >= 0 return… 则执行
  return baseHtml.replace(/<body[^>]*>/i, (m) => m + startTag); // 返回 replace
} // 结束当前代码块
const OFFLINE_MODULES = [ // 定义常量 OFFLINE MODULES 列表
  ['order', '点单'], ['orders', '订单'], ['settle', '结算'], ['expense', '支出'], // 处理 ['订单', '点单'], ['订单列表', '订单'], […
  ['dishes', '菜品'], ['customers', '顾客'], ['remarks', '口味'], ['settings', '设置'], ['export', '导出'] // 处理 ['菜品列表', '菜品'], ['顾客列表', '顾客'],…
]; // 处理 ];
function downloadOfflineHTML() { // 定义函数 下载 Offline HTML
  if (offlinePackBusy) return; // 如果 offline Pack Busy 存在 则执行
  offlinePackBusy = true; // 更新 offline Pack Busy：true
  toast('正在打包离线版（全模块 ZIP）…'); // 提示用户：正在打包离线版（全模块 ZIP）…
  (async () => { // 处理 (async () => {
    try { // 异常保护：尝试执行
      const baseHtml = await buildOfflineHtmlSource(); // 定义常量 base HTML，值为 构建 Offline HTML Source
      const files = []; // 定义常量 文件 列表
      files.push({ name: 'index.html', data: offlineModuleHtml(baseHtml, 'order') }); // 向数组追加元素
      files.push({ name: '使用说明.txt', data: // 向数组追加元素
        `${appName()} 点单账本 离线版（全模块）\n` + // 处理 应用名称 + 离线版说明头部
        '================================\n' + // 处理 '==============================…
        '1. 解压整个压缩包后，双击 index.html 即可离线使用（点单）。\n' + // 处理 '1. 解压整个压缩包后，双击 index.HTML 即可离线…
        '2. 每个模块也单独放了一份文件，直接打开就是对应模块：\n' + // 处理 '2. 每个模块也单独放了一份文件，直接打开就是对应模块：\n…
        OFFLINE_MODULES.map((m, i) => `   ${String(i + 1).padStart(2, '0')}-${m[1]}.html  → ${m[1]}`).join('\n') + '\n' + // 逐项转换生成新数组
        '3. 页面顶部导航栏可以随时切换模块（点单 / 订单 / 结算 / 导出 / 设置（支出、菜品、顾客、口味在设置里））。\n' + // 处理 '3. 页面顶部导航栏可以随时切换模块（点单 / 订单 / 结…
        '4. 数据自动保存在本机浏览器（localStorage）；联网时会用内置云同步配置自动和云端同步。\n' + // 处理 '4. 数据自动保存在本机浏览器（localStorage）；…
        '5. 数据备份.json 是打包时的账本快照，可用于导入或留档。\n' }); // 处理 '5. 数据备份.json 是打包时的账本快照，可用于导入或留…
      files.push({ name: '数据备份.json', data: JSON.stringify(exportPayload(), null, 2) }); // 序列化为 JSON 字符串
      OFFLINE_MODULES.forEach((m, i) => { // 遍历数组逐项处理
        files.push({ name: String(i + 1).padStart(2, '0') + '-' + m[1] + '.html', data: offlineModuleHtml(baseHtml, m[0]) }); // 向数组追加元素
      }); // 结束回调或链式调用
      const zipBlob = await buildZipBlob(files); // 定义常量 ZIP 文件块，值为 构建 ZIP 文件块
      const np = bjParts(new Date()); // 定义常量 np，值为 bj Parts
      const nm = `${np.y}-${pad(np.mo)}-${pad(np.d)}_${pad(np.hh)}-${pad(np.mi)}-${pad(np.ss)}_离线版全模块_${appName()}.zip`; // 导出文件名带上当前应用名称
      downloadBlob(zipBlob, nm); // 调用 下载 文件块
      toast('离线版 ZIP 已下载（含 ' + files.length + ' 个文件）'); // 提示用户：离线版 ZIP 已下载（含
    } catch (e) { // 捕获异常，避免流程中断
      console.error(e); // 输出调试日志
      toast('离线版打包失败：' + (e && e.message ? e.message : e)); // 提示用户：离线版打包失败：
    } finally { // 处理 } finally {
      offlinePackBusy = false; // 更新 offline Pack Busy：false
    } // 结束当前代码块
  })(); // 处理 })();
} // 结束当前代码块
