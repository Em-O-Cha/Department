// ==================== รูปลงเวลาด้วยใบหน้า: เก็บใน Supabase ก่อน แล้วย้ายเข้า Google Drive เมื่อเกิน 14 วัน ====================
// ผู้ใช้ขอ 1/12/69: ตอนสแกนบันทึกรูปลง Supabase Storage ของฝ่ายบุคคล (เร็วกว่าสร้างไฟล์ใน Drive) แล้วย้ายเข้าโฟลเดอร์ "รูปลงเวลา" ใน Drive
// ทุกวัน (ตี 2) เฉพาะรูปของวันที่เก่ากว่า 14 วัน · รหัสรูปในชีต: "sb:<ชื่อไฟล์>" = อยู่ใน Supabase, อย่างอื่น = รหัสไฟล์ Drive
// Supabase ใช้โปรเจกต์ที่เชื่อมไว้ในหน้าแอดมิน "ฐานข้อมูลสำเนา" ของฝ่ายบุคคล (deptDbCfg_('HR')) · ไม่ได้เชื่อม / อัปโหลดไม่ได้ = ลง Drive ทันทีเหมือนเดิม
var HRC_SB_BUCKET_ = 'clock-photos';
var HRC_SB_KEEP_DAYS_ = 14;

function hrcIsSb_(id) { return /^sb:[A-Za-z0-9_\-.\/]+$/.test(String(id || '')); }
function hrcSbCfg_() { try { return deptDbCfg_('HR'); } catch (e) { return null; } }
function hrcSbUrl_(cfg, path) { return cfg.url.replace(/\/+$/, '') + '/storage/v1/object/' + HRC_SB_BUCKET_ + (path ? '/' + path : ''); }
// สร้าง bucket (ส่วนตัว ไม่เปิดสาธารณะ) ครั้งแรก
function hrcSbBucket_(cfg) {
  try {
    UrlFetchApp.fetch(cfg.url.replace(/\/+$/, '') + '/storage/v1/bucket', { method: 'post', contentType: 'application/json', headers: deptDbHeaders_(cfg.key), muteHttpExceptions: true,
      payload: JSON.stringify({ id: HRC_SB_BUCKET_, name: HRC_SB_BUCKET_, public: false, file_size_limit: 3145728, allowed_mime_types: ['image/jpeg'] }) });
  } catch (e) {}
}
// อัปโหลดรูป (bytes) → 'sb:<path>' หรือ '' เมื่อทำไม่ได้
function hrcSbPut_(bytes, path) {
  var cfg = hrcSbCfg_(); if (!cfg) return '';
  var h = deptDbHeaders_(cfg.key); h['x-upsert'] = 'true';
  var opt = { method: 'post', contentType: 'image/jpeg', payload: bytes, headers: h, muteHttpExceptions: true };
  try {
    var r = UrlFetchApp.fetch(hrcSbUrl_(cfg, path), opt);
    if (r.getResponseCode() >= 300 && /bucket/i.test(r.getContentText())) { hrcSbBucket_(cfg); r = UrlFetchApp.fetch(hrcSbUrl_(cfg, path), opt); }
    return r.getResponseCode() < 300 ? 'sb:' + path : '';
  } catch (e) { return ''; }
}
function hrcSbGet_(id) {
  var cfg = hrcSbCfg_(); if (!cfg || !hrcIsSb_(id)) return null;
  var r = UrlFetchApp.fetch(hrcSbUrl_(cfg, String(id).slice(3)), { headers: deptDbHeaders_(cfg.key), muteHttpExceptions: true });
  return r.getResponseCode() === 200 ? r.getBlob().setContentType('image/jpeg') : null;
}
// ลิงก์ชั่วคราวของรูปใน Supabase (หลายรูปในครั้งเดียว) → { 'sb:…': 'https://…' }
function hrcSbSign_(ids, sec) {
  var cfg = hrcSbCfg_(), p = (ids || []).filter(hrcIsSb_).map(function (x) { return String(x).slice(3); }), out = {};
  if (!cfg || !p.length) return out;
  try {
    var base = cfg.url.replace(/\/+$/, '') + '/storage/v1';
    var r = UrlFetchApp.fetch(base + '/object/sign/' + HRC_SB_BUCKET_, { method: 'post', contentType: 'application/json', headers: deptDbHeaders_(cfg.key), muteHttpExceptions: true,
      payload: JSON.stringify({ expiresIn: sec || 3600, paths: p }) });
    if (r.getResponseCode() !== 200) return out;
    (JSON.parse(r.getContentText()) || []).forEach(function (x) { if (x && x.signedURL && !x.error) out['sb:' + x.path] = base + x.signedURL; });
  } catch (e) {}
  return out;
}
function hrcSbDel_(ids) {
  var cfg = hrcSbCfg_(), p = (ids || []).filter(hrcIsSb_).map(function (x) { return String(x).slice(3); });
  if (!cfg || !p.length) return;
  try { UrlFetchApp.fetch(hrcSbUrl_(cfg, ''), { method: 'delete', contentType: 'application/json', headers: deptDbHeaders_(cfg.key), payload: JSON.stringify({ prefixes: p }), muteHttpExceptions: true }); } catch (e) {}
}
// ---- ใช้แทนการเรียก Drive ตรง ๆ ----
function hrcPhotoBlob_(id) {
  if (!id) return null;
  if (hrcIsSb_(id)) return hrcSbGet_(id);
  try { return DriveApp.getFileById(id).getBlob(); } catch (e) { return null; }
}
function hrcTrashPhoto_(id) {
  if (!id) return;
  if (hrcIsSb_(id)) { hrcSbDel_([id]); return; }
  try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {}
}
// รูปตอนสแกน: Supabase ก่อน (key = ตัวอักษรอังกฤษ / ตัวเลขเท่านั้น), ไม่ได้ = Drive
function hrcSavePunchPhoto_(dept, b64, tag, key) {
  var s = String(b64 || '').replace(/^data:image\/jpeg;base64,/, '');
  if (!s || s.length > 1500000 || !/^[A-Za-z0-9+\/=]+$/.test(s)) return '';
  var path = String(key || 'x').replace(/[^A-Za-z0-9_\-]/g, '') + '_' + Date.now() + '.jpg';
  var id = hrcSbPut_(Utilities.base64Decode(s), path);
  return id || hrcSavePhoto_(dept, s, tag);
}

// ---------- ย้ายรูปเก่ากว่า 14 วันเข้า Drive (ทุกวันตี 2 · ตั้งด้วย hrClockSetupDaily) ----------
function hrClockMovePhotos() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return { ok: false, error: 'ระบบกำลังทำงานอยู่' };
  var t0 = Date.now(), moved = 0, failed = 0;
  try {
    if (!hrcSbCfg_()) return { ok: true, moved: 0, note: 'ฝ่ายบุคคลยังไม่ได้เชื่อม Supabase' };
    var b = hrcBook_(), ss = b.ss, sh = purSheet_(ss, 'hr_time');
    var last = sh.getLastRow(); if (last < 2) return { ok: true, moved: 0 };
    var n = sh.getLastColumn(), head = sh.getRange(1, 1, 1, n).getValues()[0].map(String);
    var col = function (k) { var c = HRT_TABLE_.cols.filter(function (x) { return x[0] === k; })[0]; return c ? head.indexOf(c[1]) : -1; };
    var cDate = col('date'), cName = col('name'), cIn = col('inPhoto'), cOut = col('outPhoto'), cTi = col('timeIn'), cTo = col('timeOut');
    if (cDate < 0 || cIn < 0 || cOut < 0) return { ok: false, error: 'ไม่พบคอลัมน์รูปในแท็บลงเวลา' };
    var cut = Utilities.formatDate(new Date(Date.now() - HRC_SB_KEEP_DAYS_ * 86400000), PUR_TZ_, 'yyyy-MM-dd');
    var v = sh.getRange(2, 1, last - 1, n).getValues(), folder = null, done = [];
    var hm = function (x) { return x instanceof Date ? Utilities.formatDate(x, PUR_TZ_, 'HHmm') : String(x || '').replace(':', ''); };
    for (var i = 0; i < v.length; i++) {
      if (Date.now() - t0 > 270000) break;   // เวลาทำงานต่อครั้งมีจำกัด — ที่เหลือย้ายวันถัดไป
      var d = v[i][cDate] instanceof Date ? purFmtDate_(v[i][cDate]) : String(v[i][cDate] || '').slice(0, 10);
      if (!d || d >= cut) continue;
      [[cIn, 'เข้า', cTi], [cOut, 'ออก', cTo]].forEach(function (k) {
        var id = String(v[i][k[0]] || ''); if (!hrcIsSb_(id)) return;
        var blob = hrcSbGet_(id);
        if (!blob) { failed++; return; }
        try {
          if (!folder) folder = hrcFolder_(b.dept);
          var fid = folder.createFile(blob.setName(String(v[i][cName] || 'พนักงาน') + '_' + d + '_' + k[1] + '_' + hm(k[2] >= 0 ? v[i][k[2]] : '') + '.jpg')).getId();
          sh.getRange(i + 2, k[0] + 1).setValue(fid);
          done.push(id); moved++;
        } catch (e) { failed++; }
      });
    }
    SpreadsheetApp.flush();
    for (var j = 0; j < done.length; j += 100) hrcSbDel_(done.slice(j, j + 100));   // ลบจาก Supabase หลังลง Drive + ชีตเรียบร้อยแล้วเท่านั้น
    if (moved) { rcTouchDept_('HR'); purLogWrite_(ss, 'ย้ายรูปลงเวลาเข้า Drive (เกิน ' + HRC_SB_KEEP_DAYS_ + ' วัน)', 'hr_time', '', moved + ' รูป' + (failed ? ' · ไม่สำเร็จ ' + failed : '')); }
    props_().setProperty('HRC_MOVE_LAST', JSON.stringify({ at: purNow_(), moved: moved, failed: failed }));
    return { ok: true, moved: moved, failed: failed };
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  } finally { lock.releaseLock(); }
}
