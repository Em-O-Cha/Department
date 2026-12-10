// ==================== หน้าลงเวลา: สาเหตุที่สแกนหน้าไม่ผ่าน (ผู้ใช้ขอ 10/12/69 "เอาทั้งหมดเลย") ====================
// เดิมบันทึกเฉพาะครั้งที่การลงเวลาไปถึงระบบและยืนยันบัญชี LINE ได้ → เปิดกล้องไม่ได้ / GPS ไม่ผ่าน / ยืนยัน LINE ไม่ได้ / เน็ตหลุด
// เกิดที่มือถือ ระบบไม่เคยรู้ (เคสเบนซ์ 10/12/69) · ตอนนี้หน้าลงเวลาส่งสาเหตุมาที่ hrClockFail ทุกครั้งที่ลงเวลาไม่สำเร็จ:
//   1. บันทึกในประวัติการใช้งาน (HR ตั้งค่า → ลงเวลาด้วยใบหน้า ข้อ 5 · ตัวกรอง "✕ ไม่สำเร็จ")
//   2. ส่ง LINE ถึงผู้รับแจ้งเตือนส่วนตัวที่ติ๊ก "สแกนหน้าไม่ผ่าน" (HrNotify.gs, kind clockFail) — คนเดียวกันไม่เกิน 1 ครั้ง / 10 นาที
// ยืนยันตัวตน: LINE ID token → ถ้าไม่มี (ยืนยัน LINE ไม่ได้) ใช้ "กุญแจเครื่อง" ของหน้าลงเวลา (ออกโดย Edge Function clock,
// ตรวจด้วยรหัสลับใน clock_meta ของ Supabase ฝ่ายบุคคล) → ถ้าไม่มีอีก ใช้รหัสพนักงานที่จำไว้ในเครื่อง (ต้องอยู่ในรายชื่อที่ใช้ลงเวลา
// และบันทึกว่า "ยืนยันตัวตนไม่ได้") · ไม่รู้ว่าเป็นใครเลย = ไม่บันทึก

var HRCF_STAGE_ = {
  line: 'ยืนยันบัญชี LINE ไม่ได้', gps: 'ตำแหน่ง GPS ไม่ผ่าน', camera: 'เปิดกล้องไม่ได้', face: 'ถ่ายรูปหน้าไม่ได้ (ไม่เจอหน้าในกล้อง)',
  net: 'เน็ตหลุด / ส่งข้อมูลไม่ได้', server: 'ระบบไม่รับการลงเวลา', cancel: 'กดยกเลิกเอง', open: 'เปิดหน้าลงเวลาแล้ว ยืนยันบัญชี LINE ไม่ได้'
};
var HRCF_NOTIFY_MIN_ = 10;   // แจ้ง LINE คนเดียวกันไม่เกิน 1 ครั้งต่อ 10 นาที (สแกนพลาดซ้ำ ๆ ไม่รัว)

// กุญแจเครื่อง uid.exp.hmac (Edge Function clock: hmac-sha256 ของ "ck|uid|exp" ด้วย clock_meta.secret, base64url)
function hrcfSecret_() {
  var C = CacheService.getScriptCache(), hit = C.get('HRCF_SEC');
  if (hit) return hit === '-' ? '' : hit;
  var s = '', c = hrceCfg_();
  if (c) try {
    var r = UrlFetchApp.fetch(c.url.replace(/\/+$/, '') + '/rest/v1/clock_meta?k=eq.secret&select=s', { headers: deptDbHeaders_(c.key), muteHttpExceptions: true });
    if (r.getResponseCode() === 200) s = String((JSON.parse(r.getContentText())[0] || {}).s || '');
  } catch (e) {}
  try { C.put('HRCF_SEC', s || '-', s ? 21600 : 300); } catch (e) {}
  return s;
}
function hrcfKeyUid_(key) {
  var m = /^(U[0-9a-f]{32})\.(\d{10})\.([A-Za-z0-9_-]{43})$/.exec(String(key || ''));
  if (!m || Number(m[2]) * 1000 < Date.now()) return '';
  var sec = hrcfSecret_(); if (!sec) return '';
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature('ck|' + m[1] + '|' + m[2], sec)).replace(/=+$/, '');
  return sig === m[3] ? m[1] : '';
}
function hrcfCount_(k, max, sec) {   // true = ยังไม่เกิน
  var C = CacheService.getScriptCache(), n = Number(C.get(k) || 0);
  if (n >= max) return false;
  try { C.put(k, String(n + 1), sec); } catch (e) {}
  return true;
}

// info = { kind 'in' | 'out', stage (HRCF_STAGE_), msg (ข้อความที่มือถือแสดง), hint (สถานะกล้องล่าสุด), emp (รหัสพนักงานที่จำไว้ในเครื่อง),
//          ms (นานเท่าไรก่อนพลาด), dev, src }
function hrClockFail(idToken, key, info) {
  try {
    var i = info || {}, stage = HRCF_STAGE_[i.stage] ? i.stage : 'server';
    if (!hrcfCount_('HRCF_ALL', 300, 3600)) return { ok: false };   // กันยิงรัว
    var b = hrcBook_(), u = null, how = '';
    if (idToken) try { u = hrcUser_(idToken); how = 'line'; } catch (e) {}
    if (!u && key) { var uid = hrcfKeyUid_(key); if (uid) { u = { id: uid, name: '' }; how = 'key'; } }
    var me = u ? hrcProfile_(b, u.id) : null, emp = me && me.emp;
    if (!emp && i.emp) {   // ยืนยันตัวตนไม่ได้เลย — ใช้รหัสในเครื่อง เฉพาะคนที่อยู่ในรายชื่อลงเวลา
      var rb = b.rb(), cfg = hrcCfg_(rb), id = String(i.emp);
      if (cfg.emps.indexOf(id) >= 0) {
        var e = hrById_(purRead_(rb, 'hr_emps'), id);
        if (e && hrActive_(e)) { emp = { id: e.id, fullName: e.fullName || '', nickname: e.nickname || '', position: e.position || '', group: e.group || '' }; how = how || 'device'; }
      }
    }
    if (!u && !emp) return { ok: false };
    if (!hrcfCount_('HRCF_U_' + (emp ? emp.id : u.id), 20, 600)) return { ok: true, skip: 1 };
    var act = i.kind === 'in' ? 'ลงเวลาเข้างาน' : i.kind === 'out' ? 'ลงเวลาออกงาน' : stage === 'open' ? 'เปิดหน้าลงเวลา' : 'ลงเวลา';
    var why = HRCF_STAGE_[stage], d = [why];
    var msg = purClean_(i.msg || '', 200); if (msg && msg !== why) d.push(msg);
    var hint = purClean_(i.hint || '', 80); if (hint) d.push('กล้อง: ' + hint);
    if (Number(i.ms) > 0) d.push('หลังกด ' + Math.round(Number(i.ms) / 1000) + ' วินาที');
    if (i.dev) d.push(purClean_(i.dev, 40));
    if (how === 'key') d.push('ยืนยันตัวตนด้วยกุญแจเครื่อง');
    else if (how === 'device') d.push('⚠ ยืนยันตัวตนไม่ได้ — ชื่อจากข้อมูลที่จำไว้ในมือถือ');
    // 10/12/69 (เคสมิ้ว): ลงเวลาเข้า 10:15 แล้วเปิดหน้าอีกครั้ง 10:16 → LINE ยืนยันช้า → เคยแจ้ง "ลงเวลาไม่สำเร็จ" ทั้งที่ลงแล้ว
    // ลงเวลาวันนี้ไปแล้ว = บันทึกประวัติไว้ แต่ไม่ส่ง LINE (เปิดหน้า / เข้างาน: มีเวลาเข้าหรือออกแล้ว · ออกงาน: มีเวลาออกแล้ว)
    var done = emp ? hrcfDone_(b, emp.id, i.kind, stage) : '';
    if (done) d.push(done + ' — ไม่แจ้ง LINE');
    hrcLog_({ b: b, u: u, emp: emp, action: act, ok: false, detail: d.join(' · ') });
    var sent = false;
    if (emp && !done && !(stage === 'cancel' && !hint))   // 10/12/69: เปิดหน้าแล้วยืนยัน LINE ไม่ได้ ก็แจ้งด้วย (ลงเวลาไม่ได้เพราะระบบ)
    sent = hrcfNotify_(emp, { kind: i.kind, why: why, msg: msg, hint: hint, how: how });
    return { ok: true, sent: sent };
  } catch (x) { return { ok: false }; }
}
// เวลาวันนี้ของคนนี้ (จำไว้ใน cache ก่อน · ไม่มี = อ่านแถวเดียวในชีต) → ข้อความ "ลงเวลาเข้างานแล้ว HH:MM น." หรือ '' = ยังไม่ได้ลง
function hrcfDone_(b, empId, kind, stage) {
  try {
    var date = purToday_(), rec = hrcRecGet_(empId, date);
    if (rec === undefined) { var rid = 'F' + date.replace(/-/g, '') + '_' + empId; rec = hrcRowOut_(hrcFindRow_(b.ss, rid, hrcRowHint_(rid))); hrcPutRec_(empId, date, rec); }
    if (!rec) return '';
    if (rec.timeOut) return 'ลงเวลาออกงานแล้ว ' + rec.timeOut + ' น.';
    if (kind !== 'out' && rec.timeIn) return 'ลงเวลาเข้างานแล้ว ' + rec.timeIn + ' น.';
    return '';
  } catch (e) { return ''; }
}
// เรียกจาก hrClockPunch ด้วย (ระบบไม่รับ: หน้าไม่ตรง / นอกพื้นที่ / GPS ไม่แม่น …) — ไม่แจ้งกรณีลงเวลาไปแล้ว
function hrcfNotify_(emp, f) {
  try {
    if (!emp || !hrnWants_('clockFail')) return false;
    if (/^วันนี้ลงเวลา.*ไปแล้ว/.test(f.msg || '')) return false;
    var C = CacheService.getScriptCache(), k = 'HRCF_N_' + emp.id;
    if (C.get(k) || !hrcfCount_('HRCF_N_ALL', 40, 3600)) return false;
    C.put(k, '1', HRCF_NOTIFY_MIN_ * 60);
    var img = ''; try { img = hrnEmpPhotos_([emp.id])[emp.id] || ''; } catch (e) {}
    var r = hrnSend_('clockFail', [hrnFailFlex_(emp, f, img)]);
    return !!(r && r.ok && r.n);
  } catch (e) { return false; }
}
