// ==================== ฝ่ายบุคคล — ลงเวลาด้วยใบหน้า + GPS ผ่าน LINE (ผู้ใช้ขอ 27/11/69) ====================
//
// พนักงานออฟฟิศกดปุ่ม "ลงเวลา" ในเมนู LINE OA ของฝ่ายบุคคล → หน้า LIFF clock.html (repo Department)
//   ครั้งแรก: เลือกชื่อตัวเอง (เฉพาะคนที่ HR เปิดให้ใช้) แล้วถ่ายหน้าเองจนระบบมั่นใจ → เก็บ "รหัสใบหน้า" (ตัวเลข 128 ค่า × หลายรูป)
//   ทุกวัน: ตรวจตำแหน่ง (ต้องอยู่ในรัศมีจุดลงเวลา) → สแกนหน้า + กะพริบตา → บันทึกเวลาเข้า / ออก + รูปที่ถ่าย
// เทียบใบหน้าที่เซิร์ฟเวอร์เท่านั้น (รหัสใบหน้าที่ลงทะเบียนไว้ไม่ส่งออกไปที่หน้าเว็บ) · เวลาใช้เวลาของเซิร์ฟเวอร์ ไม่ใช่ของมือถือ
// ผลลงแท็บ "ลงเวลา" (แถว F<วันที่>_<รหัสพนักงาน>) เหมือนข้อมูลเครื่องสแกน → มาสายลงแท็บการลาอัตโนมัติ (hrtSyncLeaves_)
// ตั้งค่า (หน้าตั้งค่าฝ่ายบุคคล): Script Property HR_CLOCK_LIFF_ID · hr_settings clockCfg = {lat, lng, radius, maxAcc, inTime, outMonThu, outFri, emps}
// รูปที่ถ่ายเก็บในโฟลเดอร์ฝ่ายบุคคล / "รูปลงเวลา" (ไม่เปิดสาธารณะ) · ข้อมูลใบหน้าเป็นข้อมูลอ่อนไหว (PDPA) — HR ลบได้ทุกเมื่อ

var HRF_TABLE_ = { tab: 'ใบหน้าลงเวลา', cols: [
  ['id', 'รหัส'], ['empId', 'รหัสพนักงานในระบบ'], ['name', 'ชื่อ'], ['lineUserId', 'บัญชี LINE'], ['lineName', 'ชื่อใน LINE'],
  ['faces', 'รหัสใบหน้า'], ['photo', 'รูปตอนลงทะเบียน'], ['enrolledAt', 'ลงทะเบียนเมื่อ'], ['lastUsedAt', 'ใช้ล่าสุด']] };
var HRC_SRC_ = 'ใบหน้า';
var HRC_MATCH_ = 0.54;      // ผู้ใช้ขอ 7/12/69: ตรง 55% ขึ้นไปก็ผ่าน (hrcScore_ = (1 − ระยะ ÷ 1.2) × 100 → 0.54 = 55%) · ก่อนหน้า 0.36 (70%, 1/12/69) · เดิม 0.45 (63%)
var HRC_OTHER_PCT_ = 95;    // ลงทะเบียนใหม่: ไม่รับเมื่อหน้าตรงกับคนที่ลงทะเบียนแล้ว ≥ 95% (ฝ่ายบุคคลขอ 3/12/69; เดิม 100%) · ใกล้ ≥ 70% ยังลงได้แต่บันทึกเตือนในประวัติ
var HRC_CFG_DEFAULT_ = { lat: '', lng: '', radius: 200, maxAcc: 100, inTime: '07:00', outMonThu: '18:00', outFri: '16:00', emps: [] };

// คอลัมน์รูป / ตำแหน่ง / ความตรงของหน้า อยู่ใน HRT_TABLE_ (HrTime.gs) — ห้ามมีโค้ดนอกฟังก์ชันที่อ้างไฟล์อื่น (ลำดับโหลดไฟล์ไม่แน่นอน)

function hrcBook_() {
  var dept = findDept_('HR');
  if (!dept) throw new Error('ไม่พบฝ่ายบุคคล');
  hrRegister_(); PUR_TABLES_.hr_time = HRT_TABLE_; PUR_TABLES_.hr_faces = HRF_TABLE_;
  PUR_NUM_KEYS_.lateMin = 1; PUR_NUM_KEYS_.earlyMin = 1;
  var o = { dept: dept };
  // เปิดชีตจริงเมื่อใช้เท่านั้น (เปิดชีตใช้เวลา ~1 วินาที · หน้าลงเวลาอ่านจากฐานข้อมูลสำเนา — ผู้ใช้ขอให้เร็ว 28/11/69)
  Object.defineProperty(o, 'ss', { get: function () { if (!o._ss) o._ss = purBook_(dept); return o._ss; } });
  // อ่านจากฐานข้อมูลสำเนาของฝ่ายบุคคล (Supabase) ถ้าเชื่อมไว้ — เร็วกว่าอ่านชีต · บันทึกยังลงชีตเสมอ (ผู้ใช้ย้ายข้อมูล HR ไป Supabase 27/11/69)
  o.rb = function () { if (!o._rb) o._rb = hrReadBook_(dept, function () { PUR_TABLES_.hr_time = HRT_TABLE_; PUR_TABLES_.hr_faces = HRF_TABLE_; PUR_NUM_KEYS_.lateMin = 1; PUR_NUM_KEYS_.earlyMin = 1; }); return o._rb; };
  return o;
}
function hrcLiffId_() { return props_().getProperty('HR_CLOCK_LIFF_ID') || ''; }
function hrcCfg_(ss) {
  var row = purRead_(ss, 'hr_settings').filter(function (x) { return x.id === 'clockCfg'; })[0], c = {};
  try { c = JSON.parse((row && row.value) || '{}') || {}; } catch (e) { c = {}; }
  var o = {}; Object.keys(HRC_CFG_DEFAULT_).forEach(function (k) { o[k] = c[k] != null && c[k] !== '' ? c[k] : HRC_CFG_DEFAULT_[k]; });
  if (!Array.isArray(o.emps)) o.emps = [];
  o.scheds = Array.isArray(c.scheds) ? c.scheds : [];
  o.empSched = c.empSched && typeof c.empSched === 'object' && !Array.isArray(c.empSched) ? c.empSched : {};
  return o;
}
function hrcWriteCfg_(ss, cfg) {
  var r = purRead_(ss, 'hr_settings').filter(function (x) { return x.id === 'clockCfg'; })[0];
  purWrite_(ss, 'hr_settings', r ? Object.assign(r, { value: JSON.stringify(cfg) }) : { id: 'clockCfg', value: JSON.stringify(cfg) });
}
function hrcUser_(idToken) {
  var L = hrcLiffId_();
  if (!L) throw new Error('ฝ่ายบุคคลยังไม่ได้ตั้งค่าหน้าลงเวลา');
  if (!idToken) throw new Error('กรุณาเปิดหน้านี้จากปุ่ม "ลงเวลา" ในแอป LINE');
  // ID token เดิมตรวจแล้วจำไว้ 10 นาที (เปิดหน้า → ลงทะเบียน / สแกน ไม่ต้องถาม LINE ซ้ำ)
  var key = 'HRCU_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(idToken))).slice(0, 40), c = CacheService.getScriptCache(), hit = c.get(key);
  if (hit) try { return JSON.parse(hit); } catch (e) {}
  var res = UrlFetchApp.fetch('https://api.line.me/oauth2/v2.1/verify', { method: 'post', payload: { id_token: String(idToken), client_id: L.split('-')[0] }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('ยืนยันตัวตน LINE ไม่ผ่าน — ปิดหน้านี้แล้วกดปุ่ม "ลงเวลา" ใหม่');
  var j = JSON.parse(res.getContentText()), u = { id: j.sub, name: j.name || '' };
  var ttl = Math.min(600, Math.floor((Number(j.exp) * 1000 - Date.now()) / 1000));
  if (ttl > 30) try { c.put(key, JSON.stringify(u), ttl); } catch (e) {}
  return u;
}
// ลงเวลาโดยไม่รอ LINE (ผู้ใช้ขอ 10/12/69): มือถือที่เคยยืนยัน LINE แล้วมี "กุญแจเครื่อง" (uid.exp.hmac, 3 วัน, HrClockFail.gs hrcfKeyUid_)
// LINE ตอบช้า → หน้าลงเวลาส่งกุญแจมาแทน ID token · ยังต้องผ่านใบหน้า + GPS ที่เซิร์ฟเวอร์ตามเดิม
function hrcWho_(t, C) {
  var s = String(t || '');
  if (/^U[0-9a-f]{32}\.\d{10}\./.test(s)) {
    var uid = hrcfKeyUid_(s);
    if (!uid) throw new Error('ยืนยันบัญชี LINE ไม่ได้ — ปิดหน้านี้ แล้วกดเมนู "ลงเวลา" ในแอป LINE ใหม่');
    if (C) C.key = 1;
    return { id: uid, name: '' };
  }
  return hrcUser_(t);
}
function hrcFaces_(row) { try { var a = JSON.parse(row.faces || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function hrcDesc_(d) {
  if (!Array.isArray(d) || d.length !== 128) return null;
  var o = d.map(Number);
  return o.every(function (x) { return isFinite(x) && Math.abs(x) < 2; }) ? o : null;
}
function hrcDist_(a, b) { var s = 0; for (var i = 0; i < 128; i++) { var t = a[i] - b[i]; s += t * t; } return Math.sqrt(s); }
function hrcBest_(faces, d) { var m = 9; faces.forEach(function (f) { var x = hrcDist_(f, d); if (x < m) m = x; }); return m; }
function hrcScore_(dist) { return Math.max(0, Math.min(100, Math.round((1 - dist / 1.2) * 100))); }   // แสดงเป็น % ให้คนอ่านง่าย
function hrcMeters_(lat1, lng1, lat2, lng2) {
  var R = 6371000, r = Math.PI / 180, dLat = (lat2 - lat1) * r, dLng = (lng2 - lng1) * r;
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}
function hrcMin_(t) { var m = String(t || '').match(/^(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }
// เวลาทำงานเฉพาะคน (ผู้ใช้ขอ 7/12/69: คนที่ลงเวลาในเวลาอื่นที่ไม่ใช่เวลาปกติ)
// clockCfg.scheds = [{ id, name, days: [null | { in, out }] × 7 (0 = อาทิตย์ … 6 = เสาร์) }] · clockCfg.empSched = { empId: id }
// คนที่ไม่มีเวลาเฉพาะ = ใช้เวลาปกติของบริษัท · ยังไม่รองรับกะข้ามคืน (เวลาออกต้องหลังเวลาเข้าในวันเดียวกัน)
function hrcSchedOf_(cfg, empId) {
  var sid = empId && cfg && cfg.empSched ? cfg.empSched[empId] : '';
  if (!sid) return null;
  return (cfg.scheds || []).filter(function (s) { return s && s.id === sid; })[0] || null;
}
// เวลาเข้า-ออกของวันนั้น: จ-พฤ เข้า inTime ออก outMonThu · ศ ออก outFri · ส-อา ไม่ใช่วันทำงาน · คนที่มีเวลาเฉพาะ = ตามเวลาของคนนั้น
function hrcDay_(cfg, date, empId) {
  var d = purToDate_(date), wd = d ? d.getDay() : 1, s = hrcSchedOf_(cfg, empId);
  if (s) { var x = (s.days || [])[wd]; return x && x.in && x.out ? { work: true, inT: x.in, outT: x.out, sched: s.name } : { work: false, inT: '', outT: '', sched: s.name }; }
  if (wd === 0 || wd === 6) return { work: false, inT: '', outT: '' };
  return { work: true, inT: cfg.inTime, outT: wd === 5 ? cfg.outFri : cfg.outMonThu };
}
function hrcFolder_(dept) {
  var folderId = deptConfig_(dept.key).folderId, parent = null, name = 'รูปลงเวลา';
  if (folderId) try { parent = DriveApp.getFolderById(folderId); parent.getName(); } catch (e) { parent = null; }
  if (!parent) { parent = DriveApp.getRootFolder(); name = 'รูปลงเวลา (ฝ่ายบุคคล)'; }
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function hrcSavePhoto_(dept, b64, name) {
  var s = String(b64 || '').replace(/^data:image\/jpeg;base64,/, '');
  if (!s || s.length > 1500000 || !/^[A-Za-z0-9+\/=]+$/.test(s)) return '';
  try { return hrcFolder_(dept).createFile(Utilities.newBlob(Utilities.base64Decode(s), 'image/jpeg', name + '.jpg')).getId(); } catch (e) { return ''; }
}
function hrcEmpOut_(e) { return { id: e.id, name: e.fullName || '', nick: e.nickname || '', pos: e.position || '', group: e.group || '' }; }
// หาแถววันนี้ในชีตด้วย TextFinder (ไม่ต้องอ่านทั้งแท็บลงเวลา ซึ่งมีข้อมูลเครื่องสแกนหลายพันแถว)
// hint = เลขแถวที่จำไว้ (hrcRowHint_) → อ่านแถวนั้นแถวเดียว ถ้ารหัสตรงใช้เลย (เร็วกว่าค้น) · ไม่ตรง = ค้นใหม่
function hrcRowAt_(sh, n) {
  var w = sh.getLastColumn(), head = sh.getRange(1, 1, 1, w).getValues()[0].map(String), v = sh.getRange(n, 1, 1, w).getValues()[0], o = { _row: n };
  HRT_TABLE_.cols.forEach(function (c) { var i = head.indexOf(c[1]); if (i < 0) return; var x = v[i]; o[c[0]] = x instanceof Date ? (c[0] === 'date' ? purFmtDate_(x) : Utilities.formatDate(x, PUR_TZ_, c[0] === 'importedAt' || c[0] === 'editedAt' ? 'yyyy-MM-dd HH:mm:ss' : 'HH:mm')) : (x == null ? '' : String(x)); });
  o.lateMin = Number(o.lateMin) || 0; o.earlyMin = Number(o.earlyMin) || 0;
  return o;
}
function hrcFindRow_(ss, id, hint) {
  var sh = ss.getSheetByName(HRT_TABLE_.tab);
  if (!sh || sh.getLastRow() < 2) return null;
  if (hint > 1 && hint <= sh.getLastRow() && String(sh.getRange(hint, 1).getValue()) === id) return hrcRowAt_(sh, hint);
  var cell = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
  if (!cell) return null;
  hrcPutHint_(id, cell.getRow());
  return hrcRowAt_(sh, cell.getRow());
}
// เลขแถวของแถววันนี้ (จำไว้ 6 ชม. · นำเข้าไฟล์ / แก้ / ลบแถว = HRC_RV ใหม่ → ไม่ใช้เลขเก่า)
function hrcHintKey_(id) { return 'HRCW_' + id + '_' + hrcVer_('HRC_RV'); }
function hrcRowHint_(id) { try { return Number(CacheService.getScriptCache().get(hrcHintKey_(id))) || 0; } catch (e) { return 0; } }
function hrcPutHint_(id, n) { try { if (n > 1) CacheService.getScriptCache().put(hrcHintKey_(id), String(n), 21600); } catch (e) {} }
// ข้อมูลคนที่ลงทะเบียนแล้ว (ชื่อ / รหัสใบหน้า / จุดลงเวลา / รหัสเครื่องสแกนนิ้วของคนนี้) จำไว้ 6 ชม. — เปิดหน้า / สแกน / ทดสอบ ไม่ต้องอ่านข้อมูลซ้ำ
// ค่าใหม่ทันทีเมื่อ HR แก้ค่าตั้ง / ลงทะเบียน / ล้างใบหน้า / แก้ข้อมูลพนักงาน / ลาออก (HRC_VER) หรือจับคู่รายชื่อ / นำเข้า / แก้เวลา (HRC_RV)
function hrcProfile_(b, uid) {
  var C = CacheService.getScriptCache(), k = 'HRCF_' + uid + '_' + hrcVer_('HRC_VER') + '_' + hrcVer_('HRC_RV'), hit = C.get(k);
  if (hit) try { return hit === '-' ? null : JSON.parse(hit); } catch (e) {}
  var rb = b.rb(), cfg = hrcCfg_(rb), me = purRead_(rb, 'hr_faces').filter(function (f) { return f.lineUserId === uid; })[0], p = null;
  if (me) {
    var e = hrById_(purRead_(rb, 'hr_emps'), me.empId), tm = hrtMap_(rb);
    p = { cfg: cfg, faces: hrcFaces_(me), enrolledAt: String(me.enrolledAt || ''), empId: me.empId,
      emp: e ? { id: e.id, fullName: e.fullName || '', nickname: e.nickname || '', position: e.position || '', group: e.group || '', status: e.status || '' } : null,
      fingers: Object.keys(tm).filter(function (m) { return tm[m] === me.empId; }) };
  }
  try { C.put(k, p ? JSON.stringify(p) : '-', 21600); } catch (e) {}
  return p;
}
function hrcRecGet_(empId, date) {
  try { var v = CacheService.getScriptCache().get(hrcRecKey_(empId, date)); return v == null ? undefined : (v === '-' ? null : JSON.parse(v)); } catch (e) { return undefined; }
}
// มาสายจากการสแกนหน้า: คนที่ไม่มีเครื่องสแกนนิ้ว = ลงรายการมาสายใหม่ได้เลย (เข้างานได้วันละครั้ง จึงยังไม่มีรายการของวันนั้น) ไม่ต้องอ่านแท็บการลาทั้งแท็บ
// คนที่จับคู่เครื่องสแกนนิ้วไว้ด้วย = รวมเวลาทั้ง 2 ทางแบบเดิม (hrtSyncLeaves_)
function hrcLeavesAfterIn_(ss, row, now, fingers) {
  if (fingers && fingers.length) { hrtSyncLeaves_(ss, [row], now); return; }
  if (row.dayStatus === 'วันหยุด' || !(Number(row.lateMin) > 0)) return;
  purWrite_(ss, 'hr_leaves', hrtLateLeave_(row, now));
}
// inPh / outPh = มีรูปที่ถ่ายตอนลงเวลา (ให้พนักงานกด "ดูรูป" ของตัวเองได้, ผู้ใช้ขอ 30/11/69) — ไม่ส่งรหัสไฟล์ออกไป
function hrcRowOut_(r) { return r ? { timeIn: r.timeIn || '', timeOut: r.timeOut || '', lateMin: Number(r.lateMin) || 0, earlyMin: Number(r.earlyMin) || 0, inPh: !!r.inPhoto, outPh: !!r.outPhoto } : null; }

// ปุ่ม "ขอลา" ในเมนู LINE (ผู้ใช้ขอ 27/11/69): เปิดแบบฟอร์มขอลาเดิม · คนที่ลงทะเบียนหน้าแล้ว = เลือกชื่อให้เลย (e=)
function hrcLeaveUrl_(empId) { return HR_FORM_URL_ + '?k=' + encodeURIComponent(hrFormKey_()) + (empId ? '&e=' + encodeURIComponent(empId) : ''); }
// ---------- หน้า LIFF (ไม่มีรหัสผ่าน — ยืนยันตัวตนด้วย LINE) ----------
function hrClockInfo() { return { ok: true, liffId: hrcLiffId_() }; }   // LIFF ID ไม่ใช่ความลับ
// ทางลัดเปิดหน้า (ผู้ใช้ขอ 28/11/69: เข้าหน้าลงเวลาต้องไม่เกิน 1–2 วินาที): ข้อมูลคน + จุดลงเวลาของคนที่ลงทะเบียนแล้ว จำไว้ใน cache 6 ชม.
// (ล้างเมื่อ HR แก้ค่าตั้ง / ลงทะเบียน / ล้างใบหน้า = HRC_VER) · เวลาเข้า-ออกวันนี้จำแยก (HRCR_ · เขียนตอนสแกน · HR แก้ / นำเข้าไฟล์ = HRC_RV ใหม่)
function hrcVer_(k) { return props_().getProperty(k) || '0'; }
function hrcBump_(k) { try { props_().setProperty(k || 'HRC_VER', String(Date.now())); } catch (e) { return; } try { hrcePushMeta_(); } catch (e) {} if ((k || 'HRC_VER') !== 'HRC_LV') hrcWarmMark_(); }   // + ส่งข้อมูลทุกคนให้ Supabase ใหม่ใน 1 นาที (hrcWarm_, HrClockSync.gs)   // แจ้ง Supabase ทันที (HrClockEdge.gs)
function hrcRecKey_(empId, date) { return 'HRCR2_' + empId + '_' + date + '_' + hrcVer_('HRC_RV'); }
function hrcPutRec_(empId, date, rec) { try { CacheService.getScriptCache().put(hrcRecKey_(empId, date), rec ? JSON.stringify(rec) : '-', 21600); } catch (e) {} }
// opt.push = หน้าเว็บถาม Supabase แล้วได้คำตอบว่าข้อมูลยังไม่ทันสมัย → คำนวณใหม่แล้วส่งให้ Supabase (HrClockEdge.gs) · ผลมี edge = ที่อยู่ Edge Function
function hrClockInit(idToken, opt) {
  try {
    var u = hrcUser_(idToken), today = purToday_(), C = CacheService.getScriptCache(), ver0 = hrcVer_('HRC_VER'), rv0 = hrcVer_('HRC_RV'), pk = 'HRCP_' + u.id + '_' + ver0 + '_' + today;
    var push = !!(opt && opt.push), edge = hrceUrl_();
    var hit = push ? null : C.get(pk);
    if (hit) try {
      var p = JSON.parse(hit), rv = C.get(hrcRecKey_(p.emp.id, today));
      if (rv != null) { p.rec = rv === '-' ? null : JSON.parse(rv); p.now = purNow_().slice(11, 16); p.fast = true; p.edge = edge; return p; }
    } catch (e) {}
    // คนที่ยังไม่ลงทะเบียน: รายชื่อให้เลือก + บัญชี LINE ที่ลงทะเบียนแล้ว จำไว้ (ล้างเมื่อมีคนลงทะเบียน / HR แก้ค่าตั้ง = HRC_VER)
    var lk = 'HRCL_' + hrcVer_('HRC_VER') + '_' + today, lh = C.get(lk);
    if (lh) try {
      var L = JSON.parse(lh);
      if (!L.users[u.id]) return Object.assign(L.base, { now: purNow_().slice(11, 16), registered: false, lineName: u.name, people: L.people, leaveUrl: hrcLeaveUrl_(''), fast: true, edge: edge });
    } catch (e) {}
    var b = hrcBook_(), me = hrcProfile_(b, u.id), cfg = me ? me.cfg : hrcCfg_(b.rb());
    var day = hrcDay_(cfg, today, me ? me.empId : ''), base = { ok: true, today: today, now: purNow_().slice(11, 16), day: day,
      geo: { set: !!(cfg.lat && cfg.lng), lat: Number(cfg.lat) || 0, lng: Number(cfg.lng) || 0, radius: Number(cfg.radius) || 200, maxAcc: Number(cfg.maxAcc) || 100 } };
    if (me) {
      var emp = me.emp;
      if (!emp || emp.status === 'ลาออก') return Object.assign(base, { registered: false, blocked: 'บัญชีนี้ไม่ได้อยู่ในรายชื่อพนักงานที่ทำงานอยู่ — ติดต่อฝ่ายบุคคล' });
      var out = Object.assign(base, { registered: true, emp: hrcEmpOut_(emp), leaveUrl: hrcLeaveUrl_(emp.id) }), rec = hrcRecGet_(emp.id, today);
      // เวลาวันนี้: ที่จำไว้ก่อน · ไม่มี = หาแถววันนี้แถวเดียวในชีต (เดิมอ่านทั้งแท็บลงเวลา ~5 วินาทีหลังมีคนสแกน)
      if (rec === undefined) { var rid = 'F' + today.replace(/-/g, '') + '_' + emp.id; rec = hrcRowOut_(hrcFindRow_(b.ss, rid, hrcRowHint_(rid))); hrcPutRec_(emp.id, today, rec); }
      try { C.put(pk, JSON.stringify(out), 21600); } catch (e) {}
      if (edge) try { hrcePushState_(u.id, out, rec, today, cfg, ver0, rv0); hrcePushKit_(u.id, me, cfg, ver0, rv0); } catch (e) {}   // ครั้งต่อไปเปิด + ลงเวลาจาก Supabase ได้เลย (HrClockSync.gs)
      return Object.assign(out, { rec: rec, edge: edge });
    }
    var ss = b.rb();
    var used = {}, users = {}; purRead_(ss, 'hr_faces').forEach(function (f) { used[f.empId] = 1; if (f.lineUserId) users[f.lineUserId] = f.empId; });
    var allow = {}; cfg.emps.forEach(function (id) { allow[id] = 1; });
    var list = purRead_(ss, 'hr_emps').filter(function (e) { return allow[e.id] && e.status !== 'ลาออก' && !used[e.id]; }).map(hrcEmpOut_)
      .sort(function (a, b) { return (a.nick || a.name).localeCompare(b.nick || b.name, 'th'); });
    try { C.put(lk, JSON.stringify({ base: base, people: list, users: users }), 21600); } catch (e) {}
    return Object.assign(base, { registered: false, lineName: u.name, people: list, leaveUrl: hrcLeaveUrl_(''), edge: edge });
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
}
// ลงทะเบียนใบหน้าครั้งแรก: descs = รหัสใบหน้าหลายรูปที่หน้าเว็บถ่ายจนมั่นใจ (3–8 รูป)
// redo = ลงทะเบียนใหม่ทับของเดิมของตัวเอง ภายใน 30 นาทีหลังลงทะเบียน (ทดสอบสแกนแล้วไม่ผ่าน, ผู้ใช้ขอ 29/11/69)
function hrClockEnroll(idToken, empId, descs, photo, redo) {
  var res = hrcEnroll_(idToken, empId, descs, photo, redo);
  try {   // ประวัติการใช้งาน (ผู้ใช้ขอ 7/12/69)
    var u = hrcUser_(idToken), e = res.emp || {};
    if (!res.ok) { var p = purRead_(hrcBook_().rb(), 'hr_emps').filter(function (x) { return x.id === String(empId); })[0]; if (p) e = { id: p.id, name: p.fullName }; }
    hrcLog_({ u: u, emp: e, action: redo ? 'ลงทะเบียนใบหน้าใหม่' : 'ลงทะเบียนใบหน้า', ok: !!res.ok, detail: res.ok ? 'ลงทะเบียนสำเร็จ' : res.error });
  } catch (x) {}
  return res;
}
function hrcEnroll_(idToken, empId, descs, photo, redo) {
  try {
    var u = hrcUser_(idToken), b = hrcBook_();
    var list = (Array.isArray(descs) ? descs : []).map(hrcDesc_).filter(Boolean);
    if (list.length < 3 || list.length > 8) return { ok: false, error: 'ข้อมูลใบหน้าไม่ครบ — ถ่ายใหม่อีกครั้ง' };
    for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++)
      if (hrcDist_(list[i], list[j]) > 0.5) return { ok: false, error: 'รูปที่ถ่ายไม่ใช่หน้าเดียวกันทั้งหมด — ถ่ายใหม่คนเดียวในกล้อง' };
    return purLocked_(function () {
      // อ่านจากฐานข้อมูลสำเนา (Supabase) — เดิมอ่านชีตตรง 3 แท็บ + เก็บรูปลง Drive ใช้ ~7 วินาที (ผู้ใช้บอกว่าลงทะเบียนนานเกิน 10 วินาที 3/12/69)
      var rb = b.rb(), cfg = hrcCfg_(rb), faces = purRead_(rb, 'hr_faces');
      if (cfg.emps.indexOf(String(empId)) < 0) return { ok: false, error: 'ชื่อนี้ยังไม่ได้เปิดให้ลงเวลาด้วยใบหน้า — ติดต่อฝ่ายบุคคล' };
      var emp = hrById_(purRead_(rb, 'hr_emps'), String(empId));
      if (!emp || emp.status === 'ลาออก') return { ok: false, error: 'ไม่พบชื่อนี้ในทะเบียนพนักงาน' };
      var mine = faces.filter(function (f) { return f.lineUserId === u.id; })[0];
      if (mine && !(redo && mine.empId === emp.id && hrcRecent_(mine))) return { ok: false, error: redo ? 'ลงทะเบียนใหม่ได้ภายใน 30 นาทีหลังลงทะเบียนเท่านั้น — แจ้งฝ่ายบุคคลให้ล้างข้อมูลใบหน้า' : 'บัญชี LINE นี้ลงทะเบียนไว้แล้ว — ปิดแล้วเปิดหน้าใหม่' };
      if (!mine && faces.some(function (f) { return f.empId === emp.id; })) return { ok: false, error: 'ชื่อนี้มีคนลงทะเบียนไว้แล้ว — ถ้าไม่ใช่คุณ แจ้งฝ่ายบุคคลให้ล้างข้อมูล' };
      // หาคนที่หน้าใกล้ที่สุด → ไม่รับเมื่อตรง ≥ 95% (ฝ่ายบุคคลขอ 3/12/69) · ใกล้ ≥ 70% ลงได้แต่บันทึกเตือนในประวัติ
      var dup = null, dupD = 9;
      faces.forEach(function (f) { if (mine && f.empId === mine.empId) return; var fs = hrcFaces_(f); list.forEach(function (d) { var x = hrcBest_(fs, d); if (x < dupD) { dupD = x; dup = f; } }); });
      if (dup && hrcScore_(dupD) >= HRC_OTHER_PCT_) {
        try { purLogWrite_(b.ss, 'ลงทะเบียนใบหน้าไม่สำเร็จ (หน้าซ้ำ)', 'hr_faces', emp.id, (emp.nickname || emp.fullName) + ' · LINE ' + purClean_(u.name, 60) + ' → ใกล้กับ ' + dup.name + ' (ตรง ' + hrcScore_(dupD) + '%)'); } catch (e) {}
        return { ok: false, error: 'ใบหน้านี้ลงทะเบียนเป็นชื่ออื่นไว้แล้ว — ติดต่อฝ่ายบุคคล' };
      }
      var ss = b.ss, now = purNow_();
      // ลงทะเบียนใหม่ (redo) = เขียนทับแถวเดิม (เดิมเพิ่มแถวใหม่ แล้วระบบยังใช้แถวเก่า) · หาเลขแถวจริงจากชีต
      var old = mine ? purRead_(ss, 'hr_faces').filter(function (f) { return f.lineUserId === u.id; })[0] : null;
      var pid = hrcSavePunchPhoto_(b.dept, photo, (emp.nickname || emp.fullName) + '_ลงทะเบียนใบหน้า_' + now.slice(0, 10), 'enroll_' + emp.id);
      if (old && old.photo && old.photo !== pid) hrcTrashPhoto_(old.photo);
      purWrite_(ss, 'hr_faces', { _row: old ? old._row : 0, id: emp.id, empId: emp.id, name: emp.fullName, lineUserId: u.id, lineName: purClean_(u.name, 80),
        faces: JSON.stringify(list.map(function (d) { return d.map(function (x) { return Math.round(x * 10000) / 10000; }); })), photo: pid, enrolledAt: now, lastUsedAt: '' });
      purLogWrite_(ss, mine ? 'ลงทะเบียนใบหน้าใหม่ (หลังทดสอบไม่ผ่าน)' : 'ลงทะเบียนใบหน้าลงเวลา', 'hr_faces', emp.id, (emp.nickname || emp.fullName) + ' · LINE ' + u.name + ' · ' + list.length + ' รูป' + (dup && dupD < HRC_MATCH_ ? ' · ⚠ หน้าใกล้กับ ' + dup.name + ' (ตรง ' + hrcScore_(dupD) + '%)' : ''));
      hrcBump_('HRC_VER');
      rcTouchDept_('HR');
      return { ok: true, emp: hrcEmpOut_(emp) };
    });
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
}
function hrcRecent_(f) { var t = new Date(String(f.enrolledAt || '').replace(' ', 'T') + '+07:00').getTime(); return isFinite(t) && Date.now() - t < 30 * 60000; }
// ทดสอบสแกน (ไม่บันทึกเวลา): เทียบใบหน้ากับที่ลงทะเบียนไว้ที่เซิร์ฟเวอร์ — ให้พนักงานรู้ว่าใช้ได้จริง (ผู้ใช้ขอ 29/11/69)
function hrClockTest(idToken, desc) {
  try {
    var u = hrcUser_(idToken), d = hrcDesc_(desc);
    if (!d) return { ok: false, error: 'อ่านใบหน้าไม่ได้ — ทดสอบใหม่อีกครั้ง' };
    var b = hrcBook_(), me = hrcProfile_(b, u.id);
    if (!me) return { ok: false, error: 'ยังไม่ได้ลงทะเบียนใบหน้า — ปิดแล้วเปิดหน้าใหม่' };
    var dist = hrcBest_(me.faces, d), ok = dist <= HRC_MATCH_;
    hrcLog_({ b: b, u: u, emp: me.emp, action: 'ทดสอบสแกนหน้า', ok: ok, detail: (ok ? 'ระบบจำหน้าได้' : 'ระบบจำหน้าไม่ได้') + ' · หน้าตรง ' + hrcScore_(dist) + '%' });
    return { ok: true, match: ok, score: hrcScore_(dist), canRedo: hrcRecent_(me) };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
}
// เวลาตอนกดปุ่มสแกน (ผู้ใช้ห่วงว่าโหลดนานแล้วจะสาย 27/11/69): หน้าเว็บขอเวลานี้ทันทีที่กด → ลงเวลาตามเวลาที่กด ถ้าส่งผลภายใน 3 นาที
// เวลามาจากเซิร์ฟเวอร์ + ลายเซ็น (แก้เวลาในมือถือไม่ได้)
// เวลาที่หน้าลงเวลาใช้บนมือถือ (ผู้ใช้ถามว่าทำไมเข้าช้า 30/11/69) — ตัวเลขเวลาเท่านั้น ไม่มีข้อมูลส่วนตัว
function hrClockPerf(m) {
  try {
    var o = { at: Utilities.formatDate(new Date(), PUR_TZ_, 'dd/MM HH:mm:ss') };
    Object.keys(m || {}).slice(0, 20).forEach(function (k) { if (/^[a-zA-Z]{1,12}$/.test(k)) { var v = m[k]; o[k] = typeof v === 'number' ? Math.round(v) : String(v).slice(0, 40); } });
    var c = CacheService.getScriptCache(), list = JSON.parse(c.get('CLK_PERF') || '[]');
    list.unshift(o); c.put('CLK_PERF', JSON.stringify(list.slice(0, 30)), 21600);
  } catch (e) {}
  return { ok: true };
}
// เวลาที่ประทับไว้ใช้ได้ 6 นาที: สแกน 3 นาที + ดูรูป / ถ่ายใหม่ได้โดยเวลาไม่เปลี่ยน (ผู้ใช้ขอ 30/11/69)
var HRC_STAMP_MS_ = 360000;
function hrClockStamp() { var t = Date.now(); return { ok: true, t: t, s: hrSign_('clk|' + t) }; }
function hrcStampTime_(st) {
  var t = st && Number(st.t), age = Date.now() - t;
  if (!t || age < 0 || age > HRC_STAMP_MS_) return null;
  if (st.s === hrSign_('clk|' + t)) return new Date(t);
  // เวลาที่ Supabase ประทับให้ (มือถือลงเวลาผ่าน Supabase ไม่ได้ เลยมาลงที่นี่แทน — HrClockSync.gs)
  if (/^e\./.test(String(st.s || ''))) {
    var sec = hrcfSecret_(), sig = sec ? Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature('clk|' + t, sec)).replace(/=+$/, '') : '';
    if (sig && st.s === 'e.' + sig) return new Date(t);
  }
  return null;
}
// ลงเวลา: kind in | out · desc = รหัสใบหน้าตอนนี้ · geo = {lat, lng, acc} · live = กะพริบตาผ่าน (หน้าเว็บตรวจ)
function hrClockPunch(idToken, kind, desc, photo, geo, live, stamp) {
  HRC_PUNCHING_ = true;   // การเขียนแท็บลงเวลาในคำสั่งนี้ = การสแกนหน้า (hrcTimeMark_ ไม่นับ)
  if (kind === 'out' && Utilities.formatDate(new Date(), 'Asia/Bangkok', 'HH:mm') < HRC_PICK_) try { hrcSync_(); } catch (e) {}   // ก่อน 11:00 เท่านั้น (หลัง 11:00 ออกงานได้โดยไม่ต้องมีเวลาเข้า · ไม่ให้คิวเลิกงานช่วงเย็นช้า)   // เข้างานผ่าน Supabase แล้วยังไม่ได้คัดลอกลงชีต → คัดลอกก่อน (ไม่งั้นขึ้นว่ายังไม่ได้ลงเวลาเข้างาน · HrClockSync.gs)
  HRC_PUNCHING_ = true;
  var C = { tm: { t0: Date.now() } }, res = hrcPunch_(idToken, kind, desc, photo, geo, live, stamp, C);
  // ประวัติการใช้งาน (ผู้ใช้ขอ 7/12/69): ทุกครั้งที่กดลงเวลา ทั้งสำเร็จและไม่สำเร็จ
  var lg = null;
  if (C.u) {
    var act = kind === 'in' ? 'ลงเวลาเข้างาน' : kind === 'out' ? 'ลงเวลาออกงาน' : 'ลงเวลา', d = [];
    if (res.ok) { d.push(res.time + ' น.'); if (res.lateMin) d.push('สาย ' + res.lateMin + ' นาที'); if (res.earlyMin) d.push('ออกก่อน ' + res.earlyMin + ' นาที'); if (!res.work) d.push('วันหยุด'); }
    else d.push(res.error || 'ไม่สำเร็จ');
    if (C.score != null) d.push('หน้าตรง ' + C.score + '%');
    if (C.m != null) d.push('ห่างจุดลงเวลา ' + C.m + ' ม.');
    if (C.acc != null) d.push('GPS ±' + C.acc + ' ม.');
    if (C.key) d.push('LINE ตอบช้า — ยืนยันตัวตนด้วยกุญแจเครื่อง');
    lg = { u: { id: C.u.id, name: C.u.name || '' }, emp: C.emp, action: act, ok: !!res.ok, detail: d.join(' · ') };
  }
  // ลงเวลาสำเร็จ: ตอบมือถือทันที (ผู้ใช้ขอ 18/12/69: บันทึกช้า 5–10 วินาที) — งานที่ไม่ต้องรอ (จดประวัติ / แจ้ง Supabase / การ์ด LINE)
  // เก็บไว้ทำต่อตอนมือถือเรียก hrClockNotify(res.nq) ทันทีหลังได้คำตอบ (ไม่ได้รับภายใน 15 วินาที = ระบบทำเองจากคำสั่งอื่น / ตัวตั้งเวลา 1 นาที)
  if (res.ok) {
    var post = { log: lg, push: C.push || null };
    try { res.nq = hrnQueue_(C.emp, res, C.m, C.pid, post); } catch (e) { res.nq = ''; }
    if (!res.nq) hrnqPost_(post);   // เก็บงานไม่ได้ = ทำตอนนี้เลย
  } else {
    if (lg) hrcLog_(lg);
    if (C.emp) try { hrcfNotify_(C.emp, { kind: kind, why: HRCF_STAGE_.server, msg: res.error || '' }); } catch (e) {}   // สแกนไม่ผ่าน (HrClockFail.gs, 10/12/69)
  }
  if (C.u) res.logged = true;   // บันทึกในประวัติแล้ว (หรือจะบันทึกตามมา) — หน้าลงเวลาไม่ต้องส่งสาเหตุซ้ำ
  hrcPunchTime_(C, kind, res);
  return res;
}
// เวลาที่ใช้แต่ละขั้นตอนของการลงเวลา (ไว้ตรวจความเร็ว · deptPerfLog().punch) — ms นับจากเริ่มคำสั่ง
function hrcPunchTime_(C, kind, res) {
  try {
    var t = C.tm || {}, t0 = t.t0 || Date.now(), o = { at: Utilities.formatDate(new Date(), PUR_TZ_, 'dd/MM HH:mm:ss'), kind: kind, ok: res && res.ok ? 1 : 0 };
    ['who', 'prof', 'photo', 'open', 'lockWait', 'locked', 'write', 'unlock', 'late'].forEach(function (k) { if (t[k]) o[k] = t[k] - t0; });
    o.end = Date.now() - t0;
    if (res && !res.ok) o.err = String(res.error || '').slice(0, 40);
    var c = CacheService.getScriptCache(), list = JSON.parse(c.get('CLK_PUNCH') || '[]');
    list.unshift(o); c.put('CLK_PUNCH', JSON.stringify(list.slice(0, 40)), 21600);
  } catch (e) {}
}
// ผู้ใช้ขอ 7/12/69: ตั้งแต่ 11:00 น. คนที่ยังไม่ได้เช็คอิน เลือกเช็คเอาท์ได้เลย (ลืมเช็คอินตอนเช้า) → แถวมีแต่เวลาออก ไม่นับสาย · เช็คเอาท์แล้วเช็คอินทีหลังไม่ได้
var HRC_PICK_ = '11:00';
function hrcPunch_(idToken, kind, desc, photo, geo, live, stamp, C) {
  var pid = '', saved = false;
  try {
    var T = C.tm || (C.tm = {}), u = hrcWho_(idToken, C), b = hrcBook_(); C.u = u; C.b = b; T.who = Date.now();
    if (kind !== 'in' && kind !== 'out') return { ok: false, error: 'คำสั่งไม่ถูกต้อง' };
    var d = hrcDesc_(desc);
    if (!d) return { ok: false, error: 'อ่านใบหน้าไม่ได้ — สแกนใหม่อีกครั้ง' };
    if (!live) return { ok: false, error: 'ยังไม่ผ่านการกะพริบตา — สแกนใหม่อีกครั้ง' };
    // ผู้ใช้ขอให้เร็วขึ้น 3/12/69 (เดิม ~9 วินาที): ข้อมูลคน + ใบหน้า + จุดลงเวลา จำไว้แล้ว (hrcProfile_) · เทียบหน้า / ตำแหน่ง / อัปโหลดรูป ทำก่อนเข้าคิว
    // คิว (lock) มีแค่ หาแถว + บันทึกเวลา + มาสาย → ตอนเช้าที่สแกนพร้อมกันหลายคน ไม่ต้องรอกันนาน
    var me = hrcProfile_(b, u.id);
    if (!me) return { ok: false, error: 'ยังไม่ได้ลงทะเบียนใบหน้า — ปิดแล้วเปิดหน้าใหม่' };
    var emp = me.emp, cfg = me.cfg; C.emp = emp; T.prof = Date.now();
    if (!emp || emp.status === 'ลาออก') return { ok: false, error: 'บัญชีนี้ไม่ได้อยู่ในรายชื่อพนักงานที่ทำงานอยู่' };
    var dist = hrcBest_(me.faces, d); C.score = hrcScore_(dist);
    if (dist > HRC_MATCH_) return { ok: false, face: true, error: 'ใบหน้าไม่ตรงกับที่ลงทะเบียนไว้ — ถอดหน้ากาก / แว่นกันแดด หันหน้าตรงในที่สว่าง แล้วลองใหม่' };
    // ตำแหน่ง: ตรวจซ้ำที่เซิร์ฟเวอร์
    if (!(cfg.lat && cfg.lng)) return { ok: false, error: 'ฝ่ายบุคคลยังไม่ได้ตั้งจุดลงเวลา' };
    var g = geo || {}, lat = Number(g.lat), lng = Number(g.lng), acc = Math.round(Number(g.acc) || 9999); C.acc = acc;
    if (!isFinite(lat) || !isFinite(lng) || !lat) return { ok: false, error: 'ไม่ได้รับตำแหน่ง — เปิด GPS แล้วลองใหม่' };
    if (acc > Number(cfg.maxAcc || 100)) return { ok: false, error: 'ตำแหน่งยังไม่แม่นพอ (คลาดเคลื่อน ' + acc + ' ม.) — ออกไปที่โล่ง / เปิด GPS แล้วลองใหม่' };
    var m = hrcMeters_(lat, lng, Number(cfg.lat), Number(cfg.lng)); C.m = m;
    if (m > Number(cfg.radius || 200)) return { ok: false, error: 'อยู่นอกพื้นที่บริษัท (ห่าง ' + m + ' ม.)' };
    var now = purNow_(), at = hrcStampTime_(stamp), atS = at ? Utilities.formatDate(at, PUR_TZ_, 'yyyy-MM-dd HH:mm:ss') : now;
    var date = atS.slice(0, 10), hm = atS.slice(11, 16), day = hrcDay_(cfg, date, emp.id), rid = 'F' + date.replace(/-/g, '') + '_' + emp.id;
    // ตรวจจากเวลาวันนี้ที่จำไว้ก่อน (ไม่ต้องอัปโหลดรูปถ้าลงซ้ำ) · ตรวจกับชีตจริงอีกครั้งในคิว
    var known = hrcRecGet_(emp.id, date);
    if (kind === 'in' && known && known.timeIn) return { ok: false, error: 'วันนี้ลงเวลาเข้างานไปแล้ว ' + known.timeIn + ' น.', rec: known };
    if (kind === 'in' && known && known.timeOut) return { ok: false, error: 'วันนี้ลงเวลาออกงานไปแล้ว ' + known.timeOut + ' น.', rec: known };
    if (kind === 'out' && known === null && hm < HRC_PICK_) return { ok: false, error: 'ยังไม่ได้ลงเวลาเข้างานวันนี้' };
    var tag = (emp.nickname || emp.fullName) + '_' + date + '_' + (kind === 'in' ? 'เข้า' : 'ออก') + '_' + hm.replace(':', '');
    pid = hrcSavePunchPhoto_(b.dept, photo, tag, rid + '_' + kind);
    C.pid = pid; T.photo = Date.now();
    var geoTxt = lat.toFixed(6) + ',' + lng.toFixed(6) + ' ±' + acc + ' ม. · ห่าง ' + m + ' ม.';
    // ทำก่อนเข้าคิว (18/12/69): เปิดชีต + คิดนาทีสาย (รวมหักลาช่วงเช้า) — ในคิวเหลือแค่หาแถว + เขียนแถว คนที่สแกนพร้อมกันรอกันสั้นลง
    var ss = b.ss, tsh = ss.getSheetByName(HRT_TABLE_.tab); T.open = Date.now();
    var lateIn = 0;
    if (kind === 'in' && day.work) {
      lateIn = hrcMin_(hm) - hrcMin_(day.inT); lateIn = lateIn > 0 ? lateIn : 0;
      if (lateIn > 0) DB_STALE_OK_ = { hr_leaves: hrcLeavesOk_() };   // รายการมาสายที่คนอื่นเพิ่งเพิ่มไม่ทำให้ต้องอ่านแท็บการลาจากชีตใหม่ (HrClockMine.gs)
      if (lateIn > 0) try { lateIn = hrtLateAfterLeave_(lateIn, hm, day.inT + '-' + day.outT, hrtLeaveAllow_(b.rb() ? purRead_(b.rb(), 'hr_leaves') : [], hrSettings_(b.rb()), emp.id, date, day.inT + '-' + day.outT)); } catch (e) {}   // ลาครึ่งวัน / ลาเป็นชั่วโมงช่วงเช้า = ไม่นับสายช่วงนั้น (10/12/69)
    }
    DB_STALE_OK_ = null;
    var fingers = me.fingers && me.fingers.length, lateRow = null;
    T.lockWait = Date.now();
    var res = purLocked_(function () {
      T.locked = Date.now();
      // เข้างาน + จำได้ว่าวันนี้ยังไม่มีแถว = ไม่ต้องค้น (แถว F… สร้างจากการสแกนหน้าเท่านั้น) · อื่น ๆ = อ่านแถวที่จำเลขแถวไว้ / ค้นแถวเดียว
      var k2 = hrcRecGet_(emp.id, date);   // อ่านใหม่ในคิว — กดซ้ำ 2 ครั้งพร้อมกัน ครั้งที่ 2 จะเห็นเวลาที่ครั้งแรกบันทึกแล้ว
      var row = kind === 'in' && k2 === null ? null : hrcFindRow_(ss, rid, hrcRowHint_(rid));
      if (kind === 'in' && row && row.timeIn) return { ok: false, error: 'วันนี้ลงเวลาเข้างานไปแล้ว ' + row.timeIn + ' น.', rec: hrcRowOut_(row) };
      if (kind === 'in' && row && row.timeOut) return { ok: false, error: 'วันนี้ลงเวลาออกงานไปแล้ว ' + row.timeOut + ' น.', rec: hrcRowOut_(row) };
      if (kind === 'out' && !(row && row.timeIn) && hm < HRC_PICK_) return { ok: false, error: 'ยังไม่ได้ลงเวลาเข้างานวันนี้' };
      if (!row) row = { id: rid, date: date, machineId: HRC_SRC_, empId: emp.id, kind: '', editedAt: '' };
      row.name = emp.fullName; row.dept = emp.group || ''; row.dayStatus = day.work ? 'วันทำงาน' : 'วันหยุด';
      row.shift = day.work ? day.inT + '-' + day.outT : ''; row.importedAt = now;
      var oldOut = '';
      if (kind === 'in') {
        row.timeIn = hm; row.inPhoto = pid; row.inGeo = geoTxt; row.inScore = hrcScore_(dist);
        row.lateMin = lateIn;   // คิดไว้ก่อนเข้าคิวแล้ว
      } else {
        if (row.outPhoto && pid && row.outPhoto !== pid) oldOut = row.outPhoto;   // สแกนออกงานใหม่ = รูปเก่าไม่ใช้แล้ว
        row.timeOut = hm; row.outPhoto = pid; row.outGeo = geoTxt; row.outScore = hrcScore_(dist);
        var early = day.work ? hrcMin_(day.outT) - hrcMin_(hm) : 0; row.earlyMin = early > 0 ? early : 0;
      }
      purWrite_(ss, 'hr_time', row); saved = true;
      if (!row._row) row._row = (tsh || ss.getSheetByName(HRT_TABLE_.tab)).getLastRow();   // แถวที่เพิ่งต่อท้าย (อยู่ในคิว ไม่มีใครเขียนแทรก)
      hrcPutHint_(rid, row._row);
      hrcPutRec_(emp.id, date, hrcRowOut_(row));
      T.write = Date.now();
      // มาสาย: คนที่มีเครื่องสแกนนิ้วด้วย = รวม 2 ทางในคิวแบบเดิม · คนอื่น = เพิ่มรายการมาสายหลังออกจากคิว (เพิ่มแถวเดียว ไม่ต้องรอกัน)
      if (kind === 'in' && fingers) { HRCE_SKIP_LV_ = true; try { hrcLeavesAfterIn_(ss, row, now, me.fingers); } finally { HRCE_SKIP_LV_ = false; } }
      else if (kind === 'in') lateRow = row;
      if (oldOut) C.oldOut = oldOut;
      return { ok: true, kind: kind, time: hm, date: date, work: day.work, lateMin: Number(row.lateMin) || 0, earlyMin: Number(row.earlyMin) || 0,
        dist: m, score: hrcScore_(dist), rec: hrcRowOut_(row) };
    });
    T.unlock = Date.now();
    if (!res.ok && pid && !saved) hrcTrashPhoto_(pid);   // ลงเวลาไม่สำเร็จ = รูปที่อัปโหลดไว้ไม่ใช้
    if (res.ok) {
      if (lateRow) { HRCE_SKIP_LV_ = true; try { hrcLeavesAfterIn_(ss, lateRow, now, null); } catch (e) {} finally { HRCE_SKIP_LV_ = false; } T.late = Date.now(); }   // มาสายของคนนี้ไม่ทำให้ประวัติของทุกคนต้องคำนวณใหม่ (HrClockEdge.gs)
      rcTouchDept_('HR');
      C.push = { uid: u.id, date: res.date, rec: res.rec, work: res.work, hx: hrcHx_(emp.id), oldOut: C.oldOut || '', kit: 1 };   // แจ้ง Supabase + ลบรูปออกงานเก่า ทำต่อหลังตอบมือถือ (hrnqPost_)
    }
    return res;
  } catch (e) {
    if (pid && !saved) try { hrcTrashPhoto_(pid); } catch (x) {}
    return { ok: false, error: String(e.message || e) };
  }
}

// ---------- ลบข้อมูล (ผู้ใช้ขอ 30/11/69: ช่วงทดสอบต้องลบได้) ----------
// ลบแถวลงเวลา 1 แถว: รูปที่ถ่าย + มาสาย / ขาด ที่ระบบลงให้จากแถวนี้ + ตัวแถว
function hrcDeleteTimeRow_(ss, row, now) {
  [row.inPhoto, row.outPhoto].forEach(hrcTrashPhoto_);
  if (row.empId) hrtSyncLeaves_(ss, [Object.assign({}, row, { lateMin: 0, kind: '', dayStatus: 'วันหยุด', _gone: true })], now);   // แถวอื่นของวันนั้น (สแกนนิ้ว) ยังนับต่อ
  var r = row._row ? row : hrById_(purRead_(ss, 'hr_time'), row.id);
  if (r && r._row) purSheet_(ss, 'hr_time').deleteRow(r._row);
  hrcPersonTouch_(ss, [row.empId]);   // เฉพาะคนนี้ (เดิมเปลี่ยนเลขรุ่นของทุกคน — 11/12/69) · เลขแถวที่จำไว้ hrcFindRow_ ตรวจรหัสแถวก่อนใช้เสมอ
}
// ฝ่ายบุคคลลบแถวลงเวลา (ใบหน้า หรือ เครื่องสแกน) จากหน้าลงเวลาเข้า-ออก
function hrTimeDelete(token, id) {
  var dept = requireHr_(token);
  return purLocked_(function () {
    var ss = hrtBook_(dept), row = hrById_(purRead_(ss, 'hr_time'), String(id || ''));
    if (!row) return { ok: false, error: 'ไม่พบรายการ (อาจถูกลบไปแล้ว)' };
    HRCE_LV_DONE_ = true;   // มาสาย / ขาดของคนนี้ที่ถูกลบตาม ไม่ทำให้ประวัติของทุกคนต้องคำนวณใหม่ (คนนี้คนเดียว = hrcPersonTouch_)
    hrcDeleteTimeRow_(ss, row, purNow_());
    purLogWrite_(ss, 'ลบรายการลงเวลา', 'hr_time', row.id, (row.name || row.empId) + ' · ' + row.date + ' · เข้า ' + (row.timeIn || '-') + ' ออก ' + (row.timeOut || '-'));
    return { ok: true };
  });
}
// ---------- หน้าตั้งค่าฝ่ายบุคคล ----------
function hrClockAdmin(token) {
  requireHr_(token);
  var ss = hrcBook_().rb();   // อ่านจากฐานข้อมูลสำเนา (เดิมอ่านชีตตรง ~4.5 วินาที, 3/12/69)
  var last = {}; purRead_(ss, 'hr_time').forEach(function (r) { if (r.machineId !== HRC_SRC_) return; var t = String(r.importedAt || ''); if (t > (last[r.empId] || '')) last[r.empId] = t; });
  var faces = purRead_(ss, 'hr_faces').map(function (f) { return { empId: f.empId, name: f.name, lineName: f.lineName, enrolledAt: String(f.enrolledAt || '').slice(0, 16), lastUsedAt: String(last[f.empId] || f.lastUsedAt || '').slice(0, 16), photo: f.photo || '' }; });
  var people = purRead_(ss, 'hr_emps').filter(function (e) { return e.status !== 'ลาออก'; }).map(hrcEmpOut_);
  var L = hrcLiffId_();
  return { ok: true, cfg: hrcCfg_(ss), liffId: L, liffUrl: L ? 'https://liff.line.me/' + L : '', page: HR_CLOCK_PAGE_, faces: faces, people: people };
}
var HR_CLOCK_PAGE_ = 'https://em-o-cha.github.io/Department/clock.html';
function hrClockSave(token, c) {
  var dept = requireHr_(token);
  c = c || {};
  var lat = Number(c.lat), lng = Number(c.lng);
  if ((c.lat !== '' || c.lng !== '') && (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)) return { ok: false, error: 'พิกัดจุดลงเวลาไม่ถูกต้อง' };
  var t = function (v, d) { return /^\d{1,2}:\d{2}$/.test(String(v || '')) ? String(v) : d; };
  var cfg = { lat: c.lat === '' ? '' : Math.round(lat * 1e6) / 1e6, lng: c.lng === '' ? '' : Math.round(lng * 1e6) / 1e6,
    radius: Math.max(50, Math.min(2000, Math.round(Number(c.radius) || 200))), maxAcc: Math.max(20, Math.min(500, Math.round(Number(c.maxAcc) || 100))),
    inTime: t(c.inTime, '07:00'), outMonThu: t(c.outMonThu, '18:00'), outFri: t(c.outFri, '16:00'),
    emps: (Array.isArray(c.emps) ? c.emps : []).map(String).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).slice(0, 500) };
  return purLocked_(function () {
    var ss = hrBook_(dept), old = hrcCfg_(ss);
    cfg.scheds = old.scheds; cfg.empSched = old.empSched;   // เวลาทำงานเฉพาะคนบันทึกแยก (hrClockSaveSched)
    hrcWriteCfg_(ss, cfg);
    purLogWrite_(ss, 'ตั้งค่าลงเวลาด้วยใบหน้า', 'hr_settings', 'clockCfg', 'จุด ' + cfg.lat + ',' + cfg.lng + ' รัศมี ' + cfg.radius + ' ม. · ' + cfg.emps.length + ' คน');
    hrcBump_('HRC_VER');
    return { ok: true, cfg: cfg };
  });
}
// เพิ่ม / แก้เวลาทำงานเฉพาะคน: s = { id ('' = ใหม่), name, days: [null | { in, out }] × 7 } · empIds = คนที่ใช้เวลานี้ (คนที่อยู่เวลาอื่นจะย้ายมา)
var HRC_DAYN_ = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
function hrClockSaveSched(token, s, empIds) {
  var dept = requireHr_(token);
  s = s || {};
  var name = purClean_(s.name, 40);
  if (!name) return { ok: false, error: 'ตั้งชื่อเวลาทำงาน เช่น "กะบ่าย" หรือ "ทำงานวันเสาร์"' };
  var tm = function (v) { var m = String(v || '').match(/^(\d{1,2}):(\d{2})$/); return m && +m[1] < 24 && +m[2] < 60 ? ('0' + (+m[1])).slice(-2) + ':' + m[2] : ''; };
  var days = [], n = 0;
  for (var i = 0; i < 7; i++) {
    var x = (Array.isArray(s.days) ? s.days : [])[i];
    if (!x) { days.push(null); continue; }
    var a = tm(x.in), b = tm(x.out);
    if (!a || !b) return { ok: false, error: 'ใส่เวลาเข้า-ออกของวัน' + HRC_DAYN_[i] + 'ให้ครบ' };
    if (b <= a) return { ok: false, error: 'วัน' + HRC_DAYN_[i] + ': เวลาออกต้องหลังเวลาเข้า (ยังไม่รองรับกะข้ามคืน)' };
    days.push({ in: a, out: b }); n++;
  }
  if (!n) return { ok: false, error: 'เลือกวันทำงานอย่างน้อย 1 วัน' };
  var ids = (Array.isArray(empIds) ? empIds : []).map(String).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).slice(0, 500);
  return purLocked_(function () {
    var ss = hrBook_(dept), cfg = hrcCfg_(ss), list = cfg.scheds.slice(), id = String(s.id || '');
    var cur = list.filter(function (x) { return x.id === id; })[0];
    if (!cur) { if (list.length >= 30) return { ok: false, error: 'ตั้งเวลาเฉพาะได้ไม่เกิน 30 แบบ' }; id = 'S' + Date.now().toString(36); }
    if (list.some(function (x) { return x.id !== id && String(x.name) === name; })) return { ok: false, error: 'มีชื่อ "' + name + '" แล้ว — ตั้งชื่ออื่น' };
    var rec = { id: id, name: name, days: days };
    list = cur ? list.map(function (x) { return x.id === id ? rec : x; }) : list.concat([rec]);
    var es = {}; Object.keys(cfg.empSched).forEach(function (k) { if (cfg.empSched[k] !== id) es[k] = cfg.empSched[k]; });
    ids.forEach(function (k) { es[k] = id; });
    cfg.scheds = list; cfg.empSched = es;
    hrcWriteCfg_(ss, cfg);
    purLogWrite_(ss, cur ? 'แก้เวลาทำงานเฉพาะคน' : 'เพิ่มเวลาทำงานเฉพาะคน', 'hr_settings', 'clockCfg', name + ' · ' + ids.length + ' คน · ' + days.map(function (d, i) { return d ? HRC_DAYN_[i].slice(0, 2) + ' ' + d.in + '-' + d.out : ''; }).filter(String).join(', '));
    hrcBump_('HRC_VER');
    return { ok: true, cfg: cfg, id: id };
  });
}
// ลบเวลาทำงานเฉพาะ → คนที่ใช้เวลานี้กลับไปใช้เวลาปกติของบริษัท (เวลาที่ลงไปแล้วไม่เปลี่ยน)
function hrClockDeleteSched(token, id) {
  var dept = requireHr_(token);
  return purLocked_(function () {
    var ss = hrBook_(dept), cfg = hrcCfg_(ss), cur = cfg.scheds.filter(function (x) { return x.id === String(id); })[0];
    if (!cur) return { ok: false, error: 'ไม่พบเวลาทำงานนี้ (อาจถูกลบไปแล้ว)' };
    var es = {}, n = 0; Object.keys(cfg.empSched).forEach(function (k) { if (cfg.empSched[k] !== cur.id) es[k] = cfg.empSched[k]; else n++; });
    cfg.scheds = cfg.scheds.filter(function (x) { return x.id !== cur.id; }); cfg.empSched = es;
    hrcWriteCfg_(ss, cfg);
    purLogWrite_(ss, 'ลบเวลาทำงานเฉพาะคน', 'hr_settings', 'clockCfg', cur.name + ' · ' + n + ' คนกลับไปใช้เวลาปกติ');
    hrcBump_('HRC_VER');
    return { ok: true, cfg: cfg };
  });
}
function hrClockSetLiff(token, liffId) {
  requireHr_(token);
  var v = String(liffId || '').trim();
  if (v && !/^\d{10}-[A-Za-z0-9]{8}$/.test(v)) return { ok: false, error: 'LIFF ID ไม่ถูกต้อง (รูปแบบ 1234567890-AbCdEfGh)' };
  if (v) props_().setProperty('HR_CLOCK_LIFF_ID', v); else props_().deleteProperty('HR_CLOCK_LIFF_ID');
  hrcBump_('HRC_VER');
  return { ok: true, liffId: v, liffUrl: v ? 'https://liff.line.me/' + v : '' };
}
// ล้างข้อมูลใบหน้า 1 คน (ลงทะเบียนใหม่ได้ / เปลี่ยนมือถือ)
function hrClockReset(token, empId) {
  var dept = requireHr_(token);
  return purLocked_(function () {
    var ss = hrBook_(dept); PUR_TABLES_.hr_faces = HRF_TABLE_;
    var row = purRead_(ss, 'hr_faces').filter(function (f) { return f.empId === String(empId); })[0];
    if (!row) return { ok: false, error: 'ไม่พบข้อมูลใบหน้าของคนนี้' };
    if (row.photo) hrcTrashPhoto_(row.photo);
    purSheet_(ss, 'hr_faces').deleteRow(row._row);
    purLogWrite_(ss, 'ล้างข้อมูลใบหน้าลงเวลา', 'hr_faces', row.empId, row.name + ' · LINE ' + row.lineName);
    hrcBump_('HRC_VER');
    return { ok: true };
  });
}
// พนักงานดูรูปลงเวลาของตัวเองวันนี้ (เข้า / ออก) — ยืนยันตัวตนด้วย LINE ID token · เฉพาะแถวของตัวเอง (ผู้ใช้ขอ 30/11/69)
// day (ไม่บังคับ, yyyy-MM-dd): ดูรูปของวันก่อน ๆ จากหน้าประวัติการลงเวลา (ผู้ใช้ขอ 23/12/69) · เฉพาะแถวสแกนหน้าของตัวเอง ย้อนหลังไม่เกิน 400 วัน
function hrClockMyPhoto(idToken, kind, day) {
  try {
    if (kind !== 'in' && kind !== 'out') return { ok: false, error: 'คำสั่งไม่ถูกต้อง' };
    var today = purToday_(), date = day ? String(day) : today;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today || date < hrAddDays_(today, -400)) return { ok: false, error: 'วันที่ไม่ถูกต้อง' };
    var u = hrcUser_(idToken), b = hrcBook_(), me = hrcProfile_(b, u.id);
    if (!me) return { ok: false, error: 'ยังไม่ได้ลงทะเบียนใบหน้า' };
    var rid = 'F' + date.replace(/-/g, '') + '_' + me.empId, row = hrcFindRow_(b.ss, rid, hrcRowHint_(rid)), id = row && row[kind === 'in' ? 'inPhoto' : 'outPhoto'];
    if (!id) return { ok: false, none: true, error: 'ไม่มีรูป' + (kind === 'in' ? 'เข้างาน' : 'ออกงาน') + (date === today ? 'วันนี้' : 'ของวันนี้') };
    var tm = row[kind === 'in' ? 'timeIn' : 'timeOut'] || '';
    // รูปใน Supabase = ลิงก์ชั่วคราว 24 ชม. ให้มือถือโหลดตรง (เร็วกว่าส่งรูปผ่านเซิร์ฟเวอร์, ผู้ใช้ขอ 3/12/69)
    if (hrcIsSb_(id)) { var su = hrcSbSign_([id], 86400)[id]; if (su) return { ok: true, date: date, time: tm, url: su }; }
    var bl = hrcPhotoBlob_(id);
    if (!bl) return { ok: false, error: 'เปิดรูปไม่ได้ — ลองใหม่อีกครั้ง' };
    return { ok: true, date: date, time: row[kind === 'in' ? 'timeIn' : 'timeOut'] || '', url: 'data:' + bl.getContentType() + ';base64,' + Utilities.base64Encode(bl.getBytes()) };
  } catch (e) { var m = String(e.message || e); return { ok: false, error: /[\u0E00-\u0E7F]/.test(m) ? m : 'เปิดรูปไม่ได้ — ลองใหม่อีกครั้ง' }; }
}
// รูปที่ถ่ายตอนลงเวลา / ลงทะเบียน (ไม่เปิดสาธารณะ) → ส่งเป็น data URL ให้หน้า HR เท่านั้น
// ดูรูป (ผู้ใช้ขอให้เร็วขึ้น 3/12/69 — เดิม 4.6–4.9 วินาที/รูป: อ่านแท็บลงเวลาทั้งแท็บจากชีต + ดึงรูปจาก Supabase ผ่านเซิร์ฟเวอร์)
// รูปใน Supabase = ส่งลิงก์ชั่วคราว (1 ชม.) ให้มือถือโหลดตรง · รูปใน Drive = ตรวจว่าเป็นรูปของระบบด้วย TextFinder (ไม่อ่านทั้งแท็บ)
function hrClockPhoto(token, fileId) {
  var dept = requireHr_(token), id = String(fileId || '');
  if (!/^[A-Za-z0-9_-]{20,}$/.test(id) && !hrcIsSb_(id)) return { ok: false, error: 'ไม่พบรูป' };
  if (hrcIsSb_(id)) { var su = hrcSbSign_([id])[id]; if (su) return { ok: true, url: su }; }
  else {
    var ss = hrBook_(dept), hit = null;
    try { hit = ss.createTextFinder(id).matchEntireCell(true).findNext(); } catch (e) {}
    if (!hit || [HRT_TABLE_.tab, HRF_TABLE_.tab].indexOf(hit.getSheet().getName()) < 0) return { ok: false, error: 'ไม่พบรูป' };
  }
  try { var bl = hrcPhotoBlob_(id); if (!bl) throw new Error('x'); return { ok: true, url: 'data:' + bl.getContentType() + ';base64,' + Utilities.base64Encode(bl.getBytes()) }; }
  catch (e) { return { ok: false, error: 'เปิดรูปไม่ได้ (อาจถูกลบแล้ว)' }; }
}
