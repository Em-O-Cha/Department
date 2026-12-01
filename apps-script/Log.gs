// ==================== ฝ่ายขนส่งและคลัง (LOG) — สต๊อกการ์ด (ผู้ใช้ขอ 1/12/69) ====================
// หน้าเว็บ: Department/logistics.js (window.LOGM) · ข้อมูลอยู่ใน Google Sheet ของฝ่าย (ตั้งลิงก์ในหน้าผู้ดูแล)
// แบบฟอร์ม FM-WH-01-01 Rev.00 "STOCK CARD" (ไฟล์ Excel ของคลัง 4 ไฟล์ = 4 หมวด, 1 ชีต = 1 รายการ)
//  - log_items = รายการ 1 แถว (หมวด · ชื่อแท็บในไฟล์ · ข้อความ "รายการ …" แถว 5 · หน่วยแถว 7 · ความกว้างคอลัมน์ของชีตเดิม)
//  - log_moves = 1 แถวของสต๊อกการ์ด เก็บค่าช่อง A–H ตามไฟล์ทุกตัวอักษร (สูตร "=D8-C9" / "=B8" / "=A8" เก็บเป็นข้อความ)
//    + แถวที่ (row) ตามไฟล์ → สูตรที่อ้างแถวอื่นยังถูกต้องเมื่อโหลด Excel กลับออกไป · fill = สีพื้นแถว (FFC000 = รับเข้า)
//  - ยอดคงเหลือ = คำนวณสูตรช่อง D แบบเดียวกับ Excel (logEval_) ไม่เก็บซ้ำในชีต

var LOG_TABLES_ = {
  log_items: { tab: 'รายการสต๊อกการ์ด', cols: [
    ['id', 'รหัส'], ['cat', 'หมวด'], ['name', 'ชื่อรายการ'], ['title', 'ข้อความแถว 5 (รายการ …)'], ['sheet', 'ชื่อแท็บในไฟล์ Excel'],
    ['u1', 'หน่วย รับเข้า'], ['u2', 'หน่วย จ่ายออก'], ['u3', 'หน่วย คงเหลือ'], ['colw', 'ความกว้างคอลัมน์ (A–H)'],
    ['sort', 'ลำดับ'], ['minStock', 'ยอดขั้นต่ำ (เตือน)'], ['note', 'หมายเหตุ'], ['active', 'ใช้งาน'],
    ['createdAt', 'สร้างเมื่อ'], ['updatedAt', 'แก้ไขล่าสุด']] },
  log_moves: { tab: 'สต๊อกการ์ด รับ-จ่าย', cols: [
    ['id', 'รหัส'], ['itemId', 'รหัสรายการ'], ['row', 'แถวที่ (ในสต๊อกการ์ด)'],
    ['a', 'วัน/เดือน/ปี (A)'], ['b', 'รับเข้า (B)'], ['c', 'จ่ายออก (C)'], ['d', 'คงเหลือ (D)'], ['e', 'Lot. ที่ (E)'],
    ['f', 'ผู้เบิก (F)'], ['g', 'ผู้จ่าย (G)'], ['h', 'หมายเหตุ (H)'], ['fill', 'สีพื้นแถว'], ['bRed', 'ตัวอักษรรับเข้าสีแดง'], ['st', 'รูปแบบช่องที่ต่างจากปกติ'],
    ['by', 'บันทึกโดย'], ['createdAt', 'สร้างเมื่อ'], ['updatedAt', 'แก้ไขล่าสุด']] },
  log_settings: { tab: 'ตั้งค่าคลัง', cols: [['id', 'รายการ'], ['value', 'ค่า']] }
};
var LOG_SETTINGS_DEFAULT_ = {
  formCode: 'FM-WH-01-01 Rev.00 วันที่ประกาศใช้ : 01/10/2024',
  // 4 ไฟล์ของคลัง = 4 หมวด ในกลุ่ม "Package ภายในประเทศ" (ผู้ใช้ขอ 1/12/69) · แก้ชื่อ / กลุ่มได้ในหน้าตั้งค่า
  cats: JSON.stringify([
    { id: 'c1', name: '1. Stock บรรจุภัณฑ์ (ม้วนฟิล์ม / ซอง / ถ้วย / ฝา / ถุง)', group: 'Package ภายในประเทศ' },
    { id: 'c2', name: '2. Stock ซองซีล / ถาด / ถุงแก้ว / Shrink', group: 'Package ภายในประเทศ' },
    { id: 'c3', name: '3. Stock กล่องลูกฟูก', group: 'Package ภายในประเทศ' },
    { id: 'c4', name: '4. Stock วัสดุสิ้นเปลือง (เทป / หมึก / สติ๊กเกอร์)', group: 'Package ภายในประเทศ' }]),
  // กลุ่ม = เมนูใหญ่ (ผู้ใช้ขอ 1/12/69: เพิ่ม Package ต่างประเทศ) — กลุ่มที่ยังไม่มีหมวดก็แสดงในเมนู
  groups: JSON.stringify(['Package ภายในประเทศ', 'Package ต่างประเทศ']),
  reqNames: '', issNames: ''
};
var LOG_COLW_DEFAULT_ = [12.43, 9.14, 9.14, 12.43, 12.43, 11.29, 11.29, 18.29];
var LOG_CELLS_ = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

// ---------- พื้นฐาน ----------
function requireLog_(token) {
  var dept = requireDept_(token);
  if (DEPT_MODULES_[dept.key] !== 'logistics') throw new Error('แผนกนี้ไม่มีระบบสต๊อกการ์ด');
  return dept;
}
function logRegister_() {
  Object.keys(LOG_TABLES_).forEach(function (k) { PUR_TABLES_[k] = LOG_TABLES_[k]; });
  ['sort', 'minStock', 'row'].forEach(function (k) { PUR_NUM_KEYS_[k] = 1; });
}
function logBook_(dept) { logRegister_(); return purBook_(dept); }
function logReadBook_(dept) { return deptReadBook_(dept, logBook_, logRegister_); }
function logText_(v, max) { return String(v == null ? '' : v).replace(/\r/g, '').slice(0, max || 300); }
function logSettings_(ss) {
  var s = {};
  Object.keys(LOG_SETTINGS_DEFAULT_).forEach(function (k) { s[k] = LOG_SETTINGS_DEFAULT_[k]; });
  purRead_(ss, 'log_settings').forEach(function (x) { if (x.id && LOG_SETTINGS_DEFAULT_.hasOwnProperty(x.id) && String(x.value) !== '') s[x.id] = String(x.value); });
  return s;
}
function logCats_(s) {
  var a; try { a = JSON.parse(s.cats || '[]'); } catch (e) { a = []; }
  if (!Array.isArray(a) || !a.length) a = JSON.parse(LOG_SETTINGS_DEFAULT_.cats);
  return a.map(function (c) { return { id: c.id, name: c.name, group: c.group || 'Package ภายในประเทศ' }; });
}
// ค่าช่องจากชีต → ตัวเลขถ้าเป็นตัวเลขล้วน (ชีตเก็บเป็นข้อความเพื่อไม่ให้แปลงเอง)
function logCellVal_(v) {
  if (typeof v === 'number') return v;
  var s = String(v == null ? '' : v);
  return /^-?\d+(\.\d+)?$/.test(s.trim()) && s.trim() === s ? Number(s) : s;
}
function logMoveOut_(m) {
  var o = { id: m.id, itemId: m.itemId, row: Number(m.row) || 0, fill: String(m.fill || ''), st: String(m.st || ''), bRed: String(m.bRed || '') === '1' ? 1 : 0, by: m.by || '', createdAt: m.createdAt || '', updatedAt: m.updatedAt || '' };
  LOG_CELLS_.forEach(function (k) { o[k] = logCellVal_(m[k]); });
  return o;
}
function logItemOut_(it) {
  var w; try { w = JSON.parse(it.colw || '[]'); } catch (e) { w = []; }
  return { id: it.id, cat: it.cat, name: it.name, title: it.title || ('รายการ ' + it.name), sheet: it.sheet || '', u1: it.u1 || 'หน่วย', u2: it.u2 || 'หน่วย', u3: it.u3 || 'หน่วย',
    colw: Array.isArray(w) && w.length === 8 ? w : LOG_COLW_DEFAULT_.slice(), sort: Number(it.sort) || 0, minStock: it.minStock === '' ? '' : Number(it.minStock),
    note: it.note || '', active: String(it.active) !== '0', createdAt: it.createdAt || '', updatedAt: it.updatedAt || '' };
}

// ---------- คำนวณสูตรแบบ Excel (เฉพาะ + - * / วงเล็บ ตัวเลข และอ้างช่อง A–H ของการ์ดเดียวกัน) ----------
// rows = { แถว: {a..h} } · คืน { แถว: ค่าช่อง D } และค่าช่อง E (Lot) ที่คำนวณแล้ว
function logEval_(moves) {
  var byRow = {}, memo = {}, busy = {};
  moves.forEach(function (m) { byRow[m.row] = m; });
  function cell(col, r) {
    var key = col + r;
    if (memo.hasOwnProperty(key)) return memo[key];
    var m = byRow[r], raw = m ? m[col.toLowerCase()] : '';
    var v = raw;
    if (typeof raw === 'string' && raw.charAt(0) === '=') {
      if (busy[key]) return 0;   // อ้างวนกลับ (ไม่ควรเกิด)
      busy[key] = 1;
      try { v = calc(raw.slice(1)); } catch (e) { v = '#ERR'; }
      busy[key] = 0;
    }
    memo[key] = v;
    return v;
  }
  function num(v) { if (typeof v === 'number') return v; var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; }
  function calc(src) {
    var s = src.replace(/\s+/g, ''), i = 0;
    var single = /^([A-H])(\d+)$/i.exec(s);
    if (single) return cell(single[1].toUpperCase(), +single[2]);   // =A8 → ค่าตามช่องนั้น (ข้อความก็ได้)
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
    var out = expr();
    return Math.round(out * 1e6) / 1e6;
  }
  var bal = {}, lot = {};
  moves.forEach(function (m) { bal[m.row] = cell('D', m.row); lot[m.row] = cell('E', m.row); });
  return { bal: bal, lot: lot };
}
// วัน/เดือน/ปี ในการ์ด (เช่น 02.02.26 = ค.ศ. 2026) → yyyy-MM-dd
function logIso_(a) {
  var m = /^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})$/.exec(String(a == null ? '' : a).trim());
  if (!m) return '';
  var d = +m[1], mo = +m[2], y = +m[3];
  if (y < 100) y = y >= 50 ? 2500 + y - 543 : 2000 + y;   // 2 หลัก: 26 = ค.ศ. 2026 · บางแถวพิมพ์ปี พ.ศ. เช่น 69 = 2569 = 2026
  if (y > 2400) y -= 543;
  if (!d || !mo || mo > 12 || d > 31) return '';
  return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
}
// สรุปของแต่ละรายการ: ยอดคงเหลือล่าสุด (ช่อง D ของแถวสุดท้ายที่มีค่า) · วันที่เคลื่อนไหวล่าสุด
function logItemStats_(moves) {
  var ev = logEval_(moves), last = null, lastDate = '', cnt = 0, today = purToday_();
  moves.slice().sort(function (x, y) { return x.row - y.row; }).forEach(function (m) {
    var d = ev.bal[m.row];
    if (m.d !== '' && m.d != null && typeof d === 'number') last = d;
    var iso = logIso_(m.a); if (iso > lastDate && iso <= today) lastDate = iso;   // วันที่พิมพ์ผิดเป็นอนาคตไม่นับ
    if (m.a !== '' || m.b !== '' || m.c !== '') cnt++;
  });
  return { bal: last, lastDate: lastDate, rows: cnt, ev: ev };
}

// ---------- โหลด ----------
function logLoad(token) {
  var dept = requireLog_(token), ss = logReadBook_(dept), s = logSettings_(ss);
  var items = purRead_(ss, 'log_items').map(logItemOut_);
  var moves = purRead_(ss, 'log_moves').map(logMoveOut_);
  var by = {};
  moves.forEach(function (m) { (by[m.itemId] = by[m.itemId] || []).push(m); });
  items.forEach(function (it) { var st = logItemStats_(by[it.id] || []); it.bal = st.bal; it.lastDate = st.lastDate; it.rows = st.rows; });
  return { today: purToday_(), settings: s, cats: logCats_(s), items: items, moves: moves };
}
// ข้อมูลย่อสำหรับ Dashboard ผู้บริหาร (ใช้ตัววาดเดียวกับหน้าฝ่าย LOGM.dashHtml)
function logDashData_(dept) {
  var d = logLoad_(dept);
  d.kind = 'logistics';
  return d;
}
function logLoad_(dept) {
  var ss = logReadBook_(dept), s = logSettings_(ss);
  var items = purRead_(ss, 'log_items').map(logItemOut_), moves = purRead_(ss, 'log_moves').map(logMoveOut_), by = {};
  moves.forEach(function (m) { (by[m.itemId] = by[m.itemId] || []).push(m); });
  var slim = [];
  items.forEach(function (it) {
    var list = by[it.id] || [], st = logItemStats_(list);
    it.bal = st.bal; it.lastDate = st.lastDate; it.rows = st.rows; delete it.colw;
    list.forEach(function (m) { slim.push({ itemId: m.itemId, a: m.a, b: m.b, c: m.c }); });
  });
  return { today: purToday_(), settings: { formCode: s.formCode, groups: s.groups }, cats: logCats_(s), items: items, moves: slim };
}

// ---------- รายการ ----------
function logSaveItem(token, it) {
  var dept = requireLog_(token);
  it = it || {};
  var name = purClean_(it.name, 120);
  if (!name) throw new Error('กรุณาใส่ชื่อรายการ');
  return purLocked_(function () {
    var ss = logBook_(dept), list = purRead_(ss, 'log_items');
    var old = it.id ? list.filter(function (x) { return x.id === it.id; })[0] : null;
    if (it.id && !old) throw new Error('ไม่พบรายการนี้ (อาจถูกลบไปแล้ว)');
    var cat = purClean_(it.cat, 20) || 'c1';
    if (list.some(function (x) { return x.id !== it.id && x.cat === cat && purClean_(x.name, 120) === name; })) throw new Error('มีรายการชื่อนี้ในหมวดนี้แล้ว');
    var oldName = old ? purClean_(old.name, 120) : '';
    var o = old || { id: purId_('LI'), createdAt: purNow_(), sort: list.length + 1, active: '1', colw: JSON.stringify(LOG_COLW_DEFAULT_) };
    o.cat = cat; o.name = name;
    o.title = purClean_(it.title, 200) || (old && oldName === name && o.title ? o.title : 'รายการ ' + name);
    // ชื่อแท็บใน Excel = ชื่อรายการ (ผู้ใช้ขอ 1/12/69: ไม่ต้องกรอกเอง) · รายการที่นำเข้าและยังไม่เปลี่ยนชื่อ คงชื่อแท็บเดิมจากไฟล์
    o.sheet = old && oldName === name && o.sheet ? o.sheet : name.replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31);
    o.u1 = purClean_(it.u1, 30) || o.u1 || 'หน่วย'; o.u2 = purClean_(it.u2, 30) || o.u2 || 'หน่วย'; o.u3 = purClean_(it.u3, 30) || o.u3 || 'หน่วย';
    o.minStock = it.minStock === '' || it.minStock == null ? '' : Math.max(0, Number(it.minStock) || 0);
    o.note = purClean_(it.note, 500);
    o.updatedAt = purNow_();
    purWrite_(ss, 'log_items', o);
    purLogWrite_(ss, old ? 'แก้รายการสต๊อกการ์ด' : 'เพิ่มรายการสต๊อกการ์ด', 'log_items', o.id, name);
    return { ok: true, item: logItemOut_(purRead_(ss, 'log_items').filter(function (x) { return x.id === o.id; })[0]) };
  });
}
// ตั้งยอดขั้นต่ำหลายรายการพร้อมกัน (หน้า "ตั้งยอดขั้นต่ำ (Minimum)", ผู้ใช้ขอ 1/12/69) · list = [{id, minStock ('' = ไม่เตือน)}]
function logSaveMins(token, list) {
  var dept = requireLog_(token);
  list = Array.isArray(list) ? list.slice(0, 2000) : [];
  if (!list.length) throw new Error('ยังไม่มีรายการที่เปลี่ยน');
  var want = {};
  list.forEach(function (x) {
    if (!x || !x.id) return;
    var v = x.minStock;
    if (v === '' || v == null) { want[x.id] = ''; return; }
    v = Number(v);
    if (!isFinite(v) || v < 0) throw new Error('ยอดขั้นต่ำต้องเป็นตัวเลข 0 ขึ้นไป');
    want[x.id] = v;
  });
  return purLocked_(function () {
    var ss = logBook_(dept), items = purRead_(ss, 'log_items'), n = 0, now = purNow_();
    items.forEach(function (it) {
      if (!(it.id in want)) return;
      var old = it.minStock === '' || it.minStock == null ? '' : Number(it.minStock);
      if (old === want[it.id]) return;
      it.minStock = want[it.id]; it.updatedAt = now; n++;
    });
    if (n) {
      logRewrite_(ss, 'log_items', items.map(function (x) { var o = {}; Object.keys(x).forEach(function (k) { if (k !== '_row') o[k] = x[k]; }); return o; }));
      purLogWrite_(ss, 'ตั้งยอดขั้นต่ำ', 'log_items', '', n + ' รายการ');
    }
    return { ok: true, saved: n, items: purRead_(ss, 'log_items').map(logItemOut_) };
  });
}
function logDeleteItem(token, id) {
  var dept = requireLog_(token);
  return purLocked_(function () {
    var ss = logBook_(dept), it = purRead_(ss, 'log_items').filter(function (x) { return x.id === id; })[0];
    if (!it) throw new Error('ไม่พบรายการนี้');
    var moves = purRead_(ss, 'log_moves'), keep = moves.filter(function (m) { return m.itemId !== id; });
    if (keep.length !== moves.length) logRewrite_(ss, 'log_moves', keep);
    purSheet_(ss, 'log_items').deleteRow(it._row);
    purLogWrite_(ss, 'ลบรายการสต๊อกการ์ด', 'log_items', id, it.name + ' (' + (moves.length - keep.length) + ' แถว)');
    return { ok: true };
  });
}
// เขียนทั้งแท็บใหม่ทีเดียว (นำเข้า / ลบหลายแถว) — ต้องถือ lock อยู่แล้ว
function logRewrite_(ss, name, list) {
  var sh = purSheet_(ss, name), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, head.length).clearContent();
  if (!list.length) return;
  var rows = list.map(function (o) { return purRowValues_(sh, name, o, head); });
  sh.getRange(2, 1, rows.length, head.length).setValues(rows);
  if (sh.getLastRow() > rows.length + 1) { try { sh.deleteRows(rows.length + 2, sh.getLastRow() - rows.length - 1); } catch (e) {} }
}
function logRaw_(v, max) {
  if (typeof v === 'number') return isFinite(v) ? String(v) : '';
  return logText_(v, max || 200);
}

// ---------- แถวในสต๊อกการ์ด (รับเข้า / จ่ายออก / นับสต๊อก) ----------
// mv = { id?, itemId, a, b, c, e, f, g, h, mode: 'in'|'out'|'count'|'reset', d? }
// แถวใหม่: ต่อท้ายการ์ด (แถวถัดจากแถวสุดท้าย) · สูตรช่อง D แบบเดียวกับไฟล์เดิม:
//   รับเข้า =D<ก่อนหน้า>+B<แถว> (แถวแรก =B<แถว>) · จ่ายออก =D<ก่อนหน้า>-C<แถว> · เริ่มยอดใหม่ =B<แถว> · นับสต๊อก = ตัวเลขที่นับได้
function logSaveMove(token, mv) {
  var dept = requireLog_(token);
  mv = mv || {};
  return purLocked_(function () {
    var ss = logBook_(dept);
    var it = purRead_(ss, 'log_items').filter(function (x) { return x.id === mv.itemId; })[0];
    if (!it) throw new Error('ไม่พบรายการนี้ (อาจถูกลบไปแล้ว)');
    var all = purRead_(ss, 'log_moves'), mine = all.filter(function (m) { return m.itemId === it.id; }).map(function (m) { var o = logMoveOut_(m); o._row = m._row; return o; });
    var old = mv.id ? mine.filter(function (m) { return m.id === mv.id; })[0] : null;
    if (mv.id && !old) throw new Error('ไม่พบแถวนี้ (อาจถูกลบไปแล้ว)');
    // แถวใหม่ = ถัดจากแถวสุดท้ายที่มีข้อมูล · ถ้าแถวนั้นเป็นแถวว่างที่ระบายสีไว้ในไฟล์เดิม → ใช้แถวนั้น (ไม่เว้นช่องว่าง)
    var hasVal = function (m) { return LOG_CELLS_.some(function (k) { return m[k] !== '' && m[k] != null; }); };
    if (!old) {
      var lastV = mine.filter(hasVal).reduce(function (mx, m) { return Math.max(mx, m.row); }, 7);
      var slot = mine.filter(function (m) { return m.row === lastV + 1 && !hasVal(m); })[0];
      if (slot) { old = slot; old._blank = true; }
    }
    var mode = mv.mode;
    var b = purNum_(mv.b), c = purNum_(mv.c);
    if (mode === 'in' || mode === 'reset') { if (!(b > 0)) throw new Error('กรุณาใส่จำนวนรับเข้า'); c = ''; }
    else if (mode === 'out') { if (!(c > 0)) throw new Error('กรุณาใส่จำนวนจ่ายออก'); b = ''; }
    else if (mode === 'count') { if (purNum_(mv.d) === '') throw new Error('กรุณาใส่ยอดที่นับได้'); b = ''; c = ''; }
    else if (mode !== 'raw') throw new Error('เลือกประเภทแถว');
    var a = purClean_(mv.a, 20);
    if (mode !== 'raw' && !a) throw new Error('กรุณาใส่วันที่');
    var o = old ? JSON.parse(JSON.stringify(old)) : { id: purId_('LM'), itemId: it.id, createdAt: purNow_() };
    var rows = mine.map(function (m) { return m.row; });
    var r = old ? old.row : (mine.filter(hasVal).reduce(function (mx, m) { return Math.max(mx, m.row); }, 7) + 1);
    o.row = r;
    // แถวก่อนหน้าที่มีค่าในช่อง D (ใช้ต่อสูตร)
    var prev = mine.filter(function (m) { return m.row < r && m.d !== '' && m.d != null; }).sort(function (x, y) { return y.row - x.row; })[0];
    if (old && !old._blank && typeof old.d === 'string') { var ref = /^=D(\d+)/i.exec(old.d); if (ref) prev = { row: +ref[1] }; }
    o.a = a; o.b = b === '' ? '' : String(b); o.c = c === '' ? '' : String(c);
    if (mode === 'in') o.d = prev ? '=D' + prev.row + '+B' + r : '=B' + r;
    else if (mode === 'out') o.d = prev ? '=D' + prev.row + '-C' + r : '=0-C' + r;
    else if (mode === 'reset') o.d = '=B' + r;
    else if (mode === 'count') { o.d = String(purNum_(mv.d)); o.b = 'Stockล่าสุด'; }
    else { o.b = logRaw_(mv.b); o.c = logRaw_(mv.c); o.d = logRaw_(mv.d); }
    // Lot: รับเข้า = วันที่รับ (สูตร =A<แถว> แบบไฟล์เดิม) · จ่ายออก = Lot ที่เลือก
    if (mode === 'in' || mode === 'reset') o.e = mv.e === '=A' || mv.e == null || mv.e === '' ? '=A' + r : logText_(mv.e, 40);
    else o.e = logText_(mv.e, 40);
    o.f = purClean_(mv.f, 60); o.g = purClean_(mv.g, 60); o.h = purClean_(mv.h, 200);
    o.fill = mode === 'in' || mode === 'reset' ? 'FFC000' : (old && !old._blank ? old.fill : '');
    if (old && old._blank) { o.st = ''; delete o._blank; o.createdAt = purNow_(); }
    if (mode === 'out' && old && old.fill === 'FFC000') o.fill = '';
    o.bRed = mode === 'count' ? '1' : '';
    o.by = purClean_(mv.by, 60) || o.by || '';
    o.updatedAt = purNow_();
    if (old) o._row = old._row;
    purWrite_(ss, 'log_moves', o);
    it.updatedAt = purNow_(); purWrite_(ss, 'log_items', it);
    purLogWrite_(ss, (old && !old._blank ? 'แก้แถว' : 'เพิ่มแถว') + ' ' + ({ in: 'รับเข้า', out: 'จ่ายออก', reset: 'รับเข้า (เริ่มยอดใหม่)', count: 'นับสต๊อก', raw: 'แก้ไขช่อง' }[mode]), 'log_moves', o.id,
      it.name + ' · แถว ' + r + ' · ' + a + (b !== '' ? ' รับ ' + b : '') + (c !== '' ? ' จ่าย ' + c : '') + (mode === 'count' ? ' นับได้ ' + o.d : ''));
    return logItemReply_(ss, it.id);
  });
}
// ลบแถว: สูตรของแถวอื่นที่อ้าง D<แถวที่ลบ> → อ้างแถวที่แถวนั้นอ้างอยู่ (ยอดต่อกันเหมือนเดิม)
function logDeleteMove(token, id) {
  var dept = requireLog_(token);
  return purLocked_(function () {
    var ss = logBook_(dept), all = purRead_(ss, 'log_moves'), row = all.filter(function (m) { return m.id === id; })[0];
    if (!row) throw new Error('ไม่พบแถวนี้ (อาจถูกลบไปแล้ว)');
    var r = Number(row.row), d = String(row.d || ''), ref = /^=D(\d+)/i.exec(d);
    var to = ref ? 'D' + ref[1] : null;
    var mine = all.filter(function (m) { return m.itemId === row.itemId && m.id !== id; });
    mine.forEach(function (m) {
      var re = new RegExp('D' + r + '(?!\\d)', 'gi');
      if (typeof m.d === 'string' && m.d.charAt(0) === '=' && re.test(m.d)) {
        m.d = to ? m.d.replace(new RegExp('D' + r + '(?!\\d)', 'gi'), to) : m.d.replace(new RegExp('D' + r + '(?!\\d)([+-])', 'i'), '0$1');
        m.updatedAt = purNow_();
        purWrite_(ss, 'log_moves', m);
      }
    });
    purSheet_(ss, 'log_moves').deleteRow(row._row);
    purLogWrite_(ss, 'ลบแถวสต๊อกการ์ด', 'log_moves', id, 'แถว ' + r + ' · ' + row.a + ' รับ ' + row.b + ' จ่าย ' + row.c);
    return logItemReply_(ss, row.itemId);
  });
}
function logItemReply_(ss, itemId) {
  var it = purRead_(ss, 'log_items').filter(function (x) { return x.id === itemId; })[0];
  var moves = purRead_(ss, 'log_moves').filter(function (m) { return m.itemId === itemId; }).map(logMoveOut_);
  var o = logItemOut_(it), st = logItemStats_(moves);
  o.bal = st.bal; o.lastDate = st.lastDate; o.rows = st.rows;
  return { ok: true, item: o, moves: moves };
}

// ---------- นำเข้าไฟล์ Excel เดิม (1 ไฟล์ = 1 หมวด) ----------
// data = { cat, items: [{ name, title, sheet, u1, u2, u3, colw, rows: [{row, a..h, fill, bRed}] }] }
// รายการชื่อเดียวกันในหมวดเดียวกัน = แทนที่แถวเดิมทั้งการ์ด (รหัสรายการเดิมคงไว้)
function logImport(token, data) {
  var dept = requireLog_(token);
  data = data || {};
  var cat = purClean_(data.cat, 20) || 'c1', inItems = Array.isArray(data.items) ? data.items.slice(0, 200) : [];
  if (!inItems.length) throw new Error('ไม่พบรายการในไฟล์');
  return purLocked_(function () {
    var ss = logBook_(dept), items = purRead_(ss, 'log_items'), moves = purRead_(ss, 'log_moves');
    var now = purNow_(), added = 0, replaced = 0, nRows = 0, replacedIds = {};
    var sort = items.reduce(function (mx, x) { return Math.max(mx, Number(x.sort) || 0); }, 0);
    inItems.forEach(function (src) {
      var name = purClean_(src.name, 120);
      if (!name) return;
      var it = items.filter(function (x) { return x.cat === cat && purClean_(x.name, 120) === name; })[0];
      if (it) { replaced++; replacedIds[it.id] = 1; }
      else { added++; it = { id: purId_('LI'), cat: cat, name: name, createdAt: now, active: '1', sort: ++sort }; items.push(it); }
      it.title = purClean_(src.title, 200) || 'รายการ ' + name;
      it.sheet = purClean_(src.sheet, 31) || name.slice(0, 31);
      it.u1 = purClean_(src.u1, 30) || 'หน่วย'; it.u2 = purClean_(src.u2, 30) || 'หน่วย'; it.u3 = purClean_(src.u3, 30) || 'หน่วย';
      var w = Array.isArray(src.colw) && src.colw.length === 8 ? src.colw.map(function (x) { return Math.round((Number(x) || 9.14) * 100) / 100; }) : LOG_COLW_DEFAULT_;
      it.colw = JSON.stringify(w);
      it.updatedAt = now;
      it._new = (src.rows || []).slice(0, 3000).map(function (r) {
        var o = { id: purId_('LM'), itemId: it.id, row: Math.max(8, Math.round(Number(r.row) || 0)), fill: /^[0-9A-F]{6}$/i.test(r.fill || '') ? String(r.fill).toUpperCase() : '', bRed: r.bRed ? '1' : '', st: String(r.st || '').replace(/[^A-Ha-z0-9=,;\-]/g, '').slice(0, 600), by: 'นำเข้าจากไฟล์ Excel', createdAt: now, updatedAt: now };
        LOG_CELLS_.forEach(function (k) { o[k] = logRaw_(r[k], k === 'h' ? 300 : 120); });
        return o;
      });
      nRows += it._new.length;
    });
    var keep = moves.filter(function (m) { return !replacedIds[m.itemId]; });
    items.forEach(function (it) { if (it._new) { keep = keep.concat(it._new); delete it._new; } });
    logRewrite_(ss, 'log_items', items.map(function (x) { var o = {}; Object.keys(x).forEach(function (k) { if (k !== '_row') o[k] = x[k]; }); return o; }));
    logRewrite_(ss, 'log_moves', keep.map(function (x) { var o = {}; Object.keys(x).forEach(function (k) { if (k !== '_row') o[k] = x[k]; }); return o; }));
    purLogWrite_(ss, 'นำเข้าไฟล์สต๊อกการ์ด', 'log_items', cat, (data.file || '') + ' · เพิ่ม ' + added + ' · แทนที่ ' + replaced + ' รายการ · ' + nRows + ' แถว');
    return { ok: true, added: added, replaced: replaced, rows: nRows };
  });
}

// ---------- ตั้งค่า / ประวัติ ----------
function logSaveSettings(token, s) {
  var dept = requireLog_(token);
  s = s || {};
  return purLocked_(function () {
    var ss = logBook_(dept), cur = purRead_(ss, 'log_settings');
    Object.keys(LOG_SETTINGS_DEFAULT_).forEach(function (k) {
      if (!s.hasOwnProperty(k)) return;
      var v = k === 'groups' ? JSON.stringify((Array.isArray(s.groups) ? s.groups : []).map(function (g) { return purClean_(g, 60); }).filter(function (g, i, a) { return g && a.indexOf(g) === i; }).slice(0, 12))
        : k === 'cats' ? JSON.stringify((Array.isArray(s.cats) ? s.cats : []).slice(0, 40).map(function (c, i) { return { id: purClean_(c.id, 20) || ('c' + (i + 1)), name: purClean_(c.name, 120) || ('หมวด ' + (i + 1)), group: purClean_(c.group, 60) || 'Package ภายในประเทศ' }; }))
        : purClean_(s[k], k === 'formCode' ? 200 : 2000);
      var row = cur.filter(function (x) { return x.id === k; })[0];
      purWrite_(ss, 'log_settings', row ? { _row: row._row, id: k, value: v } : { id: k, value: v });
    });
    purLogWrite_(ss, 'แก้ตั้งค่าคลัง', 'log_settings', '', Object.keys(s).join(', '));
    var st = logSettings_(ss);
    return { ok: true, settings: st, cats: logCats_(st) };
  });
}
function logLog(token) {
  var dept = requireLog_(token), ss = logBook_(dept);
  return purRead_(ss, 'log').slice(-300).reverse();
}
