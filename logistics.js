// ==================== ฝ่ายขนส่งและคลัง (LOG) — สต๊อกการ์ด FM-WH-01-01 (ผู้ใช้ขอ 1/12/69) ====================
// หน้าเว็บของโมดูล "logistics" — index.html เรียก LOGM.menus() / LOGM.render(page) · API ใน Log.gs (repo apps-script/departments)
// - ข้อมูลตั้งต้นมาจากไฟล์ Excel ของคลัง 4 ไฟล์ (1 ไฟล์ = 1 หมวด, 1 ชีต = 1 รายการ) → หน้า "นำเข้าไฟล์ Excel"
// - เก็บค่าช่อง A–H ของทุกแถวตามไฟล์ (รวมสูตร =D8-C9 / =B8 / =A8) + แถวที่ → ดาวน์โหลด Excel กลับออกไปได้ตัวอักษร / ช่องเหมือนเดิม
// - ดาวน์โหลด Excel (ExcelJS) และ PDF (A4 แนวตั้ง) ตามแบบฟอร์ม พร้อมข้อความ "FM-WH-01-01 Rev.00 วันที่ประกาศใช้ : 01/10/2024" ทุกหน้า
(function () {
  var H = window.LOGM = { data: null, loading: null, q: {} };
  Object.assign(ICONS, {
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    card: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v16"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/><path d="M4 21h16"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    truck: '<path d="M2 6h11v10H2z"/><path d="M13 9h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>'
  });
  // เมนูแบบเดียวกับฝ่ายอื่น (ผู้ใช้ขอ 1/12/69): Dashboard · แถบ "สต๊อกการ์ด" แบ่งกลุ่มสี 1 กลุ่ม = Package 1 แบบ · แถบ "รายงาน & ตั้งค่า"
  var MENUS = [
    // แยก 2 ส่วนใหญ่ (ผู้ใช้ขอ 2/12/69): 🏬 คลัง = สต๊อกการ์ดทั้งหมด · 🚚 ขนส่ง = รอข้อมูลจากฝ่ายขนส่ง
    { id: 'lg_dash', label: 'Dashboard คลังวัสดุ', ic: 'chart' },
    { section: '🏬 คลัง (สต๊อกการ์ด)', tone: 'main' },
    { id: 'lg_card' },   // แทนที่ด้วยกลุ่มจริงใน H.menus() (สต๊อกการ์ด + นำเข้าไฟล์ ต่อกลุ่ม)
    { group: '📋 รายงานคลัง', color: '#475569' },
    { id: 'lg_low', label: 'รายงานต่ำกว่าขั้นต่ำ', ic: 'warn' },
    { id: 'lg_dl', label: 'ดาวน์โหลดสต๊อกการ์ด Excel / PDF', ic: 'download' },
    { id: 'lg_min', label: 'ตั้งยอดขั้นต่ำ (Minimum)', ic: 'gauge' },
    { section: '🚚 ขนส่ง', tone: 'ship' },
    { id: 'lg_tr', label: 'งานขนส่ง (รอข้อมูล)', ic: 'truck' },
    { section: 'ตั้งค่า', tone: 'sys' },
    { id: 'lg_set', label: 'ตั้งค่า (กลุ่ม / หมวด / แบบฟอร์ม / รายชื่อ)', ic: 'gear' },
    { id: 'lg_log', label: 'ประวัติการแก้ไข', ic: 'clock' }
  ];
  var GCOL = ['#2563EB', '#7C3AED', '#16A34A', '#EA580C', '#DC2626', '#0891B2'];
  var XJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
  var H2C_URL = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
  var PDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  var COLW = [12.43, 9.14, 9.14, 12.43, 12.43, 11.29, 11.29, 18.29];   // ความกว้างคอลัมน์ A–H ของไฟล์เดิม
  var ROWS_PER_PAGE = 30;   // แถวข้อมูลต่อ 1 หน้า A4 (หัวฟอร์มแถว 1–7 พิมพ์ซ้ำทุกหน้า)
  var IN_FILL = 'FFC000', HEAD_FILL = 'FFD966', BAL_FILL = 'FFE699';
  // สีธีม Office (สีพื้นที่ใช้ธีมในไฟล์) — ลำดับเดียวกับ theme1.xml ของไฟล์
  var THEME = ['FFFFFF', '000000', 'E7E6E6', '44546A', '4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47'];

  // ---------- ตัวช่วย ----------
  function pad(n) { return ('0' + n).slice(-2); }
  function dd(iso) { return iso ? (window.thDay ? window.thDay(iso) : esc(iso)) : '-'; }
  function on(sel, ev, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), function (el) { el.addEventListener(ev, function (e) { fn(el, e); }); }); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\s.\-_()]/g, '').replace(/[ัิ-ฺ็-๎]/g, ''); }
  function list(s) { return String(s || '').split(/[,\n]/).map(function (x) { return x.trim(); }).filter(String); }
  function nf(n) { return typeof n === 'number' ? n.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : esc(n == null ? '' : n); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function loadJs(url, ok) { if (ok()) return Promise.resolve(); return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = url; s.onload = res; s.onerror = function () { rej(new Error('โหลดตัวสร้างไฟล์ไม่ได้ — ตรวจอินเทอร์เน็ตแล้วลองใหม่')); }; document.head.appendChild(s); }); }
  function catName(id) { var c = (H.data.cats || []).filter(function (x) { return x.id === id; })[0]; return c ? c.name : 'ไม่ระบุหมวด'; }
  // วัน/เดือน/ปี ในการ์ด (02.02.26 = ค.ศ. 2026) ↔ yyyy-mm-dd
  function isoOf(a) {
    var m = /^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})$/.exec(String(a == null ? '' : a).trim());
    if (!m) return '';
    var d = +m[1], mo = +m[2], y = +m[3];
    if (y < 100) y = y >= 50 ? 2500 + y - 543 : 2000 + y;   // 2 หลัก: 26 = ค.ศ. 2026 · บางแถวพิมพ์ปี พ.ศ. เช่น 69 = 2569 = 2026
    if (y > 2400) y -= 543;
    if (!d || !mo || mo > 12 || d > 31) return '';
    return y + '-' + pad(mo) + '-' + pad(d);
  }
  function cardDate(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0].slice(2) : ''; }
  function remember(k, v) { try { localStorage.setItem('lg_' + k, v); } catch (e) {} }
  function recall(k) { try { return localStorage.getItem('lg_' + k) || ''; } catch (e) { return ''; } }

  // ---------- คำนวณสูตรช่องแบบ Excel (+ - * / วงเล็บ และอ้างช่อง A–H ของการ์ดเดียวกัน) — ตรงกับ logEval_ ใน Log.gs ----------
  function evalCard(rows) {
    var byRow = {}, memo = {}, busy = {};
    rows.forEach(function (m) { byRow[m.row] = m; });
    function num(v) { if (typeof v === 'number') return v; var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; }
    function cell(col, r) {
      var key = col + r;
      if (memo.hasOwnProperty(key)) return memo[key];
      var m = byRow[r], raw = m ? m[col.toLowerCase()] : '', v = raw;
      if (typeof raw === 'string' && raw.charAt(0) === '=') {
        if (busy[key]) return 0;
        busy[key] = 1;
        try { v = calc(raw.slice(1)); } catch (e) { v = '#ERR'; }
        busy[key] = 0;
      }
      memo[key] = v;
      return v;
    }
    function calc(src) {
      var s = src.replace(/\s+/g, ''), i = 0;
      var single = /^([A-H])(\d+)$/i.exec(s);
      if (single) return cell(single[1].toUpperCase(), +single[2]);
      function expr() { var v = term(); while (s[i] === '+' || s[i] === '-') { var op = s[i++], t = term(); v = op === '+' ? v + t : v - t; } return v; }
      function term() { var v = fac(); while (s[i] === '*' || s[i] === '/') { var op = s[i++], f = fac(); v = op === '*' ? v * f : (f ? v / f : 0); } return v; }
      function fac() {
        if (s[i] === '-') { i++; return -fac(); }
        if (s[i] === '+') { i++; return fac(); }
        if (s[i] === '(') { i++; var v = expr(); if (s[i] === ')') i++; return v; }
        var m = /^([A-H])(\d+)/i.exec(s.slice(i));
        if (m) { i += m[0].length; return num(cell(m[1].toUpperCase(), +m[2])); }
        m = /^\d+(\.\d+)?/.exec(s.slice(i));
        if (m) { i += m[0].length; return Number(m[0]); }
        throw new Error('bad');
      }
      return Math.round(expr() * 1e6) / 1e6;
    }
    var out = {};
    rows.forEach(function (m) { out[m.row] = { d: cell('D', m.row), e: cell('E', m.row) }; });
    return out;
  }
  // แถวของการ์ด (เรียงตามแถว) + ค่าที่คำนวณแล้ว
  function cardRows(itemId) {
    // สำเนา (ไม่แก้ข้อมูลที่โหลดมา — ตัวรีเฟรชอัตโนมัติเทียบข้อมูลทั้งก้อน)
    var rows = (H.data.moves || []).filter(function (m) { return m.itemId === itemId; }).map(function (m) { return Object.assign({}, m); }).sort(function (a, b) { return a.row - b.row; });
    var ev = evalCard(rows);
    rows.forEach(function (m) { m._d = ev[m.row].d; m._e = ev[m.row].e; });
    return rows;
  }
  function hasVal(m) { return ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].some(function (k) { return m[k] !== '' && m[k] != null; }); }
  function lastBal(rows) { var b = null; rows.forEach(function (m) { if (m.d !== '' && m.d != null && isNum(m._d)) b = m._d; }); return b; }
  function kindOf(m) {
    if (m.bRed || m.b === 'Stockล่าสุด') return 'count';
    if (isNum(m.b) && m.b !== 0 && !(isNum(m.c) && m.c)) return typeof m.d === 'string' && m.d.toUpperCase() === '=B' + m.row ? 'reset' : 'in';
    if (isNum(m.c) && m.c && !(isNum(m.b) && m.b)) return 'out';
    return 'raw';
  }
  function itemById(id) { return (H.data.items || []).filter(function (x) { return x.id === id; })[0]; }
  // สถานะเติมสต๊อก (ผู้ใช้ขอ 1/12/69): zero = หมด / ติดลบ · low = ต่ำกว่าขั้นต่ำ (คงเหลือ ≤ ยอดขั้นต่ำ) · '' = ปกติ
  function hasMin(it) { return it.minStock !== '' && it.minStock != null && isNum(+it.minStock); }
  function lowKind(it) { return !isNum(it.bal) ? '' : it.bal <= 0 ? 'zero' : hasMin(it) && it.bal <= it.minStock ? 'low' : ''; }
  function low(it) { return !!lowKind(it); }
  function shortOf(it) { return hasMin(it) && isNum(it.bal) ? Math.max(0, it.minStock - it.bal) : null; }
  function lowBanner(items, ck) {
    var z = items.filter(function (it) { return lowKind(it) === 'zero'; }).length, l = items.filter(function (it) { return lowKind(it) === 'low'; }).length;
    if (!z && !l) return '';
    var t = '<span class="lgbi">' + icon('warn', 20) + '</span><span><b>ต้องเติมสต๊อก ' + (z + l) + ' รายการ</b><small>' + [z ? '⛔ หมด / ติดลบ ' + z : '', l ? '⚠ ต่ำกว่าขั้นต่ำ ' + l : ''].filter(String).join(' · ') + '</small></span>';
    return ck ? '<button type="button" class="lgban" data-lglow="1">' + t + '<em>ดูรายงาน ›</em></button>' : '<div class="lgban">' + t + '</div>';
  }
  function bindBanner(root) { on('[data-lglow]', 'click', function () { H.q.lf = 'need'; go('lg_low'); }, root); }
  function sortItems(a) { return a.slice().sort(function (x, y) { return (x.cat > y.cat ? 1 : x.cat < y.cat ? -1 : 0) || (x.sort || 0) - (y.sort || 0) || String(x.name).localeCompare(String(y.name), 'th'); }); }
  function namesOf(col, extra) {
    var c = {};
    (H.data.moves || []).forEach(function (m) { var v = String(m[col] || '').trim(); if (v && v.length < 40) c[v] = (c[v] || 0) + 1; });
    var out = list(extra);
    // ชื่อที่ใช้บ่อย (≥ 2 ครั้ง, ยาวกว่า 1 ตัวอักษร — ตัดชื่อพิมพ์ผิด / ตัวอย่าง "ก" ออก) · ชื่ออื่นพิมพ์เองได้
    Object.keys(c).filter(function (n) { return c[n] >= 2 && n.length > 1; }).sort(function (a, b) { return c[b] - c[a]; }).forEach(function (n) { if (out.indexOf(n) < 0) out.push(n); });
    return out.slice(0, 10);
  }
  function reload(msg) { H.data = null; return H.load().then(function () { renderNav(); if (msg) toast(msg); H.render(state.page); }); }
  function applyItem(r) {
    // คำตอบจาก logSaveMove / logDeleteMove = รายการ + แถวทั้งการ์ดล่าสุด → อัปเดตข้อมูลในหน้าโดยไม่โหลดทั้งหมด
    var d = H.data, i = d.items.map(function (x) { return x.id; }).indexOf(r.item.id);
    if (i >= 0) d.items[i] = r.item; else d.items.push(r.item);
    d.moves = d.moves.filter(function (m) { return m.itemId !== r.item.id; }).concat(r.moves || []);
  }

  // ---------- โหลด ----------
  H.load = function () {
    if (H.loading) return H.loading;
    H.loading = call('logLoad', state.token).then(function (d) { H.data = d; H.loading = null; return d; }, function (e) { H.loading = null; throw e; });
    return H.loading;
  };
  H.reset = function () { H.data = null; H.q = {}; };
  // กลุ่มของหมวด (ผู้ใช้ขอ 1/12/69: 4 หมวดนี้ = "Package ภายในประเทศ") — 1 กลุ่ม = 1 เมนู (lg_card, lg_card_1, …)
  var GRP0 = 'Package ภายในประเทศ';
  // กลุ่ม = รายการในตั้งค่า (settings.groups, กลุ่มที่ยังไม่มีหมวดก็แสดง เช่น Package ต่างประเทศ) + กลุ่มที่หมวดใช้อยู่
  function setGroups(st) { var a; try { a = JSON.parse((st || {}).groups || '[]'); } catch (e) { a = []; } return Array.isArray(a) ? a : []; }
  function groupsOf(cats, st) { var out = []; setGroups(st).concat((cats || []).map(function (c) { return c.group || GRP0; })).forEach(function (g) { g = String(g || '').trim(); if (g && out.indexOf(g) < 0) out.push(g); }); return out.length ? out : [GRP0]; }
  function groups(cats) { return groupsOf(cats, H.data && H.data.settings); }
  function grpPage(i) { return i ? 'lg_card_' + i : 'lg_card'; }
  function impPage(i) { return i ? 'lg_imp_' + i : 'lg_imp'; }
  function grpOfPage(page) { var m = /^lg_card(?:_(\d+))?$/.exec(page || ''); return m ? +(m[1] || 0) : -1; }
  function impOfPage(page) { var m = /^lg_imp(?:_(\d+))?$/.exec(page || ''); return m ? +(m[1] || 0) : -1; }
  function catsOfGroup(gi) { var g = groups(H.data.cats)[gi]; return (H.data.cats || []).filter(function (c) { return (c.group || GRP0) === g; }); }
  H.menus = function () {
    var out = [];
    MENUS.forEach(function (m) {
      if (m.id === 'lg_low') { var nl = H.data ? H.data.items.filter(low).length : 0; out.push(Object.assign({}, m, { label: m.label + (nl ? ' 🔴 ' + nl : '') })); return; }
      if (m.id !== 'lg_card') { out.push(m); return; }
      (H.data ? groups(H.data.cats) : [GRP0, 'Package ต่างประเทศ']).forEach(function (g, i) {
        var ids = H.data ? catsOfGroup(i).map(function (c) { return c.id; }) : [];
        var its = H.data ? H.data.items.filter(function (it) { return ids.indexOf(it.cat) >= 0; }) : [];
        var n = its.filter(low).length;
        out.push({ group: '📦 ' + g, color: GCOL[i % GCOL.length] });
        out.push({ id: grpPage(i), label: 'สต๊อกการ์ด' + (H.data ? ' (' + its.length + ')' : '') + (n ? ' ⚠ ' + n : ''), ic: 'card' });
        out.push({ id: impPage(i), label: 'นำเข้าไฟล์ Excel สต๊อกการ์ด', ic: 'upload' });
      });
    });
    return out;
  };
  H.render = function (page) {
    if (!H.data) {
      $('main').innerHTML = '<h3>' + esc(state.dept.name) + '</h3><div class="panel"><span class="spinner dark"></span> กำลังโหลด</div>';
      H.load().then(function () { renderNav(); if (state.page === page) H.render(page); }).catch(function (e) {
        if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
        $('main').innerHTML = '<h3>' + esc(state.dept.name) + '</h3><div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>' + esc(e.message) + '</b><span>ให้ผู้ดูแลระบบตั้งลิงก์ Google Sheet ของฝ่ายขนส่งและคลังในหน้าผู้ดูแลระบบก่อน</span></div></div>';
      });
      return;
    }
    if (grpOfPage(page) >= 0) { cardList(grpOfPage(page)); return; }
    if (impOfPage(page) >= 0) { importPage(impOfPage(page)); return; }
    ({ lg_dash: dash, lg_tr: shipPage, lg_item: itemPage, lg_low: lowPage, lg_min: minPage, lg_dl: dlPage, lg_set: setPage, lg_log: logPage }[page] || dash)();
  };
  H.autoRefresh = function (done) {
    call.quiet = true; var p = call('logLoad', state.token); call.quiet = false;
    var sig = JSON.stringify([H.data.items, H.data.moves.length]);
    p.then(function (d) {
      var changed = JSON.stringify([d.items, d.moves.length]) !== sig;
      if (changed) { H.data = d; renderNav(); if (state.page === 'lg_dash') dash(); }
      done(changed);
    }).catch(function () { done(false); });
  };
  // ปุ่ม Excel / PDF ด้านบน: หน้าการ์ด = การ์ดนั้น · หน้ารายการ = หมวดที่เลือก (ตามแบบฟอร์ม)
  function pageItems(page) {
    if (!H.data) return null;
    if (page === 'lg_item') { var it = itemById(H.q.item); return it ? { items: [it], name: it.name } : null; }
    var gi = grpOfPage(page);
    if (gi >= 0) {
      var c = H.q.cat || 'all', ids = catsOfGroup(gi).map(function (x) { return x.id; });
      if (c !== 'all' && ids.indexOf(c) < 0) c = 'all';
      var its = sortItems(H.data.items.filter(function (x) { return c === 'all' ? ids.indexOf(x.cat) >= 0 : x.cat === c; }));
      return its.length ? { items: its, name: c === 'all' ? groups(H.data.cats)[gi] : catName(c), withEx: c !== 'all' } : null;
    }
    return null;
  }
  H.exportFile = function (page) { var p = pageItems(page); return p ? xlsxDownload(p.items, p.name, p.withEx) : null; };
  H.exportPdf = function (page) { var p = pageItems(page); return p ? pdfDownload(p.items, p.name) : null; };

  // ==================== Dashboard ====================
  H.dashHtml = function (d, opt) {
    opt = opt || {};
    var ck = !!opt.click, from = opt.from || '', to = opt.to || '';
    var inR = function (x) { return !!x && (!from || x >= from) && (!to || x <= to); };
    var items = d.items || [], cats = d.cats || [], byId = {};
    items.forEach(function (it) { byId[it.id] = it; });
    var mv = (d.moves || []).map(function (m) { return { itemId: m.itemId, iso: isoOf(m.a), b: isNum(m.b) ? m.b : 0, c: isNum(m.c) ? m.c : 0 }; }).filter(function (m) { return inR(m.iso); });
    var ins = mv.filter(function (m) { return m.b > 0; }), outs = mv.filter(function (m) { return m.c > 0; });
    var lows = items.filter(function (it) { return lowKind(it) === 'low'; }), zero = items.filter(function (it) { return lowKind(it) === 'zero'; });
    var noMin = items.filter(function (it) { return !hasMin(it); }).length;
    var rangeTxt = from || to ? (from ? dd(from) : 'เริ่มต้น') + ' – ' + (to ? dd(to) : 'ล่าสุด') : 'ทุกช่วงเวลา';
    var tile = function (v, label, color, sub, go2) { var g = ck && go2; return '<' + (g ? 'button type="button" data-lgo="' + go2 + '"' : 'div') + ' class="kpi" style="--k:' + color + '"><b>' + v + '</b><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</' + (g ? 'button' : 'div') + '>'; };
    var sumBy = function (arr, key) { var o = {}; arr.forEach(function (m) { o[m.itemId] = (o[m.itemId] || 0) + m[key]; }); return Object.keys(o).filter(function (k) { return byId[k]; }).map(function (k) { return { it: byId[k], n: o[k] }; }).sort(function (a, b) { return b.n - a.n; }); };
    var bars = function (arr, color) {
      var mx = Math.max.apply(null, arr.map(function (x) { return x.n; }).concat([1]));
      return arr.length ? arr.slice(0, 8).map(function (x) { return '<div class="lgbr' + (ck ? ' tap' : '') + '"' + (ck ? ' data-item="' + esc(x.it.id) + '" role="button" tabindex="0"' : '') + '><span>' + esc(x.it.name) + '</span><i><em style="width:' + Math.max(4, x.n / mx * 100) + '%;background:' + color + '"></em></i><b>' + nf(x.n) + '</b></div>'; }).join('') : '<div class="lgmuted">ไม่มีรายการในช่วงนี้</div>';
    };
    var irow = function (it, why) {
      return '<div class="li lgli' + (ck ? ' tap' : '') + '"' + (ck ? ' data-item="' + esc(it.id) + '" role="button" tabindex="0"' : '') + '><span><b>' + esc(it.name) + '</b><small>' + esc(catName2(cats, it.cat)) + (it.lastDate ? ' · เคลื่อนไหวล่าสุด ' + dd(it.lastDate) : '') + '</small></span>'
        + '<b class="lgbal ' + (it.bal <= 0 ? 'neg' : 'lowv') + '">' + nf(it.bal) + '<small>' + esc(why) + '</small></b></div>';
    };
    var latest = (d.moves || []).map(function (m) { return { m: m, iso: isoOf(m.a) }; }).filter(function (x) { return x.iso && x.iso <= d.today && byId[x.m.itemId] && (isNum(x.m.b) || isNum(x.m.c)); })
      .sort(function (a, b) { return b.iso.localeCompare(a.iso); }).slice(0, 10);
    var gl = groupsOf(cats, d.settings);
    var catTbl = gl.map(function (g) { var cg = cats.filter(function (c) { return (c.group || 'Package ภายในประเทศ') === g; }); return '<tr class="lggr"><td colspan="6">📦 ' + esc(g) + '</td></tr>' + (cg.length ? '' : '<tr><td colspan="6" class="lgmuted">ยังไม่มีข้อมูล</td></tr>') + cats.filter(function (c) { return (c.group || 'Package ภายในประเทศ') === g; }).map(function (c) {
      var its = items.filter(function (it) { return it.cat === c.id; });
      return '<tr><td>' + esc(c.name) + '</td><td class="n">' + its.length + '</td><td class="n">' + its.filter(function (it) { return isNum(it.bal) && it.bal <= 0; }).length + '</td><td class="n">' + its.filter(function (it) { return lowKind(it) === 'low'; }).length + '</td>'
        + '<td class="n">' + mv.filter(function (m) { return m.b > 0 && byId[m.itemId] && byId[m.itemId].cat === c.id; }).length + '</td><td class="n">' + mv.filter(function (m) { return m.c > 0 && byId[m.itemId] && byId[m.itemId].cat === c.id; }).length + '</td></tr>';
    }).join(''); }).join('');
    return lowBanner(items, ck) + '<div class="lgrnote">กล่อง "หมด / ต่ำกว่าขั้นต่ำ" = ยอดตอนนี้ · ตัวเลขรับเข้า / จ่ายออก = ช่วง <b>' + rangeTxt + '</b></div>'
      + (!items.length ? '<div class="panel empty">' + (ck ? 'ยังไม่มีสต๊อกการ์ดในระบบ — เริ่มที่เมนู "นำเข้าไฟล์ Excel สต๊อกการ์ด"' : 'ฝ่ายขนส่งและคลังยังไม่มีสต๊อกการ์ดในระบบ') + '</div>' : '')
      + '<div class="kpis">'
      + tile(items.length, 'รายการในสต๊อกการ์ด', '#db2777', gl.length + ' กลุ่ม · ' + cats.length + ' หมวด', 'all')
      + tile(zero.length, 'หมด / ติดลบ', zero.length ? '#dc2626' : '#16a34a', zero.length ? 'ต้องตรวจ / เติมของ' : 'ไม่มีรายการที่หมด', 'zero')
      + tile(lows.length, 'ต่ำกว่าขั้นต่ำ (Minimum)', lows.length ? '#ea580c' : '#16a34a', noMin ? 'ยังไม่ได้ตั้งขั้นต่ำ ' + noMin + ' รายการ' : 'ตั้งขั้นต่ำครบทุกรายการ', 'low')
      + tile(ins.length, 'รับเข้าในช่วงนี้ (ครั้ง)', '#d97706', ins.length ? new Set(ins.map(function (m) { return m.itemId; })).size + ' รายการ' : '')
      + tile(outs.length, 'จ่ายออกในช่วงนี้ (ครั้ง)', '#2563eb', outs.length ? new Set(outs.map(function (m) { return m.itemId; })).size + ' รายการ' : '')
      + '</div><div class="pgrid">'
      + '<div class="panel pbox"><h4>' + icon('warn', 18) + ' ต้องเติมสต๊อก (' + (zero.length + lows.length) + ')</h4>' + (zero.length + lows.length ? zero.concat(lows).slice(0, 12).map(function (it) { return irow(it, it.bal <= 0 ? 'หมด / ติดลบ' : 'ขั้นต่ำ ' + nf(it.minStock) + ' · ขาด ' + nf(shortOf(it))); }).join('') + (zero.length + lows.length > 12 ? '<div class="lgmuted">และอีก ' + (zero.length + lows.length - 12) + ' รายการ — ดูทั้งหมดที่ "รายงานต่ำกว่าขั้นต่ำ"</div>' : '') : '<div class="lgok">✓ ไม่มีรายการที่หมดหรือต่ำกว่าขั้นต่ำ</div>') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('chart', 18) + ' จ่ายออกมากที่สุดในช่วงนี้</h4>' + bars(sumBy(outs, 'c'), '#2563eb') + '</div>'
      + '<div class="panel pbox"><h4>' + icon('box', 18) + ' สรุปตามหมวด</h4><div class="lgtw"><table class="tbl lgct"><thead><tr><th>หมวด</th><th>รายการ</th><th>หมด</th><th>ต่ำกว่าขั้นต่ำ</th><th>รับเข้า</th><th>จ่ายออก</th></tr></thead><tbody>' + catTbl + '</tbody></table></div></div>'
      + '<div class="panel pbox"><h4>' + icon('clock', 18) + ' เคลื่อนไหวล่าสุด</h4>' + (latest.length ? latest.map(function (x) {
        var it = byId[x.m.itemId], isIn = isNum(x.m.b) && x.m.b > 0;
        return '<div class="li lgli' + (ck ? ' tap' : '') + '"' + (ck ? ' data-item="' + esc(it.id) + '" role="button" tabindex="0"' : '') + '><span><b>' + esc(it.name) + '</b><small>' + dd(x.iso) + (x.m.f ? ' · ผู้เบิก ' + esc(x.m.f) : '') + '</small></span><b class="lgmv ' + (isIn ? 'in' : 'out') + '">' + (isIn ? '+ ' + nf(x.m.b) : '− ' + nf(x.m.c)) + '</b></div>';
      }).join('') : '<div class="lgmuted">ยังไม่มีการเคลื่อนไหว</div>') + '</div>'
      + '</div>';
  };
  function catName2(cats, id) { var c = cats.filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; }
  function dash() {
    var d = H.data, t = d.today, q = H.q;
    if (q.dFrom == null) { q.dFrom = t.slice(0, 8) + '01'; q.dTo = t; }
    var addD = function (iso, n) { var p = iso.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2] + n); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
    var quick = [['เดือนนี้', t.slice(0, 8) + '01', t], ['3 เดือน', addD(t, -89), t], ['ปีนี้', t.slice(0, 4) + '-01-01', t], ['12 เดือน', addD(t, -364), t], ['ทั้งหมด', '', '']];
    $('main').innerHTML = '<h3>Dashboard คลังวัสดุ</h3>'
      + '<div class="pbar noprint lgrange"><div class="pchips" style="margin:0">' + quick.map(function (x) { return '<button type="button" class="chip' + (q.dFrom === x[1] && q.dTo === x[2] ? ' on' : '') + '" data-dq="' + x[1] + '|' + x[2] + '">' + x[0] + '</button>'; }).join('') + '</div>'
      + '<span class="lgrin"><input type="date" id="lgFrom" value="' + esc(q.dFrom || '') + '" aria-label="ตั้งแต่วันที่"> – <input type="date" id="lgTo" value="' + esc(q.dTo || '') + '" aria-label="ถึงวันที่"></span></div>'
      + H.dashHtml(d, { from: q.dFrom, to: q.dTo, click: true });
    on('[data-dq]', 'click', function (b) { var p = b.getAttribute('data-dq').split('|'); q.dFrom = p[0]; q.dTo = p[1]; dash(); });
    on('#lgFrom, #lgTo', 'change', function () { q.dFrom = $('lgFrom').value; q.dTo = $('lgTo').value; dash(); });
    on('[data-lgo]', 'click', function (b) { var f = b.getAttribute('data-lgo'); if (f === 'low' || f === 'zero') { H.q.lf = f; go('lg_low'); return; } H.q.cat = 'all'; H.q.f = f; go('lg_card'); });   // กลุ่มแรก (Package ภายในประเทศ)
    bindItemLinks($('main')); bindBanner($('main'));
  }
  function bindItemLinks(root) {
    on('[data-item]', 'click', function (el) { H.q.item = el.getAttribute('data-item'); go('lg_item'); }, root);
    on('[data-item]', 'keydown', function (el, e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } }, root);
  }

  // ==================== รายการสต๊อกการ์ด ====================
  function cardList(gi) {
    gi = gi || 0;
    var d = H.data, q = H.q, cats = catsOfGroup(gi), gname = groups(d.cats)[gi] || GRP0, cids = cats.map(function (c) { return c.id; });
    q.cat = q.cat || 'all'; q.f = q.f || 'all';
    if (q.cat !== 'all' && cids.indexOf(q.cat) < 0) q.cat = 'all';
    var allCats = d.cats || [];
    var items = sortItems(d.items.filter(function (it) { return cids.indexOf(it.cat) >= 0 || (gi === 0 && !allCats.some(function (c) { return c.id === it.cat; })); })), s = norm(q.s);
    var inCat = items.filter(function (it) { return q.cat === 'all' || it.cat === q.cat; });
    var fz = { all: function () { return true; }, zero: function (it) { return lowKind(it) === 'zero'; }, low: function (it) { return lowKind(it) === 'low'; } };
    var shown = inCat.filter(fz[q.f] || fz.all).filter(function (it) { return !s || norm(it.name + ' ' + it.sheet + ' ' + it.title).indexOf(s) >= 0; });
    var chip = function (id, label, n) { return '<button type="button" class="chip' + (q.cat === id ? ' on' : '') + '" data-cat="' + id + '">' + esc(label) + ' <em>' + n + '</em></button>'; };
    var fchip = function (id, label, n) { return '<button type="button" class="chip' + (q.f === id ? ' on' : '') + '" data-f="' + id + '">' + label + ' <em>' + n + '</em></button>'; };
    var grpHtml = (q.cat === 'all' ? cats : cats.filter(function (c) { return c.id === q.cat; })).map(function (c) {
      var its = shown.filter(function (it) { return it.cat === c.id; });
      return its.length ? '<div class="lgcat"><h4>' + esc(c.name) + ' <small>' + its.length + ' รายการ</small></h4><div class="lgcards">' + its.map(card).join('') + '</div></div>' : '';
    }).join('');
    var orphan = shown.filter(function (it) { return !cats.some(function (c) { return c.id === it.cat; }); });
    if (orphan.length) grpHtml += '<div class="lgcat"><h4>ไม่ระบุหมวด</h4><div class="lgcards">' + orphan.map(card).join('') + '</div></div>';
    $('main').innerHTML = '<h3>📦 ' + esc(gname) + ' <small class="lgh3s">สต๊อกการ์ด FM-WH-01-01 · ' + cats.length + ' หมวด</small></h3>' + lowBanner(items, true)
      + '<div class="pbar noprint"><div class="pchips" style="margin:0">' + chip('all', 'ทุกหมวด', items.length) + cats.map(function (c) { return chip(c.id, c.name, items.filter(function (it) { return it.cat === c.id; }).length); }).join('') + '</div></div>'
      + '<div class="pbar noprint lgbar"><div class="pchips" style="margin:0">' + fchip('all', 'ทั้งหมด', inCat.length) + fchip('zero', '⛔ หมด / ติดลบ', inCat.filter(fz.zero).length) + fchip('low', '⚠ ต่ำกว่าขั้นต่ำ', inCat.filter(fz.low).length) + '</div>'
      + '<input class="lgsearch" id="lgQ" type="search" placeholder="ค้นหาชื่อรายการ" value="' + esc(q.s || '') + '" aria-label="ค้นหาชื่อรายการ">'
      + '<button type="button" class="btn btn-line btn-sm lgw" id="lgNewCat">＋ เพิ่มหมวด</button><button type="button" class="btn btn-primary btn-sm lgw" id="lgNew">＋ เพิ่มรายการใหม่</button></div>'
      + (grpHtml || (items.length ? '<div class="panel empty">ไม่พบรายการตามเงื่อนไขนี้ — ลองเปลี่ยนตัวกรอง / ล้างคำค้น</div>'
        : '<div class="panel lgemptyg"><b>ยังไม่มีสต๊อกการ์ดของ ' + esc(gname) + '</b><span>นำเข้าจากไฟล์ Excel สต๊อกการ์ดเดิม (1 ไฟล์ = 1 หมวด · 1 แท็บ = 1 รายการ) หรือเพิ่มหมวด / รายการเองทีละรายการ</span><div class="lgacts"><button type="button" class="btn btn-primary lgw" id="lgGoImp">' + icon('upload', 18) + ' นำเข้าไฟล์ Excel ของ ' + esc(gname) + '</button></div></div>'));
    on('[data-cat]', 'click', function (b) { q.cat = b.getAttribute('data-cat'); cardList(gi); });
    on('[data-f]', 'click', function (b) { q.f = b.getAttribute('data-f'); cardList(gi); });
    var tm; $('lgQ').addEventListener('input', function () { clearTimeout(tm); var v = this.value; tm = setTimeout(function () { q.s = v; cardList(gi); var el = $('lgQ'); el.focus(); el.setSelectionRange(v.length, v.length); }, 300); });
    $('lgNew').addEventListener('click', function () {
      if (!cids.length) { catForm(gi, function (c) { itemForm(null, c.id); }); return; }
      itemForm(null, q.cat !== 'all' ? q.cat : cids[0]);
    });
    $('lgNewCat').addEventListener('click', function () { catForm(gi, function (c) { q.cat = c.id; cardList(gi); }); });
    if ($('lgGoImp')) $('lgGoImp').addEventListener('click', function () { go(impPage(gi)); });
    var quick = function (b, mode) { var it = itemById(b.getAttribute(mode === 'in' ? 'data-qin' : 'data-qout')); if (it) moveForm(it, null, mode, function () { var y = window.scrollY; cardList(gi); window.scrollTo(0, y); var f = document.querySelector('[data-item="' + it.id + '"]'); if (f) { f.parentNode.classList.add('lgflash'); } }); };
    on('[data-qin]', 'click', function (b) { quick(b, 'in'); });
    on('[data-qout]', 'click', function (b) { quick(b, 'out'); });
    bindItemLinks($('main')); bindBanner($('main'));
  }
  // ---------- เพิ่มหมวดในกลุ่ม (เช่น Package ต่างประเทศ ที่ยังไม่มีหมวด) ----------
  function nextCatId() { var n = 1; while ((H.data.cats || []).some(function (c) { return c.id === 'c' + n; })) n++; return 'c' + n; }
  function saveCats(cats) {
    return call('logSaveSettings', state.token, { cats: cats.map(function (c) { return { id: c.id, name: c.name, group: c.group }; }) }).then(function (r) { H.data.settings = r.settings; H.data.cats = r.cats; renderNav(); return r; });
  }
  function catForm(gi, done) {
    var g = groups(H.data.cats)[gi] || GRP0, n = catsOfGroup(gi).length + 1;
    openModal({
      color: state.dept.color, icon: 'card', title: 'เพิ่มหมวดใน ' + g, sub: '1 หมวด = ไฟล์ Excel สต๊อกการ์ด 1 ไฟล์',
      body: '<label class="lgf"><span>ชื่อหมวด <b class="req">*</b></span><input id="cName" maxlength="120" value="' + n + '. Stock " placeholder="เช่น ' + n + '. Stock กล่องลูกฟูก (ต่างประเทศ)"></label>',
      ok: 'เพิ่มหมวด',
      check: function () { var v = $('cName').value.trim(); if (!v || /^\d+\.\s*Stock$/.test(v)) { $('cName').classList.add('lgbad'); $('cName').focus(); return 'กรุณาใส่ชื่อหมวด'; } if ((H.data.cats || []).some(function (c) { return c.name === v; })) return 'มีหมวดชื่อนี้แล้ว'; return ''; },
      submit: function () {
        var c = { id: nextCatId(), name: $('cName').value.trim(), group: g };
        return saveCats((H.data.cats || []).concat([c])).then(function () { closeModal(); toast('เพิ่มหมวดแล้ว'); if (done) done(c); })
          .catch(function (e) { if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) throw e; return e.message; });
      }
    });
  }
  function card(it) {
    var st = !isNum(it.bal) ? '' : it.bal <= 0 ? '<b class="lgtag neg">⛔ หมด / ติดลบ</b>' : low(it) ? '<b class="lgtag lowt">⚠ ต่ำกว่าขั้นต่ำ ' + nf(it.minStock) + '</b>' : '';
    // ปุ่ม รับเข้า / จ่ายออก อยู่หน้าชื่อสินค้า กดได้เลยไม่ต้องเปิดการ์ด (ผู้ใช้ขอ 2/12/69)
    return '<div class="lgcard"><span class="lgqa noprint"><button type="button" class="lgq in" data-qin="' + esc(it.id) + '" aria-label="รับเข้า ' + esc(it.name) + '">＋<small>รับเข้า</small></button><button type="button" class="lgq out" data-qout="' + esc(it.id) + '" aria-label="จ่ายออก ' + esc(it.name) + '">−<small>จ่ายออก</small></button></span>'
      + '<button type="button" class="lgcmain" data-item="' + esc(it.id) + '"><span class="lgcn"><b>' + esc(it.name) + '</b><small>' + (it.lastDate ? 'ล่าสุด ' + dd(it.lastDate) : 'ยังไม่มีการเคลื่อนไหว') + ' · ' + (it.rows || 0) + ' แถว</small>' + st + '</span>'
      + '<span class="lgcb"><small>คงเหลือ</small><b class="' + (isNum(it.bal) && it.bal <= 0 ? 'neg' : '') + '">' + (isNum(it.bal) ? nf(it.bal) : '-') + '</b><small>' + esc(it.u3 || 'หน่วย') + (hasMin(it) ? ' · ขั้นต่ำ ' + nf(it.minStock) : '') + '</small></span></button></div>';
  }

  // ==================== ขนส่ง (รอข้อมูลจากผู้ใช้) ====================
  function shipPage() {
    $('main').innerHTML = '<h3>🚚 งานขนส่ง</h3><div class="panel lgemptyg"><b>ส่วนขนส่ง — กำลังเตรียมระบบ</b><span>ส่วนนี้จะใช้บันทึกงานขนส่ง เมื่อได้ข้อมูล / แบบฟอร์มของฝ่ายขนส่งแล้วจะทำหน้ากรอกข้อมูลให้ที่นี่ · สต๊อกการ์ดอยู่ในส่วน 🏬 คลัง</span><div class="lgacts"><button type="button" class="btn btn-line lgw" id="lgToCard">ไปที่สต๊อกการ์ด (คลัง)</button></div></div>';
    $('lgToCard').addEventListener('click', function () { go('lg_card'); });
  }

  // ==================== หน้าสต๊อกการ์ด 1 รายการ ====================
  function itemPage() {
    var it = itemById(H.q.item);
    if (!it) { go('lg_card'); return; }
    var rows = cardRows(it.id), bal = lastBal(rows);
    var trs = rows.filter(hasVal).map(function (m) {
      var k = kindOf(m), fill = m.fill ? '#' + m.fill : '';
      var cell = function (v, cls) { return '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + (v === '' || v == null ? '' : isNum(v) ? nf(v) : esc(v)) + '</td>'; };
      return '<tr class="lgr k-' + k + '" data-mv="' + esc(m.id) + '" tabindex="0" role="button" aria-label="แก้ไขแถวที่ ' + m.row + '"' + (fill ? ' style="--rf:' + fill + '"' : '') + '>'
        + cell(m.a) + cell(m.b, m.bRed ? 'red' : '') + cell(m.c) + '<td class="bal">' + (m.d === '' || m.d == null ? '' : isNum(m._d) ? nf(m._d) : esc(m._d)) + '</td>'
        + cell(m._e === '' || m._e == null ? '' : m._e) + cell(m.f) + cell(m.g) + cell(m.h, 'nt') + '<td class="ed noprint">✎</td></tr>';
    }).join('');
    $('main').innerHTML = '<div class="lgback noprint"><button type="button" class="btn btn-line btn-sm lgw" id="lgBack">‹ กลับไปรายการ</button></div>'
      + '<h3>' + esc(it.name) + '</h3>'
      + '<div class="lghead"><div class="lgbig"><small>คงเหลือล่าสุด</small><b class="' + (isNum(bal) && bal <= 0 ? 'neg' : '') + '">' + (isNum(bal) ? nf(bal) : '-') + '</b><small>' + esc(it.u3 || 'หน่วย') + (it.minStock !== '' && it.minStock != null ? ' · ขั้นต่ำ ' + nf(it.minStock) : '') + '</small></div>'
      + (function (k) { return k ? '<div class="lgiban ' + k + '">' + (k === 'zero' ? '⛔ ของหมด / ติดลบ — ต้องเติมสต๊อก' : '⚠ ต่ำกว่ายอดขั้นต่ำ (' + nf(it.minStock) + ') — ขาดอีก ' + nf(shortOf(it)) + ' ' + esc(it.u3 || 'หน่วย')) + '</div>' : (hasMin(it) ? '' : '<button type="button" class="lgiban none" id="lgSetMin">ยังไม่ได้ตั้งยอดขั้นต่ำ — แตะเพื่อตั้ง (ระบบจะเตือนเมื่อคงเหลือถึงยอดนี้)</button>'); })(lowKind(it))
      + '<div class="lginfo"><span>' + esc(((H.data.cats.filter(function (c) { return c.id === it.cat; })[0] || {}).group || GRP0) + ' › ' + catName(it.cat)) + '</span><span>' + (it.rows || 0) + ' แถว · แก้ไขล่าสุด ' + dd(String(it.updatedAt).slice(0, 10)) + '</span>' + (it.note ? '<span>หมายเหตุ: ' + esc(it.note) + '</span>' : '') + '</div></div>'
      + '<div class="lgacts noprint"><button type="button" class="btn lgin" id="lgIn">＋ รับเข้า</button><button type="button" class="btn lgout" id="lgOut">− จ่ายออก</button><button type="button" class="btn btn-line" id="lgCount">🔢 นับสต๊อก (Stockล่าสุด)</button></div>'
      + '<div class="lgacts noprint"><button type="button" class="btn btn-line btn-sm" id="lgXls">⬇ Excel การ์ดนี้</button><button type="button" class="btn btn-line btn-sm" id="lgPdf">⬇ PDF การ์ดนี้</button><button type="button" class="btn btn-line btn-sm" id="lgEdit">✎ แก้ไขรายการ</button><button type="button" class="btn btn-line btn-sm lgdel" id="lgDel">🗑 ลบรายการ</button></div>'
      + '<div class="panel lgsheet"><div class="lgform"><span>' + esc(H.data.settings.formCode || '') + '</span><b>STOCK CARD</b><em>' + (function (t) { var m5 = /^(รายการ\s*)([\s\S]*)$/.exec(t); return m5 ? esc(m5[1]) + '<span class="neg">' + esc(m5[2]) + '</span>' : esc(t); })(it.title || ('รายการ ' + it.name)) + '</em></div>'
      + '<div class="lgtw"><table class="lgtbl"><thead><tr><th rowspan="2">วัน/เดือน/ปี</th><th>รับเข้า</th><th>จ่ายออก</th><th class="bal">คงเหลือ</th><th>Lot. ที่</th><th rowspan="2">ผู้เบิก</th><th rowspan="2">ผู้จ่าย</th><th rowspan="2">หมายเหตุ</th><th rowspan="2" class="noprint"></th></tr>'
      + '<tr><th>' + esc(it.u1 || 'หน่วย') + '</th><th>' + esc(it.u2 || 'หน่วย') + '</th><th class="bal">' + esc(it.u3 || 'หน่วย') + '</th><th>(สต็อกการ์ด)</th></tr></thead><tbody>'
      + (trs || '<tr><td colspan="9" class="lgempty">ยังไม่มีแถว — กด "＋ รับเข้า" เพื่อเริ่มการ์ด</td></tr>') + '</tbody></table></div>'
      + '<div class="lglegend"><span><i style="background:#FFC000"></i>รับเข้า</span><span><i class="red"></i>ตัวเลขสีแดง = คงเหลือ</span><span>แตะแถวเพื่อแก้ไข / ลบ</span></div></div>';
    $('lgBack').addEventListener('click', function () { go(grpPage(Math.max(0, groups(H.data.cats).indexOf((H.data.cats.filter(function (c) { return c.id === it.cat; })[0] || {}).group || GRP0)))); });
    $('lgIn').addEventListener('click', function () { moveForm(it, null, 'in'); });
    $('lgOut').addEventListener('click', function () { moveForm(it, null, 'out'); });
    $('lgCount').addEventListener('click', function () { moveForm(it, null, 'count'); });
    $('lgEdit').addEventListener('click', function () { itemForm(it); });
    if ($('lgSetMin')) $('lgSetMin').addEventListener('click', function () { itemForm(it); setTimeout(function () { var x = $('iMin'); if (x) x.focus(); }, 80); });
    $('lgDel').addEventListener('click', function () {
      ask({ title: 'ลบรายการ "' + it.name + '"?', text: 'แถวในสต๊อกการ์ดทั้งหมด ' + (it.rows || 0) + ' แถวจะถูกลบด้วย และกู้คืนไม่ได้', ok: 'ลบรายการ', tone: 'danger' }).then(function (y) {
        if (!y) return;
        call('logDeleteItem', state.token, it.id).then(function () { H.q.item = ''; reload('ลบรายการแล้ว').then(function () { go('lg_card'); }); }).catch(onServerError);
      });
    });
    $('lgXls').addEventListener('click', function () { xlsxDownload([it], it.name); });
    $('lgPdf').addEventListener('click', function () { pdfDownload([it], it.name); });
    on('[data-mv]', 'click', function (tr) { var m = rows.filter(function (x) { return x.id === tr.getAttribute('data-mv'); })[0]; if (m) moveForm(it, m); });
    on('[data-mv]', 'keydown', function (tr, e) { if (e.key === 'Enter') tr.click(); });
    var tw = document.querySelector('.lgtw'); if (tw && H.q.scrollEnd) { tw.scrollTop = tw.scrollHeight; H.q.scrollEnd = false; }
  }

  // ---------- ฟอร์มรายการ ----------
  function itemForm(it, cat) {
    var cats = H.data.cats || [], old = !!it;
    it = it || { cat: cat || (cats[0] && cats[0].id) || 'c1', name: '', title: '', sheet: '', u1: 'หน่วย', u2: 'หน่วย', u3: 'หน่วย', minStock: '', note: '' };
    openModal({
      color: state.dept.color, icon: 'card', title: old ? 'แก้ไขรายการ' : 'เพิ่มรายการใหม่', sub: 'สต๊อกการ์ด FM-WH-01-01',
      body: '<label class="lgf"><span>หมวด (ไฟล์ Excel) <b class="req">*</b></span><select id="iCat">' + groups(cats).map(function (g, gi) { var cs = catsOfGroup(gi); return cs.length ? '<optgroup label="' + esc(g) + '">' + cs.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === it.cat ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</optgroup>' : ''; }).join('') + '</select></label>'
        + '<label class="lgf"><span>ชื่อรายการ <b class="req">*</b></span><input id="iName" value="' + esc(it.name) + '" maxlength="120" placeholder="เช่น กล่องลูกฟูก น้ำพริกหมึกย่างสามรส"></label>'
        + '<div class="lg3"><label class="lgf"><span>หน่วย รับเข้า</span><input id="iU1" value="' + esc(it.u1) + '" maxlength="30"></label><label class="lgf"><span>หน่วย จ่ายออก</span><input id="iU2" value="' + esc(it.u2) + '" maxlength="30"></label><label class="lgf"><span>หน่วย คงเหลือ</span><input id="iU3" value="' + esc(it.u3) + '" maxlength="30"></label></div>'
        + '<label class="lgf"><span>ยอดขั้นต่ำ (Minimum) <small>เตือนเมื่อคงเหลือถึงยอดนี้ · ว่าง = ไม่เตือน</small></span><input id="iMin" type="number" inputmode="decimal" min="0" value="' + esc(it.minStock === '' || it.minStock == null ? '' : it.minStock) + '"></label>'
        + '<label class="lgf"><span>หมายเหตุ</span><input id="iNote" value="' + esc(it.note) + '" maxlength="500"></label>',
      ok: old ? 'บันทึกการแก้ไข' : 'เพิ่มรายการ',
      check: function () { if (!$('iName').value.trim()) { $('iName').classList.add('lgbad'); $('iName').focus(); return 'กรุณาใส่ชื่อรายการ'; } return ''; },
      submit: function () {
        var o = { id: it.id, cat: $('iCat').value, name: $('iName').value.trim(), u1: $('iU1').value.trim(), u2: $('iU2').value.trim(), u3: $('iU3').value.trim(), minStock: $('iMin').value, note: $('iNote').value.trim() };
        return call('logSaveItem', state.token, o).then(function (r) {
          closeModal();
          var i = H.data.items.map(function (x) { return x.id; }).indexOf(r.item.id), cur = i >= 0 ? H.data.items[i] : {};
          r.item.bal = cur.bal; r.item.lastDate = cur.lastDate; r.item.rows = cur.rows || 0;
          if (i >= 0) H.data.items[i] = r.item; else H.data.items.push(r.item);
          renderNav(); toast(old ? 'บันทึกรายการแล้ว' : 'เพิ่มรายการแล้ว');
          H.q.item = r.item.id; go('lg_item');
        }).catch(function (e) { if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) throw e; return e.message; });
      }
    });
  }

  // ---------- ฟอร์มแถว รับเข้า / จ่ายออก / นับสต๊อก ----------
  function moveForm(it, m, mode, after) {   // after(r) = กดจากหน้ารายการ → อยู่หน้าเดิม
    var rows = cardRows(it.id), old = !!m;
    mode = mode || (m ? kindOf(m) : 'in');
    var before = rows.filter(function (x) { return !m || x.row < m.row; });
    var balBefore = lastBal(before);
    var today = H.data.today;
    var iso = m ? (isoOf(m.a) || '') : today;
    var lots = [], seen = {};
    rows.slice().reverse().forEach(function (x) { if (isNum(x.b) && x.b > 0) { var l = String(x._e == null ? '' : x._e).trim(); if (l && !seen[l]) { seen[l] = 1; lots.push(l); } } });
    var reqs = namesOf('f', H.data.settings.reqNames), iss = namesOf('g', H.data.settings.issNames);
    var pick = function (id, arr, cur) {
      var opts = arr.slice(); if (cur && opts.indexOf(cur) < 0) opts.unshift(cur);
      return '<div class="lgchips" data-pick="' + id + '">' + opts.map(function (n) { return '<button type="button" class="lgpk' + (n === cur ? ' on' : '') + '" data-v="' + esc(n) + '">' + esc(n) + '</button>'; }).join('')
        + '<input class="lgpo" id="' + id + '" value="' + esc(cur || '') + '" placeholder="หรือพิมพ์ชื่อ" maxlength="60"></div>';
    };
    var seg = '<div class="lgseg" role="radiogroup" aria-label="ประเภทแถว">' + [['in', '＋ รับเข้า', '#d97706'], ['out', '− จ่ายออก', '#2563eb'], ['count', '🔢 นับสต๊อก', '#7c3aed']].concat(m && kindOf(m) === 'raw' ? [['raw', 'แก้ไขช่องตามไฟล์', '#475569']] : []).map(function (x) {
      return '<label class="lgsg' + ((mode === x[0] || (mode === 'reset' && x[0] === 'in')) ? ' on' : '') + '" style="--s:' + x[2] + '"><input type="radio" name="lgMode" value="' + x[0] + '"' + ((mode === x[0] || (mode === 'reset' && x[0] === 'in')) ? ' checked' : '') + '>' + x[1] + '</label>';
    }).join('') + '</div>';
    var raw = function (k, label) { var v = m ? m[k] : ''; return '<label class="lgf"><span>' + label + '</span><input id="r_' + k + '" value="' + esc(v == null ? '' : v) + '"></label>'; };
    openModal({
      color: state.dept.color, icon: 'card', title: (old ? 'แก้ไขแถวที่ ' + m.row : 'เพิ่มแถวใหม่') + ' · ' + it.name, sub: 'คงเหลือก่อนแถวนี้ ' + (isNum(balBefore) ? nf(balBefore) + ' ' + (it.u3 || 'หน่วย') : '-'),
      body: seg
        + '<div id="lgFNorm"><div class="lg2"><label class="lgf"><span>วัน/เดือน/ปี <b class="req">*</b></span><input id="mDate" type="date" value="' + esc(iso) + '"></label>'
        + '<label class="lgf" id="mQtyL"><span id="mQtyT">จำนวน</span><input id="mQty" type="number" inputmode="decimal" min="0" step="any" value="' + esc(m ? (mode === 'out' ? m.c : mode === 'count' ? (isNum(m._d) ? m._d : m.d) : m.b) : '') + '"></label></div>'
        + '<label class="lgck" id="mResetL"><input type="checkbox" id="mReset"' + (mode === 'reset' ? ' checked' : '') + '> เริ่มยอดใหม่จากจำนวนนี้ (คงเหลือ = จำนวนที่รับ ไม่บวกยอดเดิม · สูตร =B แบบในไฟล์)</label>'
        + '<label class="lgf" id="mLotL"><span>Lot. ที่</span><input id="mLot" list="lgLots" value="' + esc(m ? (typeof m.e === 'string' && m.e.charAt(0) === '=' ? '' : m.e) : (lots[0] || '')) + '" maxlength="40" placeholder="รับเข้า: ว่าง = ใช้วันที่รับเป็น Lot"><datalist id="lgLots">' + lots.map(function (l) { return '<option value="' + esc(l) + '">'; }).join('') + '</datalist></label>'
        + '<div class="lgf" id="mReqL"><span>ผู้เบิก</span>' + pick('mReq', reqs, m ? m.f : '') + '</div>'
        + '<div class="lgf"><span>ผู้จ่าย</span>' + pick('mIss', iss, m ? m.g : (recall('iss') || iss[0] || '')) + '</div>'
        + '<label class="lgf"><span>หมายเหตุ</span><input id="mNote" value="' + esc(m ? m.h : '') + '" maxlength="200"></label>'
        + '<div class="lgprev" id="mPrev"></div></div>'
        + (m && kindOf(m) === 'raw' ? '<div id="lgFRaw" class="hidden"><div class="lgwbox">แถวนี้ในไฟล์เดิมไม่ใช่รับเข้า / จ่ายออกแบบปกติ — แก้ค่าในแต่ละช่องได้ตรง ๆ (สูตรขึ้นต้นด้วย =)</div>' + raw('a', 'A วัน/เดือน/ปี') + raw('b', 'B รับเข้า') + raw('c', 'C จ่ายออก') + raw('d', 'D คงเหลือ (สูตร / ตัวเลข)') + raw('e', 'E Lot. ที่') + raw('f', 'F ผู้เบิก') + raw('g', 'G ผู้จ่าย') + raw('h', 'H หมายเหตุ') + '</div>' : ''),
      foot: old ? '<button type="button" class="btn btn-line lgdel" id="mDel" style="width:auto">🗑 ลบแถวนี้</button>' : '',
      ok: old ? 'บันทึกการแก้ไข' : 'บันทึกแถว',
      onOpen: function () {
        var cur = function () { var r = document.querySelector('input[name="lgMode"]:checked'); return r ? r.value : 'in'; };
        var sync = function () {
          var md = cur();
          document.querySelectorAll('.lgsg').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); });
          var isRaw = md === 'raw';
          $('lgFNorm').classList.toggle('hidden', isRaw); if ($('lgFRaw')) $('lgFRaw').classList.toggle('hidden', !isRaw);
          $('mQtyT').innerHTML = (md === 'in' ? 'จำนวนรับเข้า (' + esc(it.u1 || 'หน่วย') + ')' : md === 'out' ? 'จำนวนจ่ายออก (' + esc(it.u2 || 'หน่วย') + ')' : 'ยอดที่นับได้จริง (' + esc(it.u3 || 'หน่วย') + ')') + ' <b class="req">*</b>';
          $('mResetL').classList.toggle('hidden', md !== 'in');
          $('mLotL').classList.toggle('hidden', md === 'count');
          $('mReqL').classList.toggle('hidden', md !== 'out');
          var q = parseFloat($('mQty').value), pv = $('mPrev'), b0 = isNum(balBefore) ? balBefore : 0;
          if (!isFinite(q)) { pv.innerHTML = ''; return; }
          var after = md === 'in' ? ($('mReset').checked ? q : b0 + q) : md === 'out' ? b0 - q : q;
          pv.innerHTML = 'คงเหลือหลังบันทึก: <b class="' + (after < 0 ? 'neg' : '') + '">' + nf(after) + '</b> ' + esc(it.u3 || 'หน่วย')
            + (md === 'out' && after < 0 ? '<div class="lgwarn">⚠ จ่ายออกมากกว่ายอดคงเหลือ — ตรวจจำนวนอีกครั้ง (บันทึกได้ ยอดจะติดลบ)</div>' : '')
            + (md === 'count' && isNum(balBefore) && q !== balBefore ? '<div class="lgwarn">ยอดนับต่างจากยอดในการ์ด ' + nf(q - balBefore) + ' ' + esc(it.u3 || 'หน่วย') + '</div>' : '');
        };
        on('input[name="lgMode"]', 'change', sync, $('mBody'));
        on('#mQty, #mReset', 'input', sync, $('mBody')); on('#mReset', 'change', sync, $('mBody'));
        on('[data-pick] .lgpk', 'click', function (b) {
          var box = b.parentNode, inp = box.querySelector('.lgpo'), was = b.classList.contains('on');
          box.querySelectorAll('.lgpk').forEach(function (x) { x.classList.remove('on'); });
          if (!was) b.classList.add('on'); inp.value = was ? '' : b.getAttribute('data-v');
        }, $('mBody'));
        on('.lgpo', 'input', function (inp) { inp.parentNode.querySelectorAll('.lgpk').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v') === inp.value.trim()); }); }, $('mBody'));
        if ($('mDel')) $('mDel').addEventListener('click', function () {
          ask({ title: 'ลบแถวที่ ' + m.row + '?', text: (m.a ? m.a + ' · ' : '') + (isNum(m.b) ? 'รับเข้า ' + nf(m.b) : isNum(m.c) ? 'จ่ายออก ' + nf(m.c) : '') + ' — ยอดคงเหลือแถวถัดไปจะคำนวณต่อจากแถวก่อนหน้า', ok: 'ลบแถว', tone: 'danger' }).then(function (y) {
            if (!y) return;
            call('logDeleteMove', state.token, m.id).then(function (r) { closeModal(); applyItem(r); renderNav(); toast('ลบแถวแล้ว'); itemPage(); }).catch(onServerError);
          });
        });
        sync();
      },
      check: function () {
        var md = (document.querySelector('input[name="lgMode"]:checked') || {}).value;
        if (md === 'raw') return '';
        if (!$('mDate').value) { $('mDate').classList.add('lgbad'); return 'กรุณาเลือกวันที่'; }
        var q = parseFloat($('mQty').value);
        if (!isFinite(q) || (md !== 'count' && q <= 0) || q < 0) { $('mQty').classList.add('lgbad'); $('mQty').focus(); return md === 'count' ? 'กรุณาใส่ยอดที่นับได้' : 'กรุณาใส่จำนวนมากกว่า 0'; }
        return '';
      },
      submit: function () {
        var md = document.querySelector('input[name="lgMode"]:checked').value;
        var o = { id: m ? m.id : '', itemId: it.id, mode: md, by: '' };
        if (md === 'raw') { ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].forEach(function (k) { o[k] = $('r_' + k).value; }); }
        else {
          if (md === 'in' && $('mReset').checked) o.mode = 'reset';
          o.a = cardDate($('mDate').value);
          var q = $('mQty').value;
          if (md === 'in') o.b = q; else if (md === 'out') o.c = q; else o.d = q;
          var lot = $('mLot').value.trim();
          o.e = md === 'count' ? (m ? m.e : '') : (md === 'in' && !lot ? '' : lot);
          o.f = md === 'out' ? $('mReq').value.trim() : (m ? m.f : '');
          o.g = $('mIss').value.trim(); o.h = $('mNote').value.trim();
          if (o.g) remember('iss', o.g);
        }
        return call('logSaveMove', state.token, o).then(function (r) {
          closeModal(); applyItem(r); renderNav();
          var lk = lowKind(r.item);
          toast((m ? 'บันทึกการแก้ไขแล้ว' : 'บันทึกแถวแล้ว · คงเหลือ ' + nf(r.item.bal)) + (lk === 'zero' ? ' · ⛔ ของหมดแล้ว' : lk === 'low' ? ' · ⚠ ต่ำกว่าขั้นต่ำ (' + nf(r.item.minStock) + ')' : ''));
          if (after) { after(r); return; }
          H.q.scrollEnd = !m; itemPage();
        }).catch(function (e) { if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) throw e; return e.message; });
      }
    });
  }

  // ==================== รายงานต่ำกว่าขั้นต่ำ (ผู้ใช้ขอ 1/12/69: บันทึก Minimum + เตือน + พิมพ์รายงานได้) ====================
  var LF = { need: 'ต้องเติมทั้งหมด', low: '⚠ ต่ำกว่าขั้นต่ำ', zero: '⛔ หมด / ติดลบ', all: 'ทุกรายการ' };
  function catFilterOpts(sel) {
    var cats = H.data.cats || [];
    return '<option value="all"' + (sel === 'all' ? ' selected' : '') + '>ทุกหมวด</option>' + groups(cats).map(function (g, gi) {
      var cs = catsOfGroup(gi);
      return '<optgroup label="' + esc(g) + '"><option value="g' + gi + '"' + (sel === 'g' + gi ? ' selected' : '') + '>ทั้งกลุ่ม ' + esc(g) + '</option>'
        + cs.map(function (c) { return '<option value="' + esc(c.id) + '"' + (sel === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
  }
  function catIdsOf(sel) {
    if (sel === 'all' || !sel) return null;
    if (/^g\d+$/.test(sel)) return catsOfGroup(+sel.slice(1)).map(function (c) { return c.id; });
    return [sel];
  }
  function catLabelOf(sel) { return sel === 'all' || !sel ? 'ทุกหมวด' : /^g\d+$/.test(sel) ? 'กลุ่ม ' + (groups(H.data.cats)[+sel.slice(1)] || '') : catName(sel); }
  function lowRows(lf, cs) {
    var ids = catIdsOf(cs), order = {};
    (H.data.cats || []).forEach(function (c, i) { order[c.id] = i; });
    var rank = { zero: 0, low: 1, '': 2 };
    return H.data.items.filter(function (it) {
      if (ids && ids.indexOf(it.cat) < 0) return false;
      var k = lowKind(it);
      return lf === 'all' ? true : lf === 'need' ? !!k : k === lf;
    }).sort(function (a, b) {
      var oa = order[a.cat] == null ? 999 : order[a.cat], ob = order[b.cat] == null ? 999 : order[b.cat];
      if (oa !== ob) return oa - ob;
      var ka = rank[lowKind(a)], kb = rank[lowKind(b)];
      if (ka !== kb) return ka - kb;
      var ra = hasMin(a) && a.minStock > 0 ? a.bal / a.minStock : 9, rb = hasMin(b) && b.minStock > 0 ? b.bal / b.minStock : 9;
      return ra - rb || String(a.name).localeCompare(String(b.name), 'th');
    });
  }
  function lowReportHtml(rows, lf, cs, screen) {
    var d = H.data, now = new Date();
    var z = rows.filter(function (it) { return lowKind(it) === 'zero'; }).length, l = rows.filter(function (it) { return lowKind(it) === 'low'; }).length;
    var stTag = function (it) { var k = lowKind(it); return k === 'zero' ? '<b class="lgtag neg">⛔ หมด</b>' : k === 'low' ? '<b class="lgtag lowt">⚠ ต่ำกว่าขั้นต่ำ</b>' : hasMin(it) ? '<b class="lgtag okt">✓ ปกติ</b>' : '<span class="lgmuted">ไม่ได้ตั้ง</span>'; };
    var body = '', lastCat = null, n = 0;
    rows.forEach(function (it) {
      if (it.cat !== lastCat) { lastCat = it.cat; body += '<tr class="lgrc"><td colspan="8">' + esc(catName(it.cat)) + '</td></tr>'; }
      var sh = shortOf(it);
      body += '<tr' + (screen ? ' data-item="' + esc(it.id) + '" role="button" tabindex="0"' : '') + ' class="k-' + (lowKind(it) || 'ok') + '"><td class="n">' + (++n) + '</td><td class="nm">' + esc(it.name) + '</td>'
        + '<td class="n b ' + (isNum(it.bal) && it.bal <= 0 ? 'neg' : '') + '">' + (isNum(it.bal) ? nf(it.bal) : '-') + '</td><td class="n">' + (hasMin(it) ? nf(it.minStock) : '-') + '</td>'
        + '<td class="n b">' + (sh ? nf(sh) : lowKind(it) === 'zero' && !hasMin(it) ? nf(Math.abs(it.bal) || 0) + '*' : '-') + '</td><td>' + esc(it.u3 || 'หน่วย') + '</td>'
        + '<td>' + (it.lastDate ? dd(it.lastDate) : '-') + '</td><td>' + stTag(it) + '</td></tr>';
    });
    return '<div class="lgrep">'
      + '<div class="lgrh"><img src="stockcard-logo.png" alt="" class="lgrl"><div><b>รายงานวัสดุที่ต้องเติมสต๊อก (ต่ำกว่ายอดขั้นต่ำ)</b><span>ฝ่ายขนส่งและคลัง · ' + esc(LF[lf].replace(/^[^ก-๙A-Za-z]+/, '')) + ' · ' + esc(catLabelOf(cs)) + '</span></div>'
      + '<small>ข้อมูล ณ ' + dd(d.today) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ' น.</small></div>'
      + '<div class="lgrs"><span>รวม <b>' + rows.length + '</b> รายการ</span>' + (lf !== 'low' ? '<span class="neg">⛔ หมด / ติดลบ <b>' + z + '</b></span>' : '') + (lf !== 'zero' ? '<span class="lowc">⚠ ต่ำกว่าขั้นต่ำ <b>' + l + '</b></span>' : '') + '</div>'
      + (rows.length ? '<div class="lgtw lgrtw"><table class="lgrt"><thead><tr><th>ลำดับ</th><th>รายการ</th><th>คงเหลือ</th><th>ขั้นต่ำ</th><th>ขาดอีก</th><th>หน่วย</th><th>เคลื่อนไหวล่าสุด</th><th>สถานะ</th></tr></thead><tbody>' + body + '</tbody></table></div>'
        + (rows.some(function (it) { return lowKind(it) === 'zero' && !hasMin(it); }) ? '<div class="lgrn">* รายการที่ยังไม่ได้ตั้งยอดขั้นต่ำ: "ขาดอีก" = จำนวนที่ติดลบ</div>' : '')
        : '<div class="lgok lgrok">✓ ไม่มีรายการที่ต้องเติมสต๊อกในเงื่อนไขนี้</div>')
      + '<div class="lgsign"><span>ผู้จัดทำ ...................................................<br>วันที่ ........../........../..........</span><span>ผู้ตรวจสอบ ...................................................<br>วันที่ ........../........../..........</span></div>'
      + '</div>';
  }
  function lowPage() {
    var q = H.q; q.lf = LF[q.lf] ? q.lf : 'need'; q.lcs = q.lcs || 'all';
    var ids = catIdsOf(q.lcs), pool = H.data.items.filter(function (it) { return !ids || ids.indexOf(it.cat) >= 0; });
    var cnt = function (f) { return f === 'all' ? pool.length : pool.filter(function (it) { var k = lowKind(it); return f === 'need' ? !!k : k === f; }).length; };
    var rows = lowRows(q.lf, q.lcs), noMin = pool.filter(function (it) { return !hasMin(it); }).length;
    $('main').innerHTML = '<h3>รายงานต่ำกว่าขั้นต่ำ</h3>'
      + '<div class="pbar noprint lgbar"><div class="pchips" style="margin:0">' + Object.keys(LF).map(function (f) { return '<button type="button" class="chip' + (q.lf === f ? ' on' : '') + '" data-lf="' + f + '">' + LF[f] + ' <em>' + cnt(f) + '</em></button>'; }).join('') + '</div>'
      + '<select class="lgsel" id="lgLcs" aria-label="เลือกหมวด">' + catFilterOpts(q.lcs) + '</select>'
      + '<button type="button" class="btn btn-primary lgw" id="lgPrint">' + icon('printer', 18) + ' พิมพ์รายงาน</button></div>'
      + (noMin ? '<button type="button" class="lgnomin noprint" id="lgGoMin">ยังไม่ได้ตั้งยอดขั้นต่ำ <b>' + noMin + '</b> รายการ — รายการเหล่านี้จะเตือนเฉพาะตอนของหมด · ตั้งยอดขั้นต่ำ ›</button>' : '')
      + '<div class="panel lgrepp">' + lowReportHtml(rows, q.lf, q.lcs, true) + '</div>';
    on('[data-lf]', 'click', function (b) { q.lf = b.getAttribute('data-lf'); lowPage(); });
    $('lgLcs').addEventListener('change', function () { q.lcs = this.value; lowPage(); });
    if ($('lgGoMin')) $('lgGoMin').addEventListener('click', function () { H.q.mf = 'none'; go('lg_min'); });
    $('lgPrint').addEventListener('click', function () { printReport(lowReportHtml(lowRows(q.lf, q.lcs), q.lf, q.lcs, false)); });
    bindItemLinks($('main'));
  }
  function printReport(html) {
    var old = $('lgPrt'); if (old) old.remove();
    var box = document.createElement('div'); box.id = 'lgPrt'; box.innerHTML = html; document.body.appendChild(box);
    document.body.classList.add('lgprint');
    var done = function () { document.body.classList.remove('lgprint'); var b = $('lgPrt'); if (b) b.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    var img = box.querySelector('img');
    var go2 = function () { setTimeout(function () { window.print(); }, 60); };
    if (img && !img.complete) { img.onload = img.onerror = go2; } else go2();
  }

  // ==================== ตั้งยอดขั้นต่ำหลายรายการ ====================
  H.mins = {};   // {itemId: ข้อความที่พิมพ์} — เก็บไว้จนกว่าจะบันทึก (เปลี่ยนตัวกรอง / ไปหน้าอื่นแล้วกลับมา ค่าที่พิมพ์ยังอยู่)
  function minVal(it) { return it.id in H.mins ? H.mins[it.id] : (hasMin(it) ? String(it.minStock) : ''); }
  function minBad(v) { v = String(v).trim().replace(/,/g, ''); return v !== '' && (!isFinite(+v) || +v < 0); }
  function minChanged() {
    return H.data.items.filter(function (it) {
      if (!(it.id in H.mins)) return false;
      var v = String(H.mins[it.id]).trim().replace(/,/g, ''), o = hasMin(it) ? +it.minStock : '';
      return v === '' ? o !== '' : o === '' || +v !== o;
    });
  }
  function minStatus(it, v) {
    v = String(v).trim().replace(/,/g, '');
    if (minBad(v)) return '<b class="lgtag neg">ใส่ตัวเลข 0 ขึ้นไป</b>';
    if (!isNum(it.bal)) return '<span class="lgmuted">ยังไม่มียอด</span>';
    if (it.bal <= 0) return '<b class="lgtag neg">⛔ หมด</b>';
    if (v === '') return '<span class="lgmuted">ไม่เตือน</span>';
    return it.bal <= +v ? '<b class="lgtag lowt">⚠ ต่ำกว่าขั้นต่ำ</b>' : '<b class="lgtag okt">✓ ปกติ</b>';
  }
  function minPage() {
    var q = H.q; q.mcs = q.mcs || 'all'; q.mf = q.mf || 'all';
    var ids = catIdsOf(q.mcs), s = norm(q.ms);
    var pool = sortItems(H.data.items.filter(function (it) { return !ids || ids.indexOf(it.cat) >= 0; }));
    var fz = { all: function () { return true; }, none: function (it) { return minVal(it).trim() === ''; }, set: function (it) { return minVal(it).trim() !== ''; } };
    var shown = pool.filter(fz[q.mf] || fz.all).filter(function (it) { return !s || norm(it.name + ' ' + it.sheet).indexOf(s) >= 0; });
    var fchip = function (id, label) { return '<button type="button" class="chip' + (q.mf === id ? ' on' : '') + '" data-mf="' + id + '">' + label + ' <em>' + pool.filter(fz[id]).length + '</em></button>'; };
    var body = '', lastCat = null;
    shown.forEach(function (it) {
      if (it.cat !== lastCat) { lastCat = it.cat; body += '<div class="lgmc">' + esc(catName(it.cat)) + '</div>'; }
      var v = minVal(it);
      body += '<div class="lgmr" data-mr="' + esc(it.id) + '"><span class="lgmn"><b>' + esc(it.name) + '</b><small>คงเหลือ <b class="' + (isNum(it.bal) && it.bal <= 0 ? 'neg' : '') + '">' + (isNum(it.bal) ? nf(it.bal) : '-') + '</b> ' + esc(it.u3 || 'หน่วย') + '</small></span>'
        + '<label class="lgmi"><span>ขั้นต่ำ</span><input type="text" inputmode="decimal" data-min="' + esc(it.id) + '" value="' + esc(v) + '" placeholder="ไม่เตือน" aria-label="ยอดขั้นต่ำของ ' + esc(it.name) + '"' + (minBad(v) ? ' class="lgbad"' : '') + '><em>' + esc(it.u3 || 'หน่วย') + '</em></label>'
        + '<span class="lgms" data-ms="' + esc(it.id) + '">' + minStatus(it, v) + '</span></div>';
    });
    $('main').innerHTML = '<h3>ตั้งยอดขั้นต่ำ (Minimum)</h3>'
      + '<div class="lgminfo">ระบบจะเตือน "⚠ ต่ำกว่าขั้นต่ำ" เมื่อคงเหลือ <b>เท่ากับหรือน้อยกว่า</b> ยอดนี้ · เว้นว่าง = ไม่เตือน (ยังเตือนเมื่อของหมด)</div>'
      + '<div class="pbar noprint lgbar"><div class="pchips" style="margin:0">' + fchip('all', 'ทั้งหมด') + fchip('none', 'ยังไม่ได้ตั้ง') + fchip('set', 'ตั้งแล้ว') + '</div>'
      + '<select class="lgsel" id="lgMcs" aria-label="เลือกหมวด">' + catFilterOpts(q.mcs) + '</select>'
      + '<input class="lgsearch" id="lgMq" type="search" placeholder="ค้นหาชื่อรายการ" value="' + esc(q.ms || '') + '" aria-label="ค้นหาชื่อรายการ"></div>'
      + (shown.length ? '<div class="lgfill noprint"><span>ใส่ยอดเดียวกันให้ช่องที่ว่างในรายการที่แสดง (' + shown.filter(fz.none).length + ' ช่อง)</span><input type="text" inputmode="decimal" id="lgFillV" placeholder="เช่น 10" aria-label="ยอดขั้นต่ำที่จะใส่ให้ช่องว่าง"><button type="button" class="btn btn-line btn-sm lgw" id="lgFill">ใส่ให้ช่องที่ว่าง</button></div>' : '')
      + '<div class="panel lgminp">' + (body || '<div class="lgmuted">ไม่พบรายการตามเงื่อนไขนี้ — ลองเปลี่ยนตัวกรอง / ล้างคำค้น</div>') + '</div>'
      + '<div class="lgsave noprint" id="lgSaveBar"></div>';
    var bar = function () {
      var ch = minChanged(), bad = H.data.items.some(function (it) { return it.id in H.mins && minBad(H.mins[it.id]); });
      $('lgSaveBar').innerHTML = ch.length || bad ? '<span>' + (bad ? '<b class="neg">มีช่องที่ไม่ใช่ตัวเลข</b>' : '● แก้ไข <b>' + ch.length + '</b> รายการ ยังไม่บันทึก') + '</span><button type="button" class="btn btn-line btn-sm lgw" id="lgMinUndo">ล้างการแก้ไข</button><button type="button" class="btn btn-primary lgw" id="lgMinSave"' + (bad || !ch.length ? ' disabled' : '') + '>บันทึกยอดขั้นต่ำ ' + ch.length + ' รายการ</button>'
        : '<span class="lgmuted">พิมพ์ยอดในช่อง "ขั้นต่ำ" แล้วกดบันทึกครั้งเดียว</span>';
      $('lgSaveBar').classList.toggle('on', !!(ch.length || bad));
      if ($('lgMinUndo')) $('lgMinUndo').addEventListener('click', function () {
        ask({ title: 'ล้างการแก้ไขทั้งหมด?', text: 'ยอดที่พิมพ์ไว้ ' + ch.length + ' รายการจะกลับเป็นค่าเดิม', ok: 'ล้างการแก้ไข', tone: 'danger' }).then(function (y) { if (y) { H.mins = {}; minPage(); } });
      });
      if ($('lgMinSave')) $('lgMinSave').addEventListener('click', function () {
        var b = this; b.disabled = true; b.textContent = 'กำลังบันทึก…';
        var list = minChanged().map(function (it) { var v = String(H.mins[it.id]).trim().replace(/,/g, ''); return { id: it.id, minStock: v === '' ? '' : +v }; });
        call('logSaveMins', state.token, list).then(function (r) {
          var by = {}; (r.items || []).forEach(function (x) { by[x.id] = x; });
          H.data.items.forEach(function (it) { if (by[it.id]) it.minStock = by[it.id].minStock; });
          H.mins = {}; renderNav(); toast('บันทึกยอดขั้นต่ำแล้ว ' + r.saved + ' รายการ'); minPage();
        }).catch(function (e) { b.disabled = false; b.textContent = 'บันทึกยอดขั้นต่ำ ' + list.length + ' รายการ'; onServerError(e); });
      });
    };
    bar();
    on('[data-min]', 'input', function (inp) {
      var id = inp.getAttribute('data-min'), it = itemById(id);
      H.mins[id] = inp.value; inp.classList.toggle('lgbad', minBad(inp.value));
      var st = document.querySelector('[data-ms="' + id + '"]'); if (st) st.innerHTML = minStatus(it, inp.value);
      bar();
    });
    on('[data-min]', 'keydown', function (inp, e) { if (e.key === 'Enter') { e.preventDefault(); var all = Array.prototype.slice.call(document.querySelectorAll('[data-min]')), i = all.indexOf(inp); if (all[i + 1]) all[i + 1].focus(); } });
    on('[data-mf]', 'click', function (b) { q.mf = b.getAttribute('data-mf'); minPage(); });
    $('lgMcs').addEventListener('change', function () { q.mcs = this.value; minPage(); });
    var tm; $('lgMq').addEventListener('input', function () { clearTimeout(tm); var v = this.value; tm = setTimeout(function () { q.ms = v; minPage(); var el = $('lgMq'); el.focus(); el.setSelectionRange(v.length, v.length); }, 300); });
    if ($('lgFill')) $('lgFill').addEventListener('click', function () {
      var v = $('lgFillV').value.trim().replace(/,/g, '');
      if (v === '' || minBad(v)) { $('lgFillV').classList.add('lgbad'); $('lgFillV').focus(); toast('ใส่ตัวเลข 0 ขึ้นไปก่อน'); return; }
      var n = 0; shown.forEach(function (it) { if (minVal(it).trim() === '') { H.mins[it.id] = v; n++; } });
      toast(n ? 'ใส่ยอด ' + v + ' ให้ ' + n + ' รายการแล้ว — กดบันทึกด้านล่าง' : 'ไม่มีช่องที่ว่างในรายการที่แสดง'); minPage();
    });
  }
  window.addEventListener('beforeunload', function (e) { if (H.data && Object.keys(H.mins).length && minChanged().length) { e.preventDefault(); e.returnValue = ''; } });

  // ==================== นำเข้าไฟล์ Excel เดิม ====================
  function cellRaw(c) {
    var v = c.value;
    if (v == null) return '';
    if (typeof v === 'object' && !(v instanceof Date)) {
      if (c.formula) return '=' + c.formula;
      if (v.formula) return '=' + v.formula;
      if (v.sharedFormula && c.formula) return '=' + c.formula;
      if (v.richText) return v.richText.map(function (x) { return x.text; }).join('');
      if (v.text != null) return String(v.text);
      if (v.result != null) return v.result;
      return '';
    }
    if (v instanceof Date) return pad(v.getDate()) + '.' + pad(v.getMonth() + 1) + '.' + String(v.getFullYear()).slice(2);
    return v;
  }
  function cellResult(c) { var v = c.value; return v && typeof v === 'object' && 'result' in v ? v.result : (typeof v === 'number' ? v : null); }
  function argbOf(col) {
    if (!col) return '';
    if (col.argb) return String(col.argb).slice(-6).toUpperCase();
    if (col.theme != null && THEME[col.theme]) {
      var hex = THEME[col.theme], t = Number(col.tint) || 0;
      return t ? tintHex(hex, t) : hex;
    }
    return '';
  }
  // สีธีม + tint แบบ Excel (ปรับความสว่างใน HLS) เช่น FFC000 tint 0.4 = FFD966
  function tintHex(hex, t) {
    var r = parseInt(hex.substr(0, 2), 16) / 255, g = parseInt(hex.substr(2, 2), 16) / 255, b = parseInt(hex.substr(4, 2), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, sat = 0, d = mx - mn;
    if (d) { sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    l = t < 0 ? l * (1 + t) : l * (1 - t) + t;
    var q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat, p2 = 2 * l - q;
    var f = function (x) { if (x < 0) x += 1; if (x > 1) x -= 1; return x < 1 / 6 ? p2 + (q - p2) * 6 * x : x < 1 / 2 ? q : x < 2 / 3 ? p2 + (q - p2) * (2 / 3 - x) * 6 : p2; };
    var out = sat ? [f(h + 1 / 3), f(h), f(h - 1 / 3)] : [l, l, l];
    return out.map(function (x) { return pad(Math.round(x * 255).toString(16)).toUpperCase(); }).join('');
  }
  function parseBook(wb) {
    var out = [];
    wb.worksheets.forEach(function (ws) {
      var title = String(cellRaw(ws.getCell('A5')) || '').trim();
      if (ws.name === 'Ex' || !title || /ระบุชื่อ/.test(title)) return;
      var rows = [], cached = null;
      for (var r = 8; r <= ws.rowCount; r++) {
        var o = { row: r }, any = false;
        ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].forEach(function (k, i) { var v = cellRaw(ws.getCell(r, i + 1)); if (typeof v === 'string' && !v.trim() && v !== ' ') v = ''; o[k] = v; if (v !== '' && v != null) any = true; });
        // แถวว่างที่ระบายสีไว้ในไฟล์ (เช่นสีส้มเตรียมรอรับเข้า) ก็เก็บด้วย เพื่อให้ไฟล์ที่ดาวน์โหลดเหมือนเดิม
        if (!any && ![1, 2, 3, 4, 5, 6, 7].some(function (ci) { var c = ws.getCell(r, ci), fl = c.fill && c.fill.type === 'pattern' && c.fill.pattern === 'solid' ? argbOf(c.fill.fgColor) : ''; return fl && fl !== 'FFFFFF'; })) continue;
        // รูปแบบของทุกช่อง (ขนาด / ตัวหนา / สีตัวอักษร / สีพื้น / จัดชิด) — เก็บเฉพาะที่ต่างจากค่าปกติของแถว (styleOf)
        var cs = [1, 2, 3, 4, 5, 6, 7, 8].map(function (ci) {
          var c = ws.getCell(r, ci), fl = c.fill && c.fill.type === 'pattern' && c.fill.pattern === 'solid' ? argbOf(c.fill.fgColor) : '';
          return { s: c.font && c.font.size ? +c.font.size : 11, b: c.font && c.font.bold ? 1 : 0, c: c.font && c.font.color ? argbOf(c.font.color) : '', f: fl === 'FFFFFF' ? '' : fl, h: c.alignment && c.alignment.horizontal ? c.alignment.horizontal.charAt(0) : '' };
        });
        var cnt = {}; cs.slice(0, 7).forEach(function (x) { cnt[x.f] = (cnt[x.f] || 0) + 1; });
        o.fill = Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x]; })[0] || '';
        o.bRed = typeof o.b === 'string' && cs[1].c === 'FF0000' ? 1 : 0;
        o.st = styleDiff(o, cs);
        var res = cellResult(ws.getCell(r, 4)); if (res != null && o.d !== '') cached = res;
        rows.push(o);
      }
      var colw = [1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { var w = ws.getColumn(i).width; return w ? Math.round(w * 100) / 100 : 9.14; });
      var ev = evalCard(rows), bal = null;
      rows.forEach(function (m) { if (m.d !== '' && isNum(ev[m.row].d)) bal = ev[m.row].d; });
      var nm = title.replace(/^รายการ\s*/, '').trim() || ws.name;
      if (out.some(function (x) { return x.name === nm; })) nm = nm + ' (' + ws.name.trim() + ')';   // ชื่อซ้ำในไฟล์เดียวกัน (เช่น Shrink Roll / Shrink Roll (2)) → แยกด้วยชื่อแท็บ ไม่ทับกัน
      out.push({ sheet: ws.name.slice(0, 31), title: title, name: nm, u1: String(cellRaw(ws.getCell('B7')) || 'หน่วย'), u2: String(cellRaw(ws.getCell('C7')) || 'หน่วย'), u3: String(cellRaw(ws.getCell('D7')) || 'หน่วย'), colw: colw, rows: rows, bal: bal, cached: cached });
    });
    return out;
  }
  function fileBase(n) { return String(n || '').replace(/^[0-9a-f]{8}-/, '').replace(/\.xlsx$/i, '').replace(/\s+/g, ' ').trim().slice(0, 120); }
  function importPage(gi) {
    gi = gi || 0;
    var q = H.q, cats = catsOfGroup(gi), gname = groups(H.data.cats)[gi] || GRP0, key = 'imp' + gi;
    q[key] = q[key] || [];
    var files = q[key];
    var body = files.map(function (f, fi) {
      var exist = H.data.items.filter(function (x) { return x.cat === f.cat; });
      var items = f.items.map(function (x) {
        var old = exist.filter(function (e) { return e.name === x.name; })[0], ok = x.cached == null || !isNum(x.bal) || Math.abs(x.cached - x.bal) < 0.001;
        return '<tr><td>' + esc(x.sheet) + '</td><td>' + esc(x.name) + '</td><td class="n">' + x.rows.length + '</td><td class="n"><b>' + (isNum(x.bal) ? nf(x.bal) : '-') + '</b>' + (ok ? '' : ' <small class="lgbadt">ไฟล์แสดง ' + nf(x.cached) + '</small>') + '</td><td>' + (old ? '<span class="lgtag lowt">แทนที่ของเดิม (' + (old.rows || 0) + ' แถว)</span>' : '<span class="lgtag okt">ใหม่</span>') + '</td></tr>';
      }).join('');
      var nRows = f.items.reduce(function (s, x) { return s + x.rows.length; }, 0);
      return '<div class="panel lgimp"><div class="lgimph"><b>📄 ' + esc(f.file) + '</b><span>' + f.items.length + ' รายการ · ' + nRows + ' แถว' + (f.done ? ' · <b class="lgok">✓ บันทึกแล้ว</b>' : '') + '</span></div>'
        + '<label class="lgf"><span>บันทึกเข้าหมวด <b class="req">*</b></span><select data-fcat="' + fi + '"' + (f.done ? ' disabled' : '') + '>' + cats.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === f.cat ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + (f.done ? '' : '<option value="new"' + (f.cat === 'new' ? ' selected' : '') + '>＋ หมวดใหม่: ' + esc(fileBase(f.file)) + '</option>') + '</select></label>'
        + '<div class="lgtw lgtw2"><table class="tbl"><thead><tr><th>แท็บในไฟล์</th><th>ชื่อรายการ (แถว 5)</th><th>แถว</th><th>คงเหลือล่าสุด</th><th>ในระบบ</th></tr></thead><tbody>' + items + '</tbody></table></div></div>';
    }).join('');
    $('main').innerHTML = '<h3>นำเข้าไฟล์ Excel สต๊อกการ์ด <small class="lgh3s">📦 ' + esc(gname) + '</small></h3>'
      + '<div class="panel lgdrop"><label class="lgpickf"><input type="file" id="lgFiles" accept=".xlsx" multiple><span>' + icon('upload', 22) + ' เลือกไฟล์ Excel สต๊อกการ์ด ' + esc(gname) + ' (.xlsx) — เลือกได้หลายไฟล์</span></label>'
      + '<div class="lgmuted">' + (cats.length ? '' : 'กลุ่มนี้ยังไม่มีหมวด — ระบบจะสร้างหมวดใหม่ตามชื่อไฟล์ให้ (แก้ชื่อได้ที่หน้าตั้งค่า) · ') + '1 ไฟล์ = 1 หมวด · 1 แท็บ = 1 รายการ (ข้ามแท็บ Ex) · ระบบเก็บทุกช่อง A–H ตามไฟล์ รวมสูตรคงเหลือ · รายการชื่อเดียวกันในหมวดเดียวกัน = แทนที่แถวเดิมทั้งการ์ด</div></div>'
      + body
      + (files.length ? '<div class="lgacts"><button type="button" class="btn btn-primary" id="lgImpGo"' + (files.every(function (f) { return f.done; }) ? ' disabled' : '') + '>บันทึกเข้าระบบ (' + files.filter(function (f) { return !f.done; }).length + ' ไฟล์)</button><button type="button" class="btn btn-line" id="lgImpClr">ล้างรายการไฟล์</button></div>' : '');
    $('lgFiles').addEventListener('change', function () {
      var fl = Array.prototype.slice.call(this.files || []);
      if (!fl.length) return;
      waitShow('กำลังอ่านไฟล์ Excel…', 'อ่านทีละไฟล์ ' + fl.length + ' ไฟล์');
      loadJs(XJS_URL, function () { return !!window.ExcelJS; }).then(function () {
        return fl.reduce(function (p, f) {
          return p.then(function () {
            return f.arrayBuffer().then(function (buf) { var wb = new window.ExcelJS.Workbook(); return wb.xlsx.load(buf).then(function () { return wb; }); }).then(function (wb) {
              var items = parseBook(wb), m = /^\s*(\d)/.exec(f.name.replace(/^[0-9a-f]{8}-/, ''));
              var hit = m && cats.filter(function (c) { return new RegExp('^\\s*' + m[1] + '\\D').test(c.name); })[0];
              var cat = hit ? hit.id : !m && cats.length ? cats[0].id : 'new';
              q[key] = q[key].filter(function (x) { return x.file !== f.name; });
              if (items.length) q[key].push({ file: f.name, cat: cat, items: items });
              else toast('ไม่พบแท็บสต๊อกการ์ดในไฟล์ ' + f.name);
            });
          });
        }, Promise.resolve());
      }).catch(function (e) { toast('อ่านไฟล์ไม่ได้: ' + (e && e.message || e)); }).then(function () { waitHide(); importPage(gi); });
    });
    on('[data-fcat]', 'change', function (s) { files[+s.getAttribute('data-fcat')].cat = s.value; importPage(gi); });
    if ($('lgImpClr')) $('lgImpClr').addEventListener('click', function () { q[key] = []; importPage(gi); });
    if ($('lgImpGo')) $('lgImpGo').addEventListener('click', function () {
      var todo = files.filter(function (f) { return !f.done; });
      var rep = todo.reduce(function (s, f) { return s + f.items.filter(function (x) { return H.data.items.some(function (e) { return e.cat === f.cat && e.name === x.name; }); }).length; }, 0);
      ask({ title: 'บันทึก ' + todo.length + ' ไฟล์เข้าระบบ?', text: (rep ? 'มี ' + rep + ' รายการที่มีอยู่แล้ว — แถวเดิมของรายการเหล่านั้นจะถูกแทนที่ด้วยข้อมูลจากไฟล์ทั้งการ์ด' : 'ทุกรายการเป็นรายการใหม่'), ok: 'บันทึกเข้าระบบ', tone: rep ? 'warn' : 'info' }).then(function (y) {
        if (!y) return;
        var i = 0, news = todo.filter(function (f) { return f.cat === 'new'; });
        // ไฟล์ที่เลือก "หมวดใหม่" → สร้างหมวดในกลุ่มนี้ก่อน (ชื่อ = ชื่อไฟล์)
        var pre = news.length ? (waitShow('กำลังสร้างหมวดใหม่…', news.length + ' หมวด ใน ' + gname), (function () {
          var all = (H.data.cats || []).slice();
          news.forEach(function (f) { var c = { id: '', name: fileBase(f.file), group: gname }, n = 1; while (all.some(function (x) { return x.id === 'c' + n; })) n++; c.id = 'c' + n; all.push(c); f.cat = c.id; });
          return saveCats(all);
        })()) : Promise.resolve();
        pre.then(function () { return todo.reduce(function (p, f) {
          return p.then(function () {
            i++; waitShow('กำลังบันทึกไฟล์ ' + i + ' / ' + todo.length, f.file + ' · ' + f.items.length + ' รายการ');
            return call('logImport', state.token, { cat: f.cat, file: f.file, items: f.items.map(function (x) { return { name: x.name, title: x.title, sheet: x.sheet, u1: x.u1, u2: x.u2, u3: x.u3, colw: x.colw, rows: x.rows.map(function (r) { var o = {}; ['row', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'fill', 'bRed', 'st'].forEach(function (k) { o[k] = r[k]; }); return o; }) }; }) }).then(function () { f.done = true; });
          });
        }, Promise.resolve()); }).then(function () { waitHide(); return reload('นำเข้าสต๊อกการ์ดแล้ว ' + todo.length + ' ไฟล์'); }).catch(function (e) { waitHide(); if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e); ask({ title: 'บันทึกไม่สำเร็จ', text: e.message + ' — ไฟล์ที่ขึ้น "✓ บันทึกแล้ว" เข้าระบบแล้ว กดบันทึกอีกครั้งเพื่อลองไฟล์ที่เหลือ', ok: 'ตกลง', cancel: false, tone: 'danger' }); importPage(gi); });
      });
    });
  }
  function waitShow(t, s) {
    var b = $('lgWait');
    if (!b) { b = document.createElement('div'); b.id = 'lgWait'; b.className = 'lgwait'; b.setAttribute('role', 'alertdialog'); b.setAttribute('aria-live', 'polite'); document.body.appendChild(b); }
    b.innerHTML = '<div><span class="spinner dark"></span><b>' + esc(t) + '</b><small>' + esc(s || '') + '</small><small>กรุณารอสักครู่ ไม่ต้องกดซ้ำ</small></div>';
  }
  function waitHide() { var b = $('lgWait'); if (b) b.remove(); }

  // ==================== ดาวน์โหลด Excel / PDF ====================
  function dlPage() {
    var q = H.q, cats = H.data.cats || [];
    var row = function (id, name, n) {
      return '<div class="lgdl"><span><b>' + esc(name) + '</b><small>' + n + ' รายการ (1 แท็บ / 1 รายการ' + (!/^g\d+$/.test(id) ? ' + แท็บ Ex แบบฟอร์มเปล่า' : '') + ')</small></span>'
        + '<span class="lgdlb"><button type="button" class="btn btn-line btn-sm" data-dx="' + id + '"' + (n ? '' : ' disabled') + '>⬇ Excel</button><button type="button" class="btn btn-line btn-sm" data-dp="' + id + '"' + (n ? '' : ' disabled') + '>⬇ PDF</button></span></div>';
    };
    $('main').innerHTML = '<h3>ดาวน์โหลด Excel / PDF</h3>'
      + '<div class="panel"><div class="lgmuted" style="margin-bottom:8px">ไฟล์ตามแบบฟอร์ม <b>' + esc(H.data.settings.formCode || '') + '</b> — ตัวอักษร ขนาด สี เส้นตาราง และสูตรคงเหลือเหมือนไฟล์เดิม · PDF ขนาด A4 แนวตั้ง หัวฟอร์มพิมพ์ซ้ำทุกหน้า</div>'
      + groups(cats).map(function (g, gi) {
        var cs = catsOfGroup(gi), ids = cs.map(function (c) { return c.id; });
        return '<div class="lgdlg">📦 ' + esc(g) + '</div>' + cs.map(function (c) { return row(c.id, c.name, H.data.items.filter(function (it) { return it.cat === c.id; }).length); }).join('')
          + row('g' + gi, 'ทั้งกลุ่ม ' + g + ' รวมไฟล์เดียว', H.data.items.filter(function (it) { return ids.indexOf(it.cat) >= 0; }).length);
      }).join('') + '</div>'
      + '<div class="lgmuted">ดาวน์โหลดทีละรายการ: เปิดรายการในเมนู "สต๊อกการ์ด" แล้วกด "⬇ Excel การ์ดนี้" / "⬇ PDF การ์ดนี้"</div>';
    var isG = function (id) { return /^g\d+$/.test(id); };
    var pickItems = function (id) { var ids = isG(id) ? catsOfGroup(+id.slice(1)).map(function (c) { return c.id; }) : [id]; return sortItems(H.data.items.filter(function (it) { return ids.indexOf(it.cat) >= 0; })); };
    var nameOf = function (id) { return isG(id) ? groups(cats)[+id.slice(1)] : catName(id); };
    on('[data-dx]', 'click', function (b) { var id = b.getAttribute('data-dx'); xlsxDownload(pickItems(id), nameOf(id), !isG(id)); });
    on('[data-dp]', 'click', function (b) { var id = b.getAttribute('data-dp'); pdfDownload(pickItems(id), nameOf(id)); });
  }
  function fileSafe(s) { return String(s || 'สต๊อกการ์ด').replace(/[\\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); }
  function saveBlob(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  var LOGO = null;
  function logoB64() {
    if (LOGO) return Promise.resolve(LOGO);
    return fetch('stockcard-logo.png').then(function (r) { if (!r.ok) throw new Error('logo'); return r.blob(); }).then(function (b) {
      return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { LOGO = String(fr.result); res(LOGO); }; fr.readAsDataURL(b); });
    }).catch(function () { return ''; });
  }
  // ---------- รูปแบบช่องของแต่ละแถว ----------
  // ค่าปกติ: A–E ขนาด 20 · F–G 18 · H 14 · ตัวหนาทุกช่อง · คงเหลือ (D) สีแดง · สีพื้น A–G = สีของแถว · กลาง (ผู้จ่ายในแถวรับเข้า = ชิดซ้าย)
  // st = ส่วนที่ต่างจากค่าปกติ เช่น "F=s20;A=fC5E0B4,hl" (s ขนาด · b ตัวหนา 0/1 · c สีตัวอักษร · f สีพื้น · h จัด l/c/r · "-" = ไม่มี)
  var COLS = 'ABCDEFGH';
  function styleBase(m) {
    return COLS.split('').map(function (col, i) {
      return { s: col === 'H' ? 14 : (col === 'F' || col === 'G') ? 18 : 20, b: 1, c: col === 'D' || (col === 'B' && m && m.bRed) ? 'FF0000' : '', f: col !== 'H' && m && m.fill ? m.fill : '', h: col === 'G' && m && m.fill === IN_FILL ? 'l' : 'c' };
    });
  }
  function styleDiff(m, cs) {
    var base = styleBase(m), out = [];
    cs.forEach(function (x, i) {
      var b = base[i], p = [];
      if (x.s !== b.s) p.push('s' + x.s);
      if (x.b !== b.b) p.push('b' + x.b);
      if ((x.c === '000000' ? '' : x.c) !== b.c) p.push('c' + (x.c || '-'));
      if (i < 7 && x.f !== b.f) p.push('f' + (x.f || '-'));
      if ((x.h || 'g') !== b.h && !(x.h === '' && b.h === 'c' && i === 7)) p.push('h' + (x.h || 'g'));
      if (p.length) out.push(COLS[i] + '=' + p.join(','));
    });
    return out.join(';');
  }
  function styleOf(m) {
    var base = styleBase(m);
    String(m && m.st || '').split(';').forEach(function (part) {
      var kv = part.split('='), i = COLS.indexOf(kv[0]);
      if (i < 0 || !kv[1]) return;
      kv[1].split(',').forEach(function (p) {
        var k = p.charAt(0), v = p.slice(1);
        if (k === 's') base[i].s = +v || base[i].s; else if (k === 'b') base[i].b = v === '1' ? 1 : 0;
        else if (k === 'c') base[i].c = v === '-' ? '' : v; else if (k === 'f') base[i].f = v === '-' ? '' : v; else if (k === 'h') base[i].h = v;
      });
    });
    return base;
  }
  // ค่าแสดงผลของช่อง (สูตร → ผลลัพธ์) สำหรับ PDF
  function shown(m, k) {
    var v = k === 'd' ? m._d : k === 'e' ? m._e : m[k];
    if (k === 'd' && (m.d === '' || m.d == null)) return '';
    return v == null ? '' : v;
  }
  // ---------- Excel ตามแบบฟอร์ม (ExcelJS) ----------
  function xlsxDownload(items, name, withEx) {
    if (!items.length) { toast('ไม่มีรายการให้ดาวน์โหลด'); return Promise.resolve(); }
    waitShow('กำลังสร้างไฟล์ Excel…', items.length + ' รายการ');
    return Promise.all([loadJs(XJS_URL, function () { return !!window.ExcelJS; }), logoB64()]).then(function (x) {
      var logo = x[1], wb = new window.ExcelJS.Workbook(), used = {};
      wb.creator = 'ระบบงานองค์กร'; wb.calcProperties = { fullCalcOnLoad: true };
      var imgId = logo ? wb.addImage({ base64: logo, extension: 'png' }) : null;
      var addSheet = function (it, rows, nameRaw) {
        var base = String(nameRaw || it.sheet || it.name).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31) || 'Sheet', nm = base, n = 2;
        while (used[nm.toLowerCase()]) nm = base.slice(0, 27) + ' (' + (n++) + ')';
        used[nm.toLowerCase()] = 1;
        buildSheet(wb, nm, it, rows, imgId);
      };
      if (withEx) addSheet({ title: 'รายการ ระบุชื่อ', u1: 'หน่วย', u2: 'หน่วย', u3: 'หน่วย', colw: COLW }, [{ row: 8, a: '0.0.26', b: 0, c: '', d: '=B8', e: '', f: 'ก', g: '', h: '', fill: IN_FILL }, { row: 9, a: '0.0.26', b: '', c: 0, d: '=D8-C9', e: '', f: '', g: '', h: '' }], 'Ex');
      items.forEach(function (it) { addSheet(it, cardRows(it.id)); });
      return wb.xlsx.writeBuffer();
    }).then(function (buf) {
      saveBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileSafe(name) + '.xlsx');
      waitHide(); toast('ดาวน์โหลดไฟล์ Excel แล้ว');
    }).catch(function (e) { waitHide(); toast('สร้างไฟล์ Excel ไม่ได้: ' + (e && e.message || e)); });
  }
  function buildSheet(wb, nm, it, rows, imgId) {
    var ws = wb.addWorksheet(nm, {
      views: [{ state: 'frozen', ySplit: 7, topLeftCell: 'A8', activeCell: 'A8' }],
      pageSetup: { paperSize: 9, orientation: 'portrait', horizontalCentered: false, margins: { left: 0.708661417, right: 0.31496063, top: 0.708661417, bottom: 0.708661417, header: 0.31496063, footer: 0.31496063 }, printTitlesRow: '1:7' }
    });
    var AN = 'Angsana New', thin = { style: 'thin' }, all = { top: thin, left: thin, bottom: thin, right: thin };
    var w = Array.isArray(it.colw) && it.colw.length === 8 ? it.colw : COLW;
    w.forEach(function (x, i) { ws.getColumn(i + 1).width = x; });
    ws.getColumn(9).width = 9.14;
    [[1, 18.75], [2, 18.75], [3, 36], [4, 18.75], [5, 30], [6, 22.5], [7, 22.5]].forEach(function (h) { ws.getRow(h[0]).height = h[1]; });
    var fill = function (hex) { return { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + hex }, bgColor: { indexed: 64 } }; };
    // แถว 1: รหัสแบบฟอร์ม (D1:G1 รวมช่อง)
    ['A1', 'B1', 'C1'].forEach(function (a) { ws.getCell(a).font = { name: AN, size: 20, bold: true }; ws.getCell(a).alignment = { horizontal: 'center', vertical: 'middle' }; });
    ws.mergeCells('D1:G1');
    var c1 = ws.getCell('D1'); c1.value = '            ' + (H.data.settings.formCode || ''); c1.font = { name: AN, size: 16 }; c1.alignment = { horizontal: 'center', vertical: 'middle' };
    // แถว 3: STOCK CARD (A3:G3) + โลโก้มุมซ้าย
    ws.mergeCells('A3:G3');
    var c3 = ws.getCell('A3'); c3.value = 'STOCK CARD'; c3.font = { name: AN, size: 20, bold: true }; c3.alignment = { horizontal: 'center', vertical: 'middle' };
    'ABCDEFG'.split('').forEach(function (col) { ws.getCell(col + '3').border = all; });
    if (imgId != null) ws.addImage(imgId, { tl: { col: 0.06, row: 2.08 }, ext: { width: 42, height: 41 }, editAs: 'oneCell' });
    // แถว 5: รายการ … (A5:G5)
    ws.mergeCells('A5:G5');
    // แถว 5 ตามไฟล์เดิม: "รายการ " ตัวดำ + ชื่อรายการตัวแดง
    var c5 = ws.getCell('A5'), t5 = it.title || ('รายการ ' + it.name), m5 = /^(รายการ\s*)([\s\S]*)$/.exec(t5);
    c5.value = m5 ? { richText: [{ text: m5[1], font: { name: AN, size: 20, bold: true } }, { text: m5[2], font: { name: AN, size: 20, bold: true, color: { argb: 'FFFF0000' } } }] } : t5;
    c5.font = { name: AN, size: 20, bold: true }; c5.alignment = { horizontal: 'left' };
    'ABCDEFG'.split('').forEach(function (col) { ws.getCell(col + '5').border = { bottom: thin }; });
    // แถว 6–7: หัวตาราง
    var head = [['A6', 'วัน/เดือน/ปี'], ['B6', 'รับเข้า'], ['C6', 'จ่ายออก'], ['D6', 'คงเหลือ'], ['E6', 'Lot. ที่'], ['F6', 'ผู้เบิก'], ['G6', 'ผู้จ่าย'], ['H6', 'หมายเหตุ'],
      ['B7', it.u1 || 'หน่วย'], ['C7', it.u2 || 'หน่วย'], ['D7', it.u3 || 'หน่วย'], ['E7', '(สต็อกการ์ด)']];
    ['A6:A7', 'F6:F7', 'G6:G7', 'H6:H7'].forEach(function (r) { ws.mergeCells(r); });
    head.forEach(function (h) {
      var c = ws.getCell(h[0]), col = h[0].charAt(0);
      c.value = h[1];
      c.font = { name: AN, size: col === 'H' ? 14 : 17, bold: true, color: col === 'D' ? { argb: 'FFFF0000' } : undefined };
      c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: /[DEF]/.test(col) ? true : undefined };
    });
    'ABCDEFG'.split('').forEach(function (col) {
      var mid = /[BCDE]/.test(col);   // B–E: หัว 2 บรรทัด ไม่มีเส้นคั่นระหว่างแถว 6 กับ 7 (ตามไฟล์เดิม)
      ws.getCell(col + '6').fill = fill(col === 'D' ? BAL_FILL : HEAD_FILL); ws.getCell(col + '6').border = mid ? { top: thin, left: thin, right: thin } : all;
      ws.getCell(col + '7').border = mid ? { left: thin, right: thin, bottom: thin } : all;
      if (/[BCDE]/.test(col)) ws.getCell(col + '7').fill = fill(col === 'D' ? BAL_FILL : HEAD_FILL);
    });
    ws.getCell('H6').border = { left: thin }; ws.getCell('H7').border = { left: thin };
    // แถวข้อมูล (แถวตามไฟล์ — สูตรอ้างแถวเดิมได้ถูกต้อง) + แถวว่างมีเส้นจนเต็มหน้า
    var maxRow = rows.reduce(function (mx, m) { return Math.max(mx, m.row); }, 7);
    var dataN = Math.max(maxRow - 7, 1), pages = Math.max(1, Math.ceil(dataN / ROWS_PER_PAGE)), endRow = 7 + pages * ROWS_PER_PAGE;
    var byRow = {}; rows.forEach(function (m) { byRow[m.row] = m; });
    for (var r = 8; r <= endRow; r++) {
      var m = byRow[r], rw = ws.getRow(r), st = styleOf(m);
      rw.height = 18.75;
      'ABCDEFGH'.split('').forEach(function (col, i) {
        var c = rw.getCell(i + 1), k = col.toLowerCase(), v = m ? m[k] : '';
        if (v !== '' && v != null) {
          if (typeof v === 'string' && v.charAt(0) === '=' && v.length > 1) {
            var res = k === 'd' ? m._d : k === 'e' ? m._e : undefined;
            c.value = { formula: v.slice(1), result: res === '#ERR' ? undefined : res };
          } else c.value = v;
        }
        var sx = st[i], ha = { l: 'left', c: 'center', r: 'right' }[sx.h];
        c.font = { name: AN, size: sx.s, bold: !!sx.b, color: sx.c ? { argb: 'FF' + sx.c } : undefined };
        c.alignment = { horizontal: ha, vertical: 'middle' };
        if (col !== 'H') c.border = all;
        if (sx.f) c.fill = fill(sx.f);
      });
      if (r > 8 && (r - 8) % ROWS_PER_PAGE === 0) ws.getRow(r - 1).addPageBreak();
    }
  }
  // ---------- PDF ตามแบบฟอร์ม (A4 แนวตั้ง · หัวฟอร์มทุกหน้า) ----------
  var FONT = null;
  function pdfFont() {
    if (FONT) return Promise.resolve(FONT);
    // เครื่องที่มีฟอนต์ Angsana New (Windows) ใช้ฟอนต์เดียวกับไฟล์ · เครื่องอื่นใช้ Taviraj (หน้าตาใกล้เคียง) ปรับขนาดให้เท่ากัน
    var cv = document.createElement('canvas').getContext('2d'), wTest = function (f) { cv.font = f; return cv.measureText('รายการ กล่องลูกฟูก STOCK CARD 0123').width; };
    var has = wTest('20px "Angsana New", monospace') !== wTest('20px monospace');
    if (has) { FONT = { fam: '"Angsana New"', k: 1.333 }; return Promise.resolve(FONT); }
    if (!document.getElementById('lgTavi')) { var l = document.createElement('link'); l.id = 'lgTavi'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Taviraj:wght@400;700&display=swap'; document.head.appendChild(l); }
    FONT = { fam: '"Taviraj"', k: 0.86 };
    return (document.fonts ? Promise.all([document.fonts.load('700 20px "Taviraj"', 'กขค'), document.fonts.load('400 16px "Taviraj"', 'กขค')]).catch(function () {}) : Promise.resolve()).then(function () { return FONT; });
  }
  function pxW(w) { return Math.round(w * 7 + 5); }
  function pageHtml(it, rows, from, to, pageNo, pages, logo, F) {
    var w = (Array.isArray(it.colw) && it.colw.length === 8 ? it.colw : COLW).map(pxW), pt = function (n) { return (n * F.k).toFixed(1) + 'px'; };
    var col = '<colgroup>' + w.map(function (x) { return '<col style="width:' + x + 'px">'; }).join('') + '</colgroup>';
    var byRow = {}; rows.forEach(function (m) { byRow[m.row] = m; });
    var td = function (v, sx, nb) { return '<td style="font-size:' + pt(sx.s) + ';font-weight:' + (sx.b ? 700 : 400) + ';' + (sx.f ? 'background:#' + sx.f + ';' : '') + (sx.c ? 'color:#' + sx.c + ';' : '') + (sx.h === 'l' ? 'text-align:left;padding-left:3px;' : sx.h === 'r' ? 'text-align:right;padding-right:3px;' : '') + (nb ? 'border:0;' : '') + '">' + (v === '' || v == null ? '' : isNum(v) ? String(v) : esc(v)) + '</td>'; };
    var body = '';
    for (var r = from; r <= to; r++) {
      var m = byRow[r], st = styleOf(m);
      body += '<tr style="height:25px">' + td(m ? m.a : '', st[0]) + td(m ? m.b : '', st[1]) + td(m ? m.c : '', st[2]) + td(m ? shown(m, 'd') : '', st[3])
        + td(m ? shown(m, 'e') : '', st[4]) + td(m ? m.f : '', st[5]) + td(m ? m.g : '', st[6]) + td(m ? m.h : '', st[7], true) + '</tr>';
    }
    return '<div class="lgpdfpg" style="font-family:' + F.fam + ',serif">'
      + '<table class="lgpt" style="width:' + w.reduce(function (a, b) { return a + b; }, 0) + 'px">' + col + '<tbody>'
      + '<tr style="height:25px"><td colspan="3" class="nb"></td><td colspan="4" class="nb" style="font-size:' + pt(16) + ';font-weight:400">' + esc(H.data.settings.formCode || '') + '</td><td class="nb pgno">' + (pages > 1 ? 'หน้า ' + pageNo + ' / ' + pages : '') + '</td></tr>'
      + '<tr style="height:25px"><td colspan="8" class="nb"></td></tr>'
      + '<tr style="height:48px"><td colspan="7" class="box" style="font-size:' + pt(20) + ';position:relative">' + (logo ? '<img src="' + logo + '" alt="" style="position:absolute;left:4px;top:4px;width:42px;height:41px">' : '') + 'STOCK CARD</td><td class="nb"></td></tr>'
      + '<tr style="height:25px"><td colspan="8" class="nb"></td></tr>'
      + '<tr style="height:40px"><td colspan="7" class="nb t5" style="font-size:' + pt(20) + '">' + (function (t) { var m5 = /^(รายการ\s*)([\s\S]*)$/.exec(t); return m5 ? esc(m5[1]) + '<span style="color:#f00">' + esc(m5[2]) + '</span>' : esc(t); })(it.title || ('รายการ ' + it.name)) + '</td><td class="nb"></td></tr>'
      + '<tr style="height:30px" class="hd"><td rowspan="2" style="font-size:' + pt(17) + '">วัน/เดือน/ปี</td><td style="font-size:' + pt(17) + '">รับเข้า</td><td style="font-size:' + pt(17) + '">จ่ายออก</td><td class="bl" style="font-size:' + pt(17) + '">คงเหลือ</td><td style="font-size:' + pt(17) + '">Lot. ที่</td><td rowspan="2" style="font-size:' + pt(17) + '">ผู้เบิก</td><td rowspan="2" style="font-size:' + pt(17) + '">ผู้จ่าย</td><td rowspan="2" class="hn" style="font-size:' + pt(14) + '">หมายเหตุ</td></tr>'
      + '<tr style="height:30px" class="hd"><td style="font-size:' + pt(17) + '">' + esc(it.u1 || 'หน่วย') + '</td><td style="font-size:' + pt(17) + '">' + esc(it.u2 || 'หน่วย') + '</td><td class="bl" style="font-size:' + pt(17) + '">' + esc(it.u3 || 'หน่วย') + '</td><td style="font-size:' + pt(17) + '">(สต็อกการ์ด)</td></tr>'
      + body + '</tbody></table></div>';
  }
  function pdfDownload(items, name) {
    if (!items.length) { toast('ไม่มีรายการให้ดาวน์โหลด'); return Promise.resolve(); }
    waitShow('กำลังสร้างไฟล์ PDF…', items.length + ' รายการ');
    var host;
    return Promise.all([loadJs(H2C_URL, function () { return !!window.html2canvas; }), loadJs(PDF_URL, function () { return !!(window.jspdf && window.jspdf.jsPDF); }), logoB64(), pdfFont()]).then(function (x) {
      var logo = x[2], F = x[3], pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' }), first = true, total = 0, done = 0;
      host = document.createElement('div'); host.className = 'lgpdfhost'; document.body.appendChild(host);
      var jobs = [];
      items.forEach(function (it) {
        var rows = cardRows(it.id), maxRow = rows.reduce(function (mx, m) { return Math.max(mx, m.row); }, 7);
        var pages = Math.max(1, Math.ceil(Math.max(maxRow - 7, 1) / ROWS_PER_PAGE));
        for (var p = 0; p < pages; p++) jobs.push({ it: it, rows: rows, from: 8 + p * ROWS_PER_PAGE, to: 7 + (p + 1) * ROWS_PER_PAGE, no: p + 1, of: pages });
      });
      total = jobs.length;
      if (total > 400) throw new Error('หน้าเยอะเกินไป (' + total + ' หน้า) — ดาวน์โหลดทีละหมวดแทน');
      // ขอบกระดาษตามไฟล์: ซ้าย 1.8 ซม. ขวา 0.8 ซม. บน / ล่าง 1.8 ซม.
      var L = 18, T = 18, W = 210 - 18 - 8;
      return jobs.reduce(function (p, j) {
        return p.then(function () {
          host.innerHTML = pageHtml(j.it, j.rows, j.from, j.to, j.no, j.of, logo, F);
          var el = host.firstChild;
          return window.html2canvas(el, { scale: 2, backgroundColor: '#ffffff', logging: false }).then(function (cv) {
            if (!first) pdf.addPage(); first = false;
            var h = W * cv.height / cv.width;
            pdf.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', L, T, W, Math.min(h, 297 - T - 10));
            done++; if (done % 5 === 0) waitShow('กำลังสร้างไฟล์ PDF…', 'หน้า ' + done + ' / ' + total);
          });
        });
      }, Promise.resolve()).then(function () { pdf.save(fileSafe(name) + '.pdf'); });
    }).then(function () { if (host) host.remove(); waitHide(); toast('ดาวน์โหลดไฟล์ PDF แล้ว'); })
      .catch(function (e) { if (host) host.remove(); waitHide(); toast('สร้างไฟล์ PDF ไม่ได้: ' + (e && e.message || e)); });
  }

  // ==================== ตั้งค่า / ประวัติ ====================
  function setPage() {
    var s = H.data.settings, cats = H.data.cats || [];
    $('main').innerHTML = '<h3>ตั้งค่า (หมวด / รหัสแบบฟอร์ม / รายชื่อ)</h3>'
      + '<div class="panel"><label class="lgf"><span>รหัสแบบฟอร์ม (แถวบนสุดของสต๊อกการ์ด Excel / PDF)</span><input id="sForm" value="' + esc(s.formCode || '') + '" maxlength="200"></label>'
      + '<div class="lgf"><span>หมวด = ไฟล์ Excel 1 ไฟล์ · กลุ่ม = เมนูใหญ่ (เช่น Package ภายในประเทศ)</span>' + cats.map(function (c, i) { return '<div class="lgcatrow"><b>' + (i + 1) + '.</b><input data-cname="' + esc(c.id) + '" value="' + esc(c.name) + '" maxlength="120" aria-label="ชื่อหมวด ' + (i + 1) + '"><input class="lgcg" data-cgrp="' + esc(c.id) + '" list="lgGrps" value="' + esc(c.group || GRP0) + '" maxlength="60" aria-label="กลุ่มของหมวด ' + (i + 1) + '"></div>'; }).join('')
      + '<datalist id="lgGrps">' + groups(cats).concat(['Package ภายในประเทศ', 'Package ต่างประเทศ']).filter(function (g, i, a) { return a.indexOf(g) === i; }).map(function (g) { return '<option value="' + esc(g) + '">'; }).join('') + '</datalist>'
      + '<button type="button" class="btn btn-line btn-sm lgw" id="sAddCat" style="margin-top:6px">＋ เพิ่มหมวด</button></div>'
      + '<label class="lgf"><span>กลุ่ม (หัวข้อใหญ่ในเมนู เช่น Package ภายในประเทศ / Package ต่างประเทศ) <small>1 บรรทัด = 1 กลุ่ม · กลุ่มที่มีหมวดอยู่ลบไม่ได้</small></span><textarea id="sGrp" rows="3" class="lgta">' + esc(groups(cats).join('\n')) + '</textarea></label>'
      + '<label class="lgf"><span>รายชื่อผู้เบิก (เพิ่มเติม · คั่นด้วย , ) <small>ระบบดึงชื่อที่เคยกรอกในการ์ดมาให้เลือกอยู่แล้ว</small></span><input id="sReq" value="' + esc(s.reqNames || '') + '"></label>'
      + '<label class="lgf"><span>รายชื่อผู้จ่าย (เพิ่มเติม · คั่นด้วย , )</span><input id="sIss" value="' + esc(s.issNames || '') + '"></label>'
      + '<div class="lgacts"><button type="button" class="btn btn-primary" id="sSave">บันทึกการตั้งค่า</button></div></div>';
    $('sAddCat').addEventListener('click', function () {
      var n = cats.length + 1, id = 'c' + n; while (cats.some(function (c) { return c.id === id; })) id = 'c' + (++n);
      cats.push({ id: id, name: n + '. Stock หมวดใหม่', group: GRP0 }); setPage();
    });
    on('[data-cname]', 'input', function (inp) { var c = cats.filter(function (x) { return x.id === inp.getAttribute('data-cname'); })[0]; if (c) c.name = inp.value; });
    on('[data-cgrp]', 'input', function (inp) { var c = cats.filter(function (x) { return x.id === inp.getAttribute('data-cgrp'); })[0]; if (c) c.group = inp.value; });
    $('sSave').addEventListener('click', function () {
      var b = this; b.disabled = true;
      var gl = $('sGrp').value.split('\n').map(function (x) { return x.trim(); }).filter(String);
      cats.forEach(function (c) { var g = String(c.group || GRP0).trim() || GRP0; if (gl.indexOf(g) < 0) gl.push(g); });
      call('logSaveSettings', state.token, { formCode: $('sForm').value.trim(), groups: gl, cats: cats.map(function (c) { return { id: c.id, name: c.name.trim(), group: String(c.group || GRP0).trim() || GRP0 }; }), reqNames: $('sReq').value, issNames: $('sIss').value })
        .then(function (r) { H.data.settings = r.settings; H.data.cats = r.cats; renderNav(); toast('บันทึกการตั้งค่าแล้ว'); setPage(); })
        .catch(onServerError).then(function () { b.disabled = false; });
    });
  }
  function logPage() {
    $('main').innerHTML = '<h3>ประวัติการแก้ไข</h3><div class="panel"><span class="spinner dark"></span> กำลังโหลด</div>';
    call('logLog', state.token).then(function (rows) {
      if (state.page !== 'lg_log') return;
      $('main').innerHTML = '<h3>ประวัติการแก้ไข</h3>' + (rows.length ? '<div class="panel" style="overflow-x:auto"><table class="tbl"><thead><tr><th>เวลา</th><th>การทำงาน</th><th>รายละเอียด</th></tr></thead><tbody>'
        + rows.map(function (x) { return '<tr><td>' + esc(x.time) + '</td><td>' + esc(x.action) + '</td><td>' + esc(x.detail) + '</td></tr>'; }).join('')
        + '</tbody></table></div>' : '<div class="panel empty">ยังไม่มีประวัติ</div>');
    }).catch(onServerError);
  }

  // ==================== CSS ====================
  var css = document.createElement('style');
  css.textContent = [
    '.lgrnote{color:var(--muted);font-size:13px;margin:-4px 0 10px}.lgmuted{color:var(--muted);font-size:13.5px}.lgok{color:#15803d;font-weight:700;padding:6px 0}',
    '.lgrange{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.lgrin{display:inline-flex;gap:6px;align-items:center}.lgrin input{min-height:42px;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;max-width:170px}',
    '.lgbr{display:grid;grid-template-columns:minmax(0,1.4fr) 1fr auto;gap:8px;align-items:center;padding:5px 0;font-size:13.5px}.lgbr span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lgbr i{height:10px;background:#f1f5f9;border-radius:99px;overflow:hidden}.lgbr em{display:block;height:100%;border-radius:99px}.lgbr.tap{cursor:pointer}',
    '.li.lgli{display:flex;justify-content:space-between;gap:10px;align-items:center}.li.lgli.tap{cursor:pointer}.lgli span{min-width:0}.lgli small{display:block;color:var(--muted);font-size:12.5px}',
    '.lgbal{text-align:right;font-size:17px}.lgbal small{display:block;font-size:11.5px;font-weight:600}.lgbal.neg,.neg{color:#dc2626}.lgbal.lowv{color:#c2410c}',
    '.lgmv{font-size:15px;white-space:nowrap}.lgmv.in{color:#b45309}.lgmv.out{color:#1d4ed8}',
    '.lgtw{overflow:auto}.lgct td.n,.lgct th{text-align:center}.lgct td:first-child{min-width:170px}',
    '.lgbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.lgsearch{flex:1;min-width:180px;min-height:44px;border:1.5px solid var(--line);border-radius:12px;padding:0 12px;font:inherit;font-size:16px}',
    '.lgw{width:auto!important}.chip em{font-style:normal;opacity:.75;font-size:12px}',
    '.lgcat h4{margin:16px 0 8px;font-size:15px}.lgcat h4 small{color:var(--muted);font-weight:400}',
    '.lgcards{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px}',
    '.lgcard{display:flex;gap:10px;align-items:stretch;background:#fff;border:1.5px solid var(--line);border-left:6px solid #db2777;border-radius:14px;padding:8px 10px 8px 8px;box-shadow:var(--shadow);min-height:64px}',
    '.lgcmain{flex:1;min-width:0;display:flex;justify-content:space-between;gap:10px;align-items:center;text-align:left;background:none;border:0;padding:2px 2px 2px 4px;font:inherit;color:var(--ink);cursor:pointer;border-radius:10px}',
    '.lgqa{display:flex;flex-direction:column;gap:6px;flex:none}.lgq{width:68px;flex:1;min-height:44px;border:0;border-radius:10px;color:#fff;font:inherit;font-size:20px;font-weight:800;line-height:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.15)}.lgq small{font-size:12px;font-weight:700}.lgq.in{background:#d97706}.lgq.out{background:#2563eb}.lgq:hover{filter:brightness(1.08)}.lgq:focus-visible{outline:3px solid #111827;outline-offset:2px}',
    '.lgcard:hover,.lgcard:focus-within{border-color:#db2777}.lgcard.lgflash{animation:lgfl 1.6s ease}@keyframes lgfl{0%,40%{background:#fef3c7}100%{background:#fff}}.lgcn{display:flex;flex-direction:column;gap:3px;min-width:0}.lgcn b{font-size:15px;line-height:1.35}.lgcn small{color:var(--muted);font-size:12.5px}',
    '.lgcb{text-align:right;flex:none}.lgcb small{display:block;font-size:11.5px;color:var(--muted)}.lgcb b{font-size:20px;color:#be123c}.lgcb b.neg{color:#dc2626}',
    '.lgtag{display:inline-block;font-size:12px;border-radius:99px;padding:1px 8px;font-weight:700;width:max-content}.lgtag.neg{background:#fee2e2;color:#b91c1c}.lgtag.lowt{background:#ffedd5;color:#c2410c}.lgtag.okt{background:#dcfce7;color:#15803d}',
    '.lgback{margin-bottom:6px}.lghead{display:flex;flex-wrap:wrap;gap:14px;align-items:stretch;margin-bottom:10px}',
    '.lgbig{background:#fff;border:1.5px solid var(--line);border-left:6px solid #db2777;border-radius:14px;padding:10px 16px;min-width:180px}.lgbig small{display:block;color:var(--muted);font-size:13px}.lgbig b{font-size:30px;color:#be123c;line-height:1.2}.lgbig b.neg{color:#dc2626}',
    '.lginfo{display:flex;flex-direction:column;gap:3px;justify-content:center;color:#334155;font-size:14px}',
    '.lgacts{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.lgacts .btn{width:auto;min-height:44px}.lgin{background:#d97706;border-color:#d97706;color:#fff}.lgout{background:#2563eb;border-color:#2563eb;color:#fff}.lgdel{color:#b91c1c!important;border-color:#fecaca!important}',
    '.lgsheet{padding:12px}.lgform{display:grid;grid-template-columns:1fr;gap:2px;margin-bottom:8px}.lgform span{text-align:right;font-size:12.5px;color:#475569}.lgform b{text-align:center;font-size:20px;border:1px solid #94a3b8;padding:4px}.lgform em{font-style:normal;font-weight:700;font-size:16px;border-bottom:1px solid #94a3b8;padding:4px 0}',
    '.lgsheet .lgtw{max-height:70vh}.lgtbl{border-collapse:collapse;width:100%;min-width:720px;font-size:15px}',
    '.lgtbl th,.lgtbl td{border:1px solid #cbd5e1;padding:4px 6px;text-align:center;white-space:nowrap}.lgtbl thead th{background:#FFD966;position:sticky;top:0;z-index:1;font-weight:800}.lgtbl thead tr:nth-child(2) th{top:31px}',
    '.lgtbl th.bal{background:#FFE699;color:#dc2626}.lgtbl td.bal{color:#dc2626;font-weight:800}.lgtbl td.red{color:#dc2626;font-weight:700}.lgtbl td.nt{white-space:normal;min-width:80px;font-size:13px;color:#475569}',
    '.lgtbl tbody tr{background:var(--rf,#fff);cursor:pointer}.lgtbl tbody tr:hover td,.lgtbl tbody tr:focus td{outline:0;box-shadow:inset 0 0 0 999px rgba(219,39,119,.06)}.lgtbl td.ed{color:#be185d;font-weight:800}.lgempty{color:var(--muted);padding:18px!important;cursor:default}',
    '.lglegend{display:flex;flex-wrap:wrap;gap:12px;font-size:12.5px;color:#475569;margin-top:8px}.lglegend i{display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:4px;vertical-align:-2px;border:1px solid #e2e8f0}.lglegend i.red{background:#dc2626}',
    '.lgf{display:flex;flex-direction:column;gap:5px;margin-top:10px;min-width:0}.lgf>span{font-weight:700;font-size:14px;color:#334155}.lgf>span small{font-weight:400;color:var(--muted)}',
    '.lgf input,.lgf select{width:100%;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;font:inherit;font-size:16px;background:#fff;color:var(--ink);min-height:44px}.lgbad{border-color:#dc2626!important;background:#fef2f2!important}.req{color:#dc2626}',
    '.lg2,.lg3{display:grid;gap:0 12px}.lg2{grid-template-columns:repeat(2,minmax(0,1fr))}.lg3{grid-template-columns:repeat(3,minmax(0,1fr))}',
    '.lgseg{display:flex;flex-wrap:wrap;gap:6px}.lgsg{position:relative;display:inline-flex;align-items:center;min-height:44px;border:1.5px solid var(--line);border-radius:10px;padding:0 14px;cursor:pointer;font-size:15px;background:#fff;color:#334155;font-weight:700}',
    '.lgsg input{position:absolute;opacity:0;pointer-events:none}.lgsg.on{background:var(--s);border-color:var(--s);color:#fff}.lgsg:focus-within{outline:2px solid var(--s);outline-offset:2px}',
    '.lgck{display:flex;gap:8px;align-items:flex-start;margin-top:10px;font-size:14px;color:#334155}.lgck input{width:20px;height:20px;flex:none;margin-top:2px}',
    '.lgchips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.lgpk{min-height:40px;border:1.5px solid var(--line);border-radius:99px;background:#fff;padding:0 14px;font:inherit;font-size:14px;cursor:pointer;color:#334155}.lgpk.on{background:#db2777;border-color:#db2777;color:#fff;font-weight:700}',
    '.lgpo{flex:1;min-width:140px;min-height:40px;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;font-size:16px}',
    '.lgprev{margin-top:12px;background:#f8fafc;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:15px}.lgprev:empty{display:none}.lgprev b{font-size:18px}.lgwarn{color:#c2410c;font-size:13.5px;margin-top:4px;font-weight:700}',
    '.lgwbox{background:#fff7ed;border:1px solid #fdba74;color:#7c2d12;border-radius:12px;padding:10px 12px;font-size:14px;margin-top:8px}',
    '.lgdrop{display:flex;flex-direction:column;gap:8px}.lgpickf{display:flex;align-items:center;justify-content:center;min-height:64px;border:2px dashed #f9a8d4;border-radius:14px;background:#fdf2f8;color:#9d174d;font-weight:700;cursor:pointer;text-align:center;padding:8px}.lgpickf input{position:absolute;opacity:0;width:1px;height:1px}.lgpickf span{display:inline-flex;gap:8px;align-items:center}',
    '.lgimp{margin-top:12px}.lgimph{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px}.lgimph span{color:#475569}.lgtw2{max-height:320px;margin-top:8px}.lgbadt{color:#c2410c}',
    '.lgdl{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 0;border-top:1px solid var(--line)}.lgdl small{display:block;color:var(--muted);font-size:12.5px}.lgdlb{display:flex;gap:6px}.lgdlb .btn{width:auto;min-height:44px}',
    '.lggr td{background:#fdf2f8;color:#9d174d;font-weight:800}.lgdlg{font-weight:800;color:#9d174d;margin-top:12px;padding:6px 0;border-top:2px solid #f9a8d4}.lgh3s{font-size:13px;font-weight:400;color:var(--muted)}.lgcg{max-width:220px}',
    '.lgta{width:100%;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;font:inherit;font-size:16px;resize:vertical}.lgemptyg{display:flex;flex-direction:column;gap:6px;border-left:6px solid #db2777}.lgemptyg b{font-size:16px}.lgemptyg span{color:#475569;font-size:14px}',
    '.lgcatrow{display:flex;gap:8px;align-items:center;margin-top:6px}.lgcatrow input{flex:1;min-height:44px;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;font-size:16px}',
    '.lgwait{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:3000;display:grid;place-items:center;padding:16px}.lgwait>div{background:#fff;border-radius:16px;padding:20px 24px;display:flex;flex-direction:column;gap:6px;align-items:center;text-align:center;max-width:360px;box-shadow:0 10px 30px rgba(0,0,0,.25)}.lgwait b{font-size:16px}.lgwait small{color:var(--muted)}',
    '.lgpdfhost{position:fixed;left:-10000px;top:0;background:#fff}.lgpdfpg{background:#fff;color:#000;padding:0}',
    '.lgpt{border-collapse:collapse;table-layout:fixed}.lgpt td{border:1px solid #000;text-align:center;vertical-align:middle;font-weight:700;padding:0 1px;white-space:nowrap;overflow:hidden;line-height:1.05}',
    '.lgpt td.nb{border:0}.lgpt td.box{border:1px solid #000}.lgpt td.t5{text-align:left;border:0;border-bottom:1px solid #000;padding-left:2px}.lgpt td.pgno{font-size:11px;font-weight:400;color:#475569;text-align:right}',
    '.lgpt tr.hd td{background:#FFD966}.lgpt tr.hd td.bl{background:#FFE699;color:#f00}.lgpt tr.hd td.hn{background:#fff;border-top:0;border-right:0;border-bottom:0}',
    '.lgban{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#fef2f2;border:1.5px solid #fca5a5;border-left:6px solid #dc2626;border-radius:14px;padding:10px 14px;margin:0 0 12px;font:inherit;color:#7f1d1d;min-height:56px}button.lgban{cursor:pointer}button.lgban:hover{background:#fee2e2}.lgban .lgbi{color:#dc2626;flex:none;display:flex}.lgban span{display:flex;flex-direction:column;min-width:0}.lgban b{font-size:16px}.lgban small{font-size:13.5px;color:#991b1b}.lgban em{margin-left:auto;font-style:normal;font-weight:800;color:#b91c1c;white-space:nowrap}',
    '.lgiban{display:block;width:100%;text-align:left;border-radius:12px;padding:10px 14px;font:inherit;font-weight:700;font-size:15px;margin-bottom:4px}.lgiban.zero{background:#fee2e2;color:#991b1b;border:1.5px solid #fca5a5}.lgiban.low{background:#ffedd5;color:#9a3412;border:1.5px solid #fdba74}.lgiban.none{background:#f8fafc;color:#475569;border:1.5px dashed #cbd5e1;cursor:pointer;font-weight:600;min-height:44px}',
    '.lghead>.lgiban{order:3;flex:1 1 100%}.lgsel{min-height:44px;border:1.5px solid var(--line);border-radius:12px;padding:0 10px;font:inherit;font-size:15px;background:#fff;max-width:100%}',
    '.lgnomin{display:block;width:100%;text-align:left;background:#fffbeb;border:1px solid #fcd34d;color:#78350f;border-radius:12px;padding:10px 14px;font:inherit;font-size:14px;margin-bottom:10px;cursor:pointer;min-height:44px}',
    '.lgrh{display:flex;align-items:center;gap:12px;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:8px}.lgrl{height:46px;width:auto}.lgrh>div{display:flex;flex-direction:column;flex:1;min-width:0}.lgrh>div b{font-size:18px}.lgrh>div span{font-size:13.5px;color:#475569}.lgrh>small{color:#475569;font-size:13px;white-space:nowrap}',
    '.lgrs{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:14.5px;margin-bottom:8px}.lgrs .lowc{color:#c2410c}',
    '.lgrtw{max-height:none}.lgrt{border-collapse:collapse;width:100%;min-width:640px;font-size:14.5px}.lgrt th,.lgrt td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}.lgrt th{background:#f1f5f9;font-weight:800;white-space:nowrap}.lgrt td.n{text-align:right;white-space:nowrap}.lgrt td.b{font-weight:800}.lgrt td.nm{min-width:200px}.lgrt tr.lgrc td{background:#fdf2f8;color:#9d174d;font-weight:800}.lgrt tr.k-zero td.b.neg{color:#dc2626}.lgrt tr[data-item]{cursor:pointer}.lgrt tr[data-item]:hover td{background:#f8fafc}',
    '.lgrn{font-size:12.5px;color:#475569;margin-top:6px}.lgrok{padding:16px 0}.lgsign{display:flex;justify-content:space-around;gap:20px;margin-top:28px;font-size:14px;line-height:2.2;text-align:center}',
    '.lgfill{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#f8fafc;border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin-bottom:10px;font-size:14px;color:#334155}.lgfill input{width:110px;min-height:44px;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;font-size:16px}',
    '.lgmc{font-weight:800;color:#9d174d;padding:12px 0 6px;border-bottom:2px solid #f9a8d4}.lgmc:first-child{padding-top:0}',
    '.lgmr{display:grid;grid-template-columns:minmax(0,1fr) auto 150px;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}.lgmn{display:flex;flex-direction:column;min-width:0}.lgmn>b{font-size:15px}.lgmn small{color:#475569;font-size:13px}',
    '.lgmi{display:flex;align-items:center;gap:6px;font-size:13px;color:#475569}.lgmi input{width:110px;min-height:44px;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;font-size:16px;text-align:right}.lgmi input:focus{border-color:#db2777;outline:0}.lgmi em{font-style:normal;min-width:36px}.lgms{text-align:right}',
    '.lgsave{position:sticky;bottom:0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end;background:#fff;border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin-top:10px;box-shadow:0 -4px 16px rgba(15,23,42,.08);z-index:5}.lgsave.on{border-color:#db2777;background:#fdf2f8}.lgsave>span{margin-right:auto;font-size:14.5px}.lgsave .btn{min-height:44px}',
    '#lgPrt{display:none}.lgminfo{background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;border-radius:12px;padding:10px 14px;font-size:14px;margin-bottom:10px}',
    '@media print{@page{size:A4 portrait;margin:12mm}body.lgprint>*:not(#lgPrt){display:none!important}body.lgprint #lgPrt{display:block!important;font-family:Sarabun,sans-serif;color:#000}#lgPrt .lgrt{min-width:0;font-size:12.5px}#lgPrt .lgrt thead{display:table-header-group}#lgPrt .lgrt tr{break-inside:avoid}#lgPrt .lgrt th{background:#e5e7eb!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}#lgPrt .lgrt tr.lgrc td,#lgPrt .lgtag{-webkit-print-color-adjust:exact;print-color-adjust:exact}#lgPrt .lgtw{overflow:visible}#lgPrt .lgsign{break-inside:avoid}}',
    '@media (max-width:760px){.lgsave>span{flex:1 1 100%}.lgsave .btn{flex:1 1 auto}.lgmr{grid-template-columns:minmax(0,1fr) auto}.lgmn{grid-column:1/-1}.lgms{text-align:left}.lgrh{flex-wrap:wrap}.lgrh>small{width:100%}.lgsel{flex:1 1 100%}.lgsign{flex-direction:column;gap:6px}.lg2,.lg3{grid-template-columns:minmax(0,1fr)}.lgrin{width:100%}.lgrin input{flex:1;min-width:0;max-width:none}.lgcards{grid-template-columns:minmax(0,1fr)}.lgacts .btn{flex:1 1 auto}}'
  ].join('\n');
  document.head.appendChild(css);
})();
