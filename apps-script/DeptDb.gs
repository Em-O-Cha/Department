// ==================== ฐานข้อมูลสำเนา (Supabase) แยกตามฝ่าย (ผู้ใช้ขอ 26/11/69) ====================
// Google Sheet ยังเป็นข้อมูลหลัก · ฐานข้อมูลเก็บสำเนาไว้ให้ Dashboard อ่านเร็ว (เริ่มที่ฝ่ายบัญชี แล้วค่อยเพิ่มฝ่ายอื่น)
// แต่ละฝ่ายตั้งที่อยู่ + กุญแจของตัวเองได้ (คนละโปรเจกต์ หรือใช้โปรเจกต์เดียวกันก็ได้ — ตารางมีคอลัมน์ dept แยกไว้)
// เก็บรวมใน Script Property เดียว DEPT_DB = { ACC: { url, key, at } } (หน้าตั้งค่า Script Properties ครบ 50 ช่องแล้ว) · ไม่ส่งกุญแจกลับไปหน้าเว็บ
function deptDbAll_() {
  var p = props_(), m = {};
  try { m = JSON.parse(p.getProperty('DEPT_DB') || '{}') || {}; } catch (e) { m = {}; }
  // ค่าที่เคยใส่แบบเดิม (SUPABASE_URL / SUPABASE_SECRET_KEY) = ของฝ่ายบัญชี
  var u = String(p.getProperty('SUPABASE_URL') || '').trim(), k = String(p.getProperty('SUPABASE_SECRET_KEY') || '').trim();
  if (u && k && !m.ACC) { m.ACC = { url: u.replace(/\/+$/, ''), key: k, at: purNow_() }; p.setProperty('DEPT_DB', JSON.stringify(m)); }
  if (u || k) { p.deleteProperty('SUPABASE_URL'); p.deleteProperty('SUPABASE_SECRET_KEY'); }
  return m;
}
function deptDbCfg_(deptKey) { var c = deptDbAll_()[deptKey]; return c && c.url && c.key ? c : null; }
function deptDbHeaders_(k) { var h = { apikey: k }; if (k.indexOf('eyJ') === 0) h.Authorization = 'Bearer ' + k; return h; }
function deptDbCheck_(cfg) {
  try {
    var r = UrlFetchApp.fetch(cfg.url + '/rest/v1/dept_sync?select=tab&limit=1', { headers: deptDbHeaders_(cfg.key), muteHttpExceptions: true }), c = r.getResponseCode();
    if (c === 200) return { ok: true };
    var body = String(r.getContentText() || '');
    if (/42501|permission denied/i.test(body)) return { ok: false, error: 'กุญแจถูกต้อง แต่ตารางยังไม่เปิดสิทธิ์ — รันชุดคำสั่ง GRANT ใน SQL Editor ก่อน' };
    if (c === 401 || c === 403) return { ok: false, error: 'กุญแจไม่ถูกต้อง — ใช้กุญแจ Secret ที่ขึ้นต้นด้วย sb_secret_ (' + c + ': ' + body.replace(/\s+/g, ' ').slice(0, 120) + ')' };
    if (c === 404) return { ok: false, error: 'เชื่อมต่อได้ แต่ยังไม่พบตาราง — รันชุดคำสั่ง SQL ใน SQL Editor ก่อน' };
    return { ok: false, error: 'เชื่อมต่อไม่ได้ (รหัส ' + c + ')' };
  } catch (e) { return { ok: false, error: 'เชื่อมต่อไม่ได้ — ตรวจลิงก์ API URL (' + String(e.message || e).slice(0, 80) + ')' }; }
}
function deptDbOut_(d, c) {
  var o = { key: d.key, name: d.name, color: d.color, set: !!c };
  if (c) { var chk = deptDbCheck_(c); o.host = c.url.replace(/^https?:\/\//, ''); o.conn = chk.ok; o.error = chk.error || ''; o.at = c.at || ''; }
  return o;
}
// รายชื่อฝ่าย + สถานะการเชื่อมต่อของแต่ละฝ่าย
function adminDbStatus(token) {
  requireAdmin_(token);
  var all = deptDbAll_();
  return { ok: true, depts: activeDepartments_().filter(function (d) { return !d.exec && findDept_(d.key); }).map(function (d) {
    var c = all[d.key]; return deptDbOut_(d, c && c.url && c.key ? c : null);
  }) };
}
// ตั้งค่าของฝ่าย deptKey · key ว่าง = ใช้กุญแจเดิมของฝ่ายนี้ · url + key ว่างทั้งคู่ = ยกเลิกการเชื่อมต่อของฝ่ายนี้
function adminSetDb(token, deptKey, url, key) {
  requireAdmin_(token);
  var dept = findDept_(deptKey);
  if (!dept || dept.exec) return { ok: false, error: 'ไม่พบฝ่าย' };
  var all = deptDbAll_(), p = props_();
  // หน้า Data API ของ Supabase ให้ลิงก์ที่ต่อท้ายด้วย /rest/v1/ — ตัดส่วนท้ายออกเอง (ผู้ใช้วางมาแบบนั้น 26/11/69)
  url = String(url || '').trim().replace(/^(https:\/\/[a-z0-9-]+\.supabase\.co)(\/.*)?$/i, '$1').toLowerCase(); key = String(key || '').trim();
  if (!url && !key) { delete all[dept.key]; p.setProperty('DEPT_DB', JSON.stringify(all)); return { ok: true, dept: deptDbOut_(dept, null) }; }
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) return { ok: false, error: 'ลิงก์ต้องเป็นแบบ https://xxxx.supabase.co (คัดลอกจาก Data API → API URL)' };
  if (!key) {   // เว้นว่าง = กุญแจเดิมของฝ่ายนี้ หรือของฝ่ายอื่นที่ใช้โปรเจกต์เดียวกัน (ลิงก์เดียวกัน)
    var old = all[dept.key] && all[dept.key].url === url ? all[dept.key] : null;
    if (!old) Object.keys(all).some(function (k) { if (all[k] && all[k].url === url && all[k].key) { old = all[k]; return true; } return false; });
    if (!old && all[dept.key]) old = all[dept.key];
    if (!old || !old.key) return { ok: false, error: 'ใส่กุญแจ Secret (sb_secret_…)' };
    key = old.key;
  }
  if (!/^(sb_secret_|eyJ)/.test(key)) return { ok: false, error: 'กุญแจต้องขึ้นต้นด้วย sb_secret_ (อย่าใช้กุญแจ Publishable)' };
  var chk = deptDbCheck_({ url: url, key: key });
  if (!chk.ok) return chk;
  all[dept.key] = { url: url, key: key, at: purNow_() };
  p.setProperty('DEPT_DB', JSON.stringify(all));
  return { ok: true, dept: deptDbOut_(dept, all[dept.key]) };
}

// ==================== ฝ่ายบัญชี: ทุกหน้าอ่านจากฐานข้อมูลสำเนา (ผู้ใช้ขอ 26/11/69) ====================
// อ่านทีละแท็บ ไม่ใช้ตัวตั้งเวลา (ต้องขอสิทธิ์เพิ่ม):
//  · แท็บที่คัดลอกขึ้นฐานข้อมูลหลังการแก้ไขครั้งล่าสุด และไม่เกิน 30 นาที → อ่านจากฐานข้อมูล (เร็ว)
//  · มีการบันทึก / แก้ / ลบ ในระบบฝ่ายบัญชีหลังจากนั้น หรือเกิน 30 นาที (เผื่อแก้ในชีตโดยตรง) → อ่านแท็บนั้นจากชีต แล้วคัดลอกขึ้นฐานข้อมูล
//  · ฐานข้อมูลมีปัญหา → อ่านจากชีตเหมือนเดิม
// การบันทึกทั้งหมดยังเขียนลง Google Sheet (ข้อมูลหลัก) เหมือนเดิม
var DB_STALE_MS_ = 30 * 60 * 1000;
var DB_STALE_OK_ = null;   // { ชื่อตาราง: เวลา (ms) } — สำเนาที่คัดลอกหลังเวลานี้ใช้ได้แม้ไม่สด (dbFreshInfo_)
var DB_ACC_READS_ = /^(accLoad|accDashboard|accCompare|accMonthly|acc711Report|acc711Preview|apLoad|cpLoad|exLoad|exCheck|cpPreview|apIncome|apAiStatus|apAiRead|accLineDiag|accLineOaInfo|accLineTest)$/;

// เรียกจาก doPost ทุกคำสั่ง (ก่อนและหลังทำงาน): คำสั่งที่แก้ข้อมูลฝ่ายบัญชี → จดเวลาที่แก้
// ตั้งแต่ 27/11/69 จดทีละแท็บ (dbMarkTab_) แทนการถือว่าทั้งฝ่ายไม่สด — เหลือไว้เป็นชื่อเดิมเพื่อไม่ให้ Api.gs พัง
function deptDbNoteCall_(fn) {}
function dbFetch_(cfg, path, opt) {
  opt = opt || {};
  var o = { method: opt.method || 'get', headers: deptDbHeaders_(cfg.key), muteHttpExceptions: true };
  if (opt.body !== undefined) { o.contentType = 'application/json'; o.payload = JSON.stringify(opt.body); }
  var r = UrlFetchApp.fetch(cfg.url + path, o), c = r.getResponseCode();
  if (c < 200 || c >= 300) throw new Error('ฐานข้อมูลตอบกลับ ' + c + ': ' + String(r.getContentText()).slice(0, 160));
  return r.getContentText();
}
// อ่านแท็บจากฐานข้อมูล: จำนวนแถวจาก dept_sync (คัดลอกพร้อมกัน) → ดึงทุกหน้าพร้อมกันด้วย fetchAll (เดิมทีละหน้า = ช้าเมื่อแถวเยอะ)
function dbReadTab_(cfg, dept, book, tab, known) {
  var t0 = Date.now(), size = 1000, base = '/rest/v1/dept_rows?select=data&dept=eq.' + encodeURIComponent(dept) + '&book=eq.' + encodeURIComponent(book) + '&tab=eq.' + encodeURIComponent(tab) + '&order=row_no.asc&limit=' + size + '&offset=';
  var n = known >= 0 ? known : -1;
  if (n < 0) try {
    var s = JSON.parse(dbFetch_(cfg, '/rest/v1/dept_sync?select=rows&dept=eq.' + encodeURIComponent(dept) + '&book=eq.' + encodeURIComponent(book) + '&tab=eq.' + encodeURIComponent(tab)) || '[]');
    if (s.length) n = Number(s[0].rows) || 0;
  } catch (e) { n = -1; }
  var out = [];
  if (n >= 0) {
    var reqs = [];
    for (var off = 0; off < Math.max(n, 1); off += size) reqs.push({ url: cfg.url + base + off, method: 'get', headers: deptDbHeaders_(cfg.key), muteHttpExceptions: true });
    UrlFetchApp.fetchAll(reqs).forEach(function (r) {
      var c = r.getResponseCode();
      if (c < 200 || c >= 300) throw new Error('ฐานข้อมูลตอบกลับ ' + c);
      JSON.parse(r.getContentText() || '[]').forEach(function (x) { out.push(x.data); });
    });
    if (out.length !== n) throw new Error('จำนวนแถวไม่ตรง');   // กำลังคัดลอกอยู่ → อ่านจากชีตแทน
  } else {
    for (var o = 0; o < 200000; o += size) {
      var page = JSON.parse(dbFetch_(cfg, base + o) || '[]');
      page.forEach(function (x) { out.push(x.data); });
      if (page.length < size) break;
    }
  }
  if (PERF_) { PERF_.dbMs = (PERF_.dbMs || 0) + Date.now() - t0; PERF_.rows = (PERF_.rows || 0) + out.length; }
  return out;
}
// รูปที่ฝังในชีต (data:image… เช่น รูปย่อพนักงาน) ไม่คัดลอกขึ้นฐานข้อมูล (ผู้ใช้ขอ 27/11/69: ไม่ให้เปลืองพื้นที่ Supabase)
// หน้าที่ต้องใช้รูป (hrPhotos / hrFormPhotos / hrJobs) อ่านจากชีตโดยตรง
function dbNoImg_(rows) {
  return rows.map(function (r) {
    var o = {};
    Object.keys(r).forEach(function (k) { var v = r[k]; o[k] = typeof v === 'string' && v.indexOf('data:image/') === 0 ? '' : v; });
    return o;
  });
}
function dbReplaceTab_(cfg, dept, book, tab, rows) {
  rows = dbNoImg_(rows);
  dbFetch_(cfg, '/rest/v1/rpc/replace_tab', { method: 'post', body: { p_dept: dept, p_book: book, p_tab: tab, p_rows: rows } });
}
// สมุดเสมือน: purRead_ อ่านจากฐานข้อมูลแทนชีต · opener() = เปิดชีตจริง (เมื่อจำเป็นเท่านั้น)
function dbBook_(deptKey, book, cfg, opener, sheetId) {
  var d = { dept: deptKey, book: book, cfg: cfg, cache: {}, opener: opener, real: null, sheetId: sheetId || '' };
  var real = function () { if (!d.real) { d.real = opener(); try { CacheService.getScriptCache().put('DBN_' + deptKey + '_' + book, d.real.getName(), 21600); } catch (e) {} } return d.real; };
  d.realFn = real;
  // เขียนผ่านสมุดเสมือน (เช่น เปลี่ยนเป็นลาออกอัตโนมัติใน hrLoad) → ใช้ชีตจริง + ถือว่าสำเนาไม่สดแล้ว
  // เขียนผ่านสมุดเสมือน → ใช้ชีตจริง + จดว่าแท็บนั้นถูกแก้ (เฉพาะแท็บนั้น)
  var w = function (tab) { d.cache = {}; dbStampTab_(sheetId, tab); try { CacheService.getScriptCache().put('RCD_' + deptKey, Date.now() + '-' + Math.random().toString(36).slice(2, 8), 21600); } catch (e) {} return real(); };
  return { __db: d, getId: function () { return sheetId || real().getId(); },
    getSheetByName: function (n) { return w(n).getSheetByName(n); }, insertSheet: function (n) { return w(n).insertSheet(n); },
    getSheets: function () { return real().getSheets(); }, getSpreadsheetTimeZone: function () { return PUR_TZ_; },
    getUrl: function () { return sheetId ? 'https://docs.google.com/spreadsheets/d/' + sheetId + '/edit' : real().getUrl(); },
    getName: function () { return CacheService.getScriptCache().get('DBN_' + deptKey + '_' + book) || real().getName(); } };
}
// คีย์ / ความสดของสำเนาแท็บ (ใช้ทั้งอ่านทีละแท็บและอ่านล่วงหน้า)
function dbTabKey_(d, name) { return 'DBT_' + d.dept + '_' + d.book + '_' + name + (/^hr_(emps|jobs)$/.test(name) ? '_v2' : ''); }   // _v2 = คัดลอกใหม่ครั้งเดียวเพื่อลบรูปที่เคยขึ้นไปแล้ว
function dbFreshInfo_(d, name) {
  var c = CacheService.getScriptCache(), k = dbTabKey_(d, name);
  // ผู้ใช้แจ้ง 28/11/69 ว่า Dashboard ยังช้า: เวลาที่คัดลอก (DBT_) อยู่ใน CacheService แค่ 6 ชม. → เช้าวันใหม่ทุกแท็บต้องอ่านชีต + อัปโหลดใหม่ (ฝ่ายบัญชี 40–50 วิ)
  // ตอนนี้จำไว้ถาวรใน Script Properties ด้วย (dbCopyGet_ / dbMarks_) · CacheService ยังเป็นทางเร็ว
  var kv = String(c.get(k) || dbCopyGet_(d, k) || '').split('|'), ts = Number(kv[0] || 0), known = kv.length > 1 ? Number(kv[1]) : -1, dirty = Number(c.get('DBD_' + d.dept) || 0), now = Date.now();
  // ใช้สำเนาได้ตราบใดที่ชีตยังไม่ถูกแก้ (เวลาแก้ไขล่าสุดของไฟล์ใน Drive ≤ เวลาที่คัดลอก) และระบบไม่ได้บันทึกแท็บนั้นหลังจากนั้น (แยกทีละแท็บ)
  var tab = (PUR_TABLES_[name] || {}).tab || name, tabDirty = d.sheetId ? Math.max(Number(c.get('DBW_' + d.sheetId + '_' + tab) || 0), Number((dbMarks_(d.sheetId).w || {})[tab] || 0)) : 0;
  var fresh = !!(ts && ts > dirty && ts > tabDirty && (now - ts < DB_STALE_MS_ || dbSheetEdited_(d) <= Math.max(ts, dbSysWrite_(d) + 120000)));
  // ใช้สำเนาที่ไม่สดได้ (คำสั่งที่รู้ว่าแถวไหนเปลี่ยน แล้วเติมเอง เช่น ประวัติลงเวลาของพนักงาน — HrClockMine.gs) เมื่อสำเนาคัดลอกหลังเวลาที่กำหนด
  if (!fresh && DB_STALE_OK_ && DB_STALE_OK_[name] && ts && known >= 0 && ts > DB_STALE_OK_[name] && ts > dirty) fresh = true;
  return { k: k, ts: ts, known: known, fresh: fresh };
}
// อ่านล่วงหน้า (ผู้ใช้ขอ 28/11/69 ให้เร็วขึ้นอีก): เดิมอ่านจากฐานข้อมูลทีละแท็บ ต่อกัน (~0.6 วิ / แท็บ → Dashboard ฝ่ายบุคคล 7 แท็บ ≈ 4 วิ)
// จำว่าคำสั่งนี้ใช้แท็บไหนบ้าง (Script Property DBP_<ฝ่าย>_<สมุด> = {คำสั่ง: [แท็บ]}) → ครั้งต่อไปดึงทุกแท็บที่ยังสดพร้อมกันในรอบเดียว (fetchAll)
function dbPrefetch_(d) {
  if (d.pre) return; d.pre = true;
  var fn = PERF_ && PERF_.fn; if (!fn) return;
  var map = {}; try { map = JSON.parse(props_().getProperty('DBP_' + d.dept + '_' + d.book) || '{}') || {}; } catch (e) { map = {}; }
  d.preMap = map; d.preFn = fn;
  var names = (map[fn] || []).filter(function (n) { return PUR_TABLES_[n] && !d.cache[n]; }), size = 1000, reqs = [], idx = [];
  names.forEach(function (n) {
    var f = dbFreshInfo_(d, n); if (!f.fresh || f.known < 0) return;
    var base = d.cfg.url + '/rest/v1/dept_rows?select=data&dept=eq.' + encodeURIComponent(d.dept) + '&book=eq.' + encodeURIComponent(d.book) + '&tab=eq.' + encodeURIComponent(n) + '&order=row_no.asc&limit=' + size + '&offset=';
    for (var off = 0; off < Math.max(f.known, 1); off += size) { reqs.push({ url: base + off, method: 'get', headers: deptDbHeaders_(d.cfg.key), muteHttpExceptions: true }); idx.push(n); }
    d.preKnown = d.preKnown || {}; d.preKnown[n] = f.known;
  });
  if (!reqs.length) return;
  var t0 = Date.now(), got = {}, bad = {};
  try {
    UrlFetchApp.fetchAll(reqs).forEach(function (r, i) {
      var n = idx[i], c = r.getResponseCode();
      if (c < 200 || c >= 300) { bad[n] = 1; return; }
      var a = got[n] = got[n] || []; JSON.parse(r.getContentText() || '[]').forEach(function (x) { a.push(x.data); });
    });
  } catch (e) { return; }
  Object.keys(got).forEach(function (n) {
    if (bad[n] || got[n].length !== d.preKnown[n]) return;   // ไม่ครบ → อ่านทีละแท็บตามปกติ
    d.cache[n] = got[n]; perfNote_('db'); if (PERF_) PERF_.rows = (PERF_.rows || 0) + got[n].length;
  });
  if (PERF_) { PERF_.dbMs = (PERF_.dbMs || 0) + Date.now() - t0; PERF_.pre = (PERF_.pre || 0) + Object.keys(got).length; }
}
function dbPreNote_(d, name) {
  if (!d.preFn || !d.preMap) return;
  var a = d.preMap[d.preFn] = d.preMap[d.preFn] || [];
  if (a.indexOf(name) >= 0) return;
  a.push(name);
  try { props_().setProperty('DBP_' + d.dept + '_' + d.book, JSON.stringify(d.preMap)); } catch (e) {}
}
function dbBookRead_(ss, name) {
  var d = ss.__db;
  dbPrefetch_(d);
  if (!d.cache[name]) {
    var c = CacheService.getScriptCache(), f = dbFreshInfo_(d, name), k = f.k, now = Date.now(), rows = null;
    if (f.fresh) { try { rows = dbReadTab_(d.cfg, d.dept, d.book, name, f.known); perfNote_('db'); } catch (e) { rows = null; } }
    if (!rows) {
      var t1 = Date.now();
      rows = purRead_(d.realFn(), name);   // ชีตจริง (ไม่มี __db)
      var full = rows; rows = dbNoImg_(rows);   // ให้ผลเหมือนอ่านจากฐานข้อมูล (ไม่มีรูป) ทุกครั้ง
      perfNote_('sheet'); if (PERF_) PERF_.sheetMs = (PERF_.sheetMs || 0) + Date.now() - t1;
      // แท็บเดียวกันกำลังถูกคัดลอกโดยอีกคำสั่ง (เปิดหลายส่วนพร้อมกัน) → ไม่อัปโหลดซ้ำ
      var lk = 'DBL_' + k;
      if (!c.get(lk)) {
        c.put(lk, '1', 90);
        var t2 = Date.now();
        try { dbReplaceTab_(d.cfg, d.dept, d.book, name, full); c.put(k, now + '|' + rows.length, 21600); dbCopyPut_(d, k, now + '|' + rows.length); } catch (e) {}
        if (PERF_) PERF_.upMs = (PERF_.upMs || 0) + Date.now() - t2;
        c.remove(lk);
      }
    }
    d.cache[name] = rows;
  }
  dbPreNote_(d, name);
  return JSON.parse(JSON.stringify(d.cache[name]));
}
// ---------- แท็บไหนถูกแก้ (แยกทีละแท็บ) ----------
// DB_READING_ = purRead_ กำลังอ่าน (ไม่ใช่การแก้) · DB_TRACK_ = คำสั่งที่กำลังทำงานเป็นคำสั่งบันทึก (doPost ตั้งให้)
var DB_READING_ = false, DB_TRACK_ = null;
function dbStampTab_(sheetId, tab) {
  if (!sheetId || !tab) return;
  try { if (typeof hrceTabMark_ === 'function') hrceTabMark_(sheetId, tab); } catch (e) {}   // หน้าลงเวลา (Supabase): การลา / ตั้งค่าฝ่ายบุคคลเปลี่ยน
  try { if (typeof hrcTimeMark_ === 'function') hrcTimeMark_(sheetId, tab); } catch (e) {}   // แท็บลงเวลาถูกแก้โดยไม่ใช่การสแกนหน้า (HrClockMine.gs)
  try {
    var c = CacheService.getScriptCache(), now = String(Date.now());
    c.putAll(function () { var o = {}; o['DBW_' + sheetId + '_' + tab] = now; o['DBS_' + sheetId] = now; return o; }(), 21600);
  } catch (e) {}
  // ถาวร (Script Properties): เวลาที่ระบบบันทึกแต่ละแท็บ + ทั้งไฟล์ — ใช้ตัดสินว่าสำเนาในฐานข้อมูลยังสดหลัง 6 ชม.
  try {
    var key = 'DBM_' + sheetId, m = dbMarks_(sheetId, true), t = Date.now();
    m.s = t; m.w = m.w || {}; m.w[tab] = t;
    props_().setProperty(key, JSON.stringify(m));
    DB_MARKS_[sheetId] = m;
  } catch (e) {}
  if (DB_TRACK_) DB_TRACK_[sheetId + '\u0001' + tab] = 1;
}
// เวลาที่ระบบบันทึกล่าสุด {s: ทั้งไฟล์, w: {แท็บ: เวลา}} (อ่านครั้งเดียวต่อการทำงาน; fresh = อ่านใหม่จาก Properties ก่อนเขียน)
var DB_MARKS_ = {};
function dbMarks_(sheetId, fresh) {
  if (!sheetId) return {};
  if (!fresh && DB_MARKS_[sheetId]) return DB_MARKS_[sheetId];
  var m = {}; try { m = JSON.parse(props_().getProperty('DBM_' + sheetId) || '{}') || {}; } catch (e) { m = {}; }
  DB_MARKS_[sheetId] = m;
  return m;
}
// เวลาที่คัดลอกแต่ละแท็บขึ้นฐานข้อมูล (ถาวร) — 1 Property ต่อฝ่าย + สมุด
function dbCopyMap_(d, fresh) {
  if (!fresh && d.copies) return d.copies;
  var m = {}; try { m = JSON.parse(props_().getProperty('DBC_' + d.dept + '_' + d.book) || '{}') || {}; } catch (e) { m = {}; }
  d.copies = m;
  return m;
}
function dbCopyGet_(d, k) { return dbCopyMap_(d)[k] || ''; }
function dbCopyPut_(d, k, v) {
  try { var m = dbCopyMap_(d, true); m[k] = v; props_().setProperty('DBC_' + d.dept + '_' + d.book, JSON.stringify(m)); } catch (e) {}
}
// เรียกจาก purSheet_ (ชีตจริง) เมื่อไม่ใช่การอ่าน · ไม่รู้ว่าเป็นไฟล์ไหน = ข้าม
function dbMarkTab_(ss, tab) {
  if (!ss || ss.__db) return;
  var id = ''; try { id = ss.getId(); } catch (e) { return; }
  if (DB_TRACK_ && DB_TRACK_[id + '\u0001' + tab]) return;   // จดไปแล้วในคำสั่งนี้
  dbStampTab_(id, tab);
  dbTouchOwner_(id);
}
// ผู้ใช้ขอ 27/11/69 "ห้ามมีปัญหา": ทุกครั้งที่มีการเขียนลงชีตจริง ผลที่เก็บไว้ (RespCache) ของฝ่ายเจ้าของชีตหมดอายุเอง
// ไม่ต้องพึ่งชื่อคำสั่ง · ครั้งเดียวต่อชีตต่อการทำงาน · ชีตที่ไม่ใช่ชีตหลักของฝ่ายใด (CP Ram / ค่าใช้จ่าย) = ฝ่ายบัญชี
var DB_OWNER_DONE_ = {};
function dbTouchOwner_(sheetId) {
  if (DB_OWNER_DONE_[sheetId]) return;
  DB_OWNER_DONE_[sheetId] = 1;
  var owner = '';
  try {
    DEPARTMENTS.some(function (d) { if (!d.exec && deptConfig_(d.key).sheetId === sheetId) { owner = d.key; return true; } return false; });
    if (!owner && PropertiesService.getScriptProperties().getProperty('SALES_CPL_SHEET') === sheetId) owner = 'SALES';   // ชีตเรื่องร้องเรียนสินค้า (SalesCpl.gs)
  } catch (e) {}
  try { CacheService.getScriptCache().put('RCD_' + (owner || 'ACC'), Date.now() + '-' + Math.random().toString(36).slice(2, 8), 21600); } catch (e) {}
  if (owner === 'PUR' || owner === 'RD' || owner === 'COST') try { CacheService.getScriptCache().put('RCD__ALL', Date.now() + '-' + Math.random().toString(36).slice(2, 8), 21600); } catch (e) {}   // อ่านข้ามฝ่าย (ต้นทุน)
}
// จบคำสั่งบันทึก: จดเวลาอีกครั้ง (คนที่อ่านระหว่างกำลังบันทึกจะได้ไม่ใช้สำเนาที่ยังไม่ครบ)
function dbTrackStart_(isWrite) { DB_TRACK_ = isWrite ? {} : null; }
function dbTrackEnd_() {
  var t = DB_TRACK_; DB_TRACK_ = null;
  if (!t) return;
  Object.keys(t).forEach(function (k) { var p = k.split('\u0001'); dbStampTab_(p[0], p[1]); });
}
// เวลาที่ระบบบันทึกลงไฟล์นี้ล่าสุด (ใช้แยกว่าไฟล์เปลี่ยนเพราะระบบ ไม่ใช่มีคนแก้ในชีตเอง)
function dbSysWrite_(d) { return d.sheetId ? Math.max(Number(CacheService.getScriptCache().get('DBS_' + d.sheetId) || 0), Number(dbMarks_(d.sheetId).s || 0)) : 0; }
// เวลาแก้ไขล่าสุดของไฟล์ชีต (ms) — เก็บไว้ 60 วิ ต่อไฟล์ · อ่านไม่ได้ = ถือว่าเพิ่งแก้ (อ่านชีต)
function dbSheetEdited_(d) {
  if (!d.sheetId) return Infinity;
  if (d.edited != null) return d.edited;
  var c = CacheService.getScriptCache(), k = 'DBE_' + d.sheetId, v = c.get(k);
  if (v) return (d.edited = Number(v));
  try { d.edited = DriveApp.getFileById(d.sheetId).getLastUpdated().getTime(); c.put(k, String(d.edited), 60); } catch (e) { d.edited = Infinity; }
  return d.edited;
}
// ---------- บันทึกเวลาที่ใช้ต่อคำสั่ง (ไว้ตรวจว่าช้าตรงไหน; ไม่มีข้อมูลลูกค้า) ----------
var PERF_ = null;
function perfStart_(fn) { PERF_ = { fn: fn, t0: Date.now(), db: 0, sheet: 0, rc: '' }; }
function perfNote_(kind) { if (PERF_) PERF_[kind] = (PERF_[kind] || 0) + 1; }
function perfEnd_() {
  if (!PERF_) return;
  try {
    var c = CacheService.getScriptCache(), list = JSON.parse(c.get('PERF_LOG') || '[]');
    list.unshift({ at: Utilities.formatDate(new Date(), PUR_TZ_, 'dd/MM HH:mm:ss'), fn: PERF_.fn, ms: Date.now() - PERF_.t0, cache: PERF_.rc, dbTabs: PERF_.db, sheetTabs: PERF_.sheet, dbMs: PERF_.dbMs || 0, rows: PERF_.rows || 0, sheetMs: PERF_.sheetMs || 0, upMs: PERF_.upMs || 0, pre: PERF_.pre || 0 });
    c.put('PERF_LOG', JSON.stringify(list.slice(0, 60)), 21600);
    // คำสั่งที่ใช้เวลา ≥ 1 วินาที เก็บแยกอีกชุด (หน้าที่รีเฟรชทุก 5 วินาทีดันรายการเก่าออกจากชุดแรกภายในไม่กี่นาที)
    if (list[0].ms >= 1000) { var sl = JSON.parse(c.get('PERF_SLOW') || '[]'); sl.unshift(list[0]); c.put('PERF_SLOW', JSON.stringify(sl.slice(0, 80)), 21600); }
  } catch (e) {}
  PERF_ = null;
}
// สาธารณะ (ไม่มีข้อมูลลับ): ชื่อคำสั่ง + เวลาที่ใช้ล่าสุด 60 รายการ
function deptPerfLog() { var c = CacheService.getScriptCache(); return { ok: true, log: JSON.parse(c.get('PERF_LOG') || '[]'), slow: JSON.parse(c.get('PERF_SLOW') || '[]'), clock: JSON.parse(c.get('CLK_PERF') || '[]'), punch: JSON.parse(c.get('CLK_PUNCH') || '[]'), warm: { pending: !!props_().getProperty('HRC_WARM'), last: JSON.parse(props_().getProperty('HRC_WARM_LAST') || 'null') } }; }   // warm = ส่งข้อมูลหน้าลงเวลาให้ Supabase ล่วงหน้า (hrcWarm_)
// สมุดย่อย CP Ram / ค่าใช้จ่าย ของสมุดเสมือน
function dbSubBook_(main, book, id, prep) {
  var d = main.__db;
  return dbBook_(d.dept, book, d.cfg, function () { var ss = SpreadsheetApp.openById(id); try { if (ss.getSpreadsheetTimeZone() !== PUR_TZ_) ss.setSpreadsheetTimeZone(PUR_TZ_); } catch (e) {} if (prep) prep(ss); return ss; }, id);
}
// สมุดหลักฝ่ายบัญชีสำหรับหน้าที่อ่านอย่างเดียว: ฐานข้อมูล (ถ้าเชื่อมต่อไว้) หรือชีต
function accReadBook_(dept) {
  var cfg = deptDbCfg_(dept.key);
  if (!cfg) return purBook_(dept);
  return dbBook_(dept.key, 'main', cfg, function () { return purBook_(dept); }, deptConfig_(dept.key).sheetId);
}


// สมุดฝ่ายบุคคลสำหรับคำสั่งที่อ่านอย่างเดียว (ผู้ใช้ขอ 27/11/69): ฐานข้อมูลสำเนา (ถ้าเชื่อมต่อ HR ไว้) หรือชีต
// prep = ลงทะเบียนตารางเพิ่ม (hr_jobs / hr_time / hr_daily) · การบันทึกยังใช้ hrBook_ (ชีตจริง) เหมือนเดิม
function hrReadBook_(dept, prep) {
  hrRegister_();
  if (prep) prep();
  var cfg = deptDbCfg_(dept.key);
  if (!cfg) return hrBook_(dept);
  return dbBook_(dept.key, 'main', cfg, function () { return hrBook_(dept); }, deptConfig_(dept.key).sheetId);
}
function hrPrepJob_() { PUR_TABLES_.hr_jobs = HRJ_TABLE_; PUR_NUM_KEYS_.seq = 1; }
function hrPrepTime_() { PUR_TABLES_.hr_time = HRT_TABLE_; PUR_NUM_KEYS_.lateMin = 1; PUR_NUM_KEYS_.earlyMin = 1; }
function hrPrepDaily_() { PUR_TABLES_.hr_daily = HRD_TABLE_; PUR_NUM_KEYS_.total = 1; PUR_NUM_KEYS_.leaveCount = 1; PUR_NUM_KEYS_.resign = 1; }

// สมุดฝ่ายจัดซื้อสำหรับคำสั่งที่อ่านอย่างเดียว (ผู้ใช้ขอ 27/11/69): ฐานข้อมูลสำเนา (ถ้าเชื่อมต่อ PUR ไว้) หรือชีต · การบันทึกยังใช้ purBook_
function purReadBook_(dept) {
  var cfg = deptDbCfg_(dept.key);
  if (!cfg) return purBook_(dept);
  return dbBook_(dept.key, 'main', cfg, function () { return purBook_(dept); }, deptConfig_(dept.key).sheetId);
}

// ---------- ฝ่ายอื่น ๆ (ผู้ใช้ขอ 27/11/69: ทำครบทุกฝ่าย + Dashboard ผู้บริหาร) ----------
// opener = ฟังก์ชันเปิดชีตจริงของฝ่าย (ลงทะเบียนตารางให้แล้ว) · prep = ลงทะเบียนตารางก่อนอ่านจากฐานข้อมูล
function deptReadBook_(dept, opener, prep) {
  if (prep) prep();
  var cfg = deptDbCfg_(dept.key);
  if (!cfg) return opener(dept);
  return dbBook_(dept.key, 'main', cfg, function () { return opener(dept); }, deptConfig_(dept.key).sheetId);
}
function sheReadBook_(dept) { return deptReadBook_(dept, sheBook_, sheRegister_); }
function qaReadBook_(dept) { return deptReadBook_(dept, qaBook_, qaRegister_); }
function rdReadBook_(dept) { return deptReadBook_(dept, rdBook_, rdRegister_); }
function prdReadBook_(dept) { return deptReadBook_(dept, prdBook_, prdRegister_); }
