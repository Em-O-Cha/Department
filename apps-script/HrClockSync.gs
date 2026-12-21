// ==================== ลงเวลาบน Supabase → คัดลอกลง Google Sheet (ผู้ใช้เลือกแบบ 2, 18/12/69) ====================
//
// มือถือส่งการลงเวลาไปที่ Edge Function "clock" (supabase-hr/functions/clock) โดยตรง: ตรวจหน้า + ตำแหน่ง + เก็บรูป + บันทึกเวลาที่นั่น
// (ตาราง clock_ev = 1 แถวต่อการกด 1 ครั้ง ทั้งสำเร็จและไม่สำเร็จ) → ที่นี่คัดลอกลงแท็บ "ลงเวลา" + มาสาย + ประวัติการใช้งาน + การ์ด LINE
// เรียกจาก: มือถือ (hrClockNotify('sync') ทันทีหลังลงเวลา) · ตัวตั้งเวลา 1 นาที (hrNotifyTick) · หน้าลงเวลาเข้า-ออกของฝ่ายบุคคล (ทุก 15 วินาที)
// ข้อมูลที่ Edge Function ใช้ (clock_kit: ใบหน้าที่ลงทะเบียน / จุดลงเวลา / ลาช่วงเช้า) ส่งจากที่นี่พร้อม clock_state (hrClockInit)

// ใบหน้า + จุดลงเวลา + นาทีลาช่วงเช้า 7 วันข้างหน้า ของคนที่ลงทะเบียนแล้ว (ใช้ได้เฉพาะ service_role · Edge Function ไม่ส่งออกไปที่มือถือ)
function hrcePushKit_(uid, me, cfg, ver, rv) {
  var c = hrceCfg_(); if (!c || !uid || !me || !me.emp) return false;
  var allow = {};
  try {
    var b = hrcBook_(); DB_STALE_OK_ = { hr_leaves: hrcLeavesOk_() };
    var rb = b.rb(), lv = purRead_(rb, 'hr_leaves').filter(function (l) { return l.empId === me.empId && l.type !== 'late' && l.status !== 'ไม่อนุมัติ'; }), st = hrSettings_(rb);
    DB_STALE_OK_ = null;
    for (var i = 0, d = purToday_(); i < 7 && lv.length; i++, d = hrAddDays_(d, 1)) {
      var dy = hrcDay_(cfg, d, me.empId); if (!dy.work) continue;
      var a = hrtLeaveAllow_(lv, st, me.empId, d, dy.inT + '-' + dy.outT); if (a) allow[d] = a;
    }
  } catch (e) { DB_STALE_OK_ = null; }
  var kit = { emp: { id: me.emp.id, fullName: me.emp.fullName || '', nickname: me.emp.nickname || '', group: me.emp.group || '', status: me.emp.status || '' },
    faces: me.faces || [], match: HRC_MATCH_, pick: HRC_PICK_, allow: allow,
    geo: { lat: Number(cfg.lat) || 0, lng: Number(cfg.lng) || 0, radius: Number(cfg.radius) || 200, maxAcc: Number(cfg.maxAcc) || 100 } };
  try {
    var h = deptDbHeaders_(c.key); h.Prefer = 'resolution=merge-duplicates,return=minimal';
    var r = UrlFetchApp.fetch(c.url.replace(/\/+$/, '') + '/rest/v1/clock_kit', { method: 'post', contentType: 'application/json', headers: h, muteHttpExceptions: true,
      payload: JSON.stringify([{ uid: uid, emp_id: me.emp.id, ver: Number(ver) || 0, rv: Number(rv) || 0, kit: kit, at: new Date().toISOString() }]) });
    return r.getResponseCode() < 300;
  } catch (e) { return false; }
}
// ส่งข้อมูลใบหน้า / จุดลงเวลาของคนนี้ไป Supabase วันละครั้งต่อรุ่นข้อมูล (หลังลงเวลาผ่าน Apps Script / คัดลอกลงชีต)
function hrcKitOnce_(uid) {
  if (!uid || !hrceCfg_()) return;
  var ver = hrcVer_('HRC_VER'), rv = hrcVer_('HRC_RV'), C = CacheService.getScriptCache();
  var k = 'HRCK_' + uid + '_' + ver + '_' + rv + '_' + hrcVer_('HRC_LV') + '_' + purToday_();
  if (C.get(k)) return;
  var me = hrcProfile_(hrcBook_(), uid);
  if (!me || !me.emp) return;
  if (hrcePushKit_(uid, me, me.cfg, ver, rv)) try { C.put(k, '1', 21600); } catch (e) {}
}
function hrcsRpc_(fn, body) {
  var c = hrceCfg_(); if (!c) return null;
  var r = UrlFetchApp.fetch(c.url.replace(/\/+$/, '') + '/rest/v1/rpc/' + fn, { method: 'post', contentType: 'application/json', headers: deptDbHeaders_(c.key), payload: JSON.stringify(body), muteHttpExceptions: true });
  if (r.getResponseCode() >= 300) throw new Error(fn + ' ' + r.getResponseCode());
  return JSON.parse(r.getContentText() || 'null');
}
// คัดลอกการลงเวลาที่ค้างอยู่ใน Supabase ลงชีต · ทำทีละรอบในคิว (ลำดับการกดของแต่ละคนไม่สลับกัน) · ทำซ้ำได้ (เขียนแล้วไม่เขียนซ้ำ)
// throttle = ms: ทำเฉพาะเมื่อรอบก่อนผ่านไปแล้วอย่างน้อยเท่านี้ (หน้าฝ่ายบุคคลที่ถามทุก 5 วินาที)
function hrcSync_(throttle) {
  var C = CacheService.getScriptCache();
  if (!hrceCfg_()) return { ok: true, n: 0 };
  if (throttle && Number(C.get('HRCS_AT') || 0) > Date.now() - throttle) return { ok: true, n: 0, skip: true };
  C.put('HRCS_AT', String(Date.now()), 600);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return { ok: false, error: 'busy' };
  var was = HRC_PUNCHING_, done = [], posts = [], n = 0;
  HRC_PUNCHING_ = true;   // การเขียนแท็บลงเวลา / มาสาย จากการสแกนหน้า (ไม่ทำให้ประวัติต้องอ่านชีตใหม่ — HrClockMine.gs)
  try {
    var evs = hrcsRpc_('clock_ev_take', { n: 30 }) || [];
    if (!evs.length) return { ok: true, n: 0 };
    var b = hrcBook_(), ss = null, now = purNow_();
    evs.forEach(function (e) {
      var D = e.data || {};
      try {
        if (!e.ok) { posts.push({ fail: true, e: e }); done.push(e.id); return; }
        if (!ss) ss = b.ss;
        var r = hrcsApply_(b, ss, e, now);
        if (r) posts.push(r);
        done.push(e.id); n++;
      } catch (x) {
        var k = 'HRCS_ERR_' + e.id, c = Number(C.get(k) || 0) + 1; C.put(k, String(c), 21600);
        if (c >= 5) { done.push(e.id); hrcLog_({ u: { id: e.uid }, emp: D.emp, action: 'คัดลอกการลงเวลาไม่สำเร็จ', ok: false, detail: String(x.message || x).slice(0, 200) }); }
      }
    });
  } finally {
    HRC_PUNCHING_ = was;
    try { lock.releaseLock(); } catch (x) {}
  }
  if (done.length) try { hrcsRpc_('clock_ev_done', { ids: done }); } catch (x) {}
  if (n) rcTouchDept_('HR');
  // นอกคิว: มาสาย (คนที่ไม่มีเครื่องสแกนนิ้ว) · แจ้ง Supabase เวลาที่คิดใหม่ (หักลาช่วงเช้า) · ประวัติการใช้งาน · การ์ด LINE
  posts.forEach(function (p) { try { hrcsPost_(b, ss, p); } catch (x) {} });
  return { ok: true, n: n, fail: posts.filter(function (p) { return p.fail; }).length };
}
// ใส่การลงเวลา 1 ครั้งลงแถวของวันนั้น (กติกาเดียวกับ hrcPunch_) — ต้องถือคิวอยู่
function hrcsApply_(b, ss, e, now) {
  var D = e.data || {}, kind = e.kind, rid = String(D.rid || ''), me = hrcProfile_(b, e.uid), emp = (me && me.emp) || D.emp || {};
  if (!rid || !emp.id) throw new Error('ข้อมูลไม่ครบ');
  var row = hrcFindRow_(ss, rid, hrcRowHint_(rid)), pid = String(D.photo || ''), skip = '';
  if (kind === 'in' && row && row.inPhoto && row.inPhoto === pid) skip = 'done';
  else if (kind === 'out' && row && row.outPhoto && row.outPhoto === pid) skip = 'done';
  else if (kind === 'in' && row && (row.timeIn || row.timeOut)) skip = 'dup';   // ฝ่ายบุคคลลงเวลาให้ก่อนแล้ว — เวลาเดิมในชีตอยู่ต่อ
  var res = { ok: true, kind: kind, time: D.hm, date: e.day, work: !!D.work, lateMin: Number(D.late) || 0, earlyMin: Number(D.early) || 0, dist: D.m, score: D.score };
  if (skip) {
    if (skip === 'dup' && pid) hrcTrashPhoto_(pid);
    return { e: e, emp: emp, res: res, skip: skip, rec: hrcRowOut_(row) };
  }
  if (!row) row = { id: rid, date: e.day, machineId: HRC_SRC_, empId: emp.id, kind: '', editedAt: '' };
  row.name = emp.fullName || D.name || ''; row.dept = emp.group || D.dept || ''; row.dayStatus = D.dayStatus || (D.work ? 'วันทำงาน' : 'วันหยุด');
  row.shift = D.shift || ''; row.importedAt = now;
  var oldOut = '', lateRow = null;
  if (kind === 'in') {
    row.timeIn = D.hm; row.inPhoto = pid; row.inGeo = D.geo || ''; row.inScore = D.score;
    var late = D.work && row.shift ? hrcMin_(D.hm) - hrcMin_(row.shift) : 0; late = late > 0 ? late : 0;
    if (late > 0) try {   // หักลาครึ่งวัน / ลาช่วงเช้า ด้วยใบลาล่าสุด (Edge Function ใช้ค่าที่ส่งไปล่วงหน้า)
      DB_STALE_OK_ = { hr_leaves: hrcLeavesOk_() };
      late = hrtLateAfterLeave_(late, D.hm, row.shift, hrtLeaveAllow_(purRead_(b.rb(), 'hr_leaves'), hrSettings_(b.rb()), emp.id, e.day, row.shift));
    } catch (x) {} finally { DB_STALE_OK_ = null; }
    row.lateMin = late; res.lateMin = late;
  } else {
    if (row.outPhoto && pid && row.outPhoto !== pid) oldOut = row.outPhoto;
    row.timeOut = D.hm; row.outPhoto = pid; row.outGeo = D.geo || ''; row.outScore = D.score;
    row.earlyMin = Number(D.early) || 0;
  }
  purWrite_(ss, 'hr_time', row);
  if (!row._row) row._row = ss.getSheetByName(HRT_TABLE_.tab).getLastRow();
  hrcPutHint_(rid, row._row);
  var rec = hrcRowOut_(row);
  hrcPutRec_(emp.id, e.day, rec);
  if (kind === 'in' && me && me.fingers && me.fingers.length) { HRCE_SKIP_LV_ = true; try { hrcLeavesAfterIn_(ss, row, now, me.fingers); } finally { HRCE_SKIP_LV_ = false; } }
  else if (kind === 'in') lateRow = row;
  return { e: e, emp: emp, res: res, rec: rec, lateRow: lateRow, oldOut: oldOut, hx: hrcHx_(emp.id) };
}
function hrcsPost_(b, ss, p) {
  var e = p.e, D = e.data || {}, emp = p.emp || D.emp || {}, act = e.kind === 'in' ? 'ลงเวลาเข้างาน' : e.kind === 'out' ? 'ลงเวลาออกงาน' : 'ลงเวลา', d = [];
  var tail = function () {
    if (D.score != null) d.push('หน้าตรง ' + D.score + '%');
    if (D.m != null) d.push('ห่างจุดลงเวลา ' + D.m + ' ม.');
    if (D.acc != null) d.push('GPS ±' + D.acc + ' ม.');
    if (D.key) d.push('LINE ตอบช้า — ยืนยันตัวตนด้วยกุญแจเครื่อง');
    d.push('ผ่าน Supabase');
  };
  if (p.fail) {
    d.push(D.error || 'ไม่สำเร็จ'); tail();
    hrcLog_({ u: { id: e.uid }, emp: emp, action: act, ok: false, detail: d.join(' · ') });
    if (emp.id) try { hrcfNotify_(emp, { kind: e.kind, why: HRCF_STAGE_.server, msg: D.error || '' }); } catch (x) {}
    return;
  }
  var res = p.res;
  if (p.lateRow) { HRCE_SKIP_LV_ = true; try { hrcLeavesAfterIn_(ss, p.lateRow, purNow_(), null); } catch (x) {} finally { HRCE_SKIP_LV_ = false; } }
  if (p.oldOut) try { hrcTrashPhoto_(p.oldOut); } catch (x) {}
  // เวลาที่คิดใหม่ (หักลา) → Supabase · ไม่ทับการลงเวลาครั้งใหม่กว่า (clock_push เทียบ punch_at)
  if (!p.skip || p.skip === 'dup') try { hrcePushRec_(e.uid, e.day, p.rec, res.work, p.hx || hrcHx_(emp.id), e.at_ms); } catch (x) {}
  try { hrcKitOnce_(e.uid); } catch (x) {}
  if (p.skip === 'done') return;   // เคยคัดลอกแล้ว (ทำซ้ำหลังค้าง) — ไม่จดประวัติ / ส่งการ์ดซ้ำ
  if (p.skip === 'dup') { hrcLog_({ u: { id: e.uid }, emp: emp, action: act, ok: false, detail: 'วันนี้ลงเวลาเข้างานไปแล้ว (ฝ่ายบุคคลบันทึกให้ก่อน) · ไม่บันทึกซ้ำ' }); return; }
  d.push(res.time + ' น.'); if (res.lateMin) d.push('สาย ' + res.lateMin + ' นาที'); if (res.earlyMin) d.push('ออกก่อน ' + res.earlyMin + ' นาที'); if (!res.work) d.push('วันหยุด');
  tail();
  hrcLog_({ u: { id: e.uid }, emp: emp, action: act, ok: true, detail: d.join(' · ') });
  try {
    var card = hrnWants_(e.kind === 'in' ? 'clockIn' : 'clockOut');
    if (card) hrnqSend_({ emp: emp, res: res, m: D.m, pid: D.photo || '', at: Number(e.at_ms) || Date.now(), card: 1, post: null }, 'auto');
  } catch (x) {}
}

// ---------- เปิดหน้าลงเวลาเร็วหลังเลขรุ่นเปลี่ยน (ผู้ใช้ขอ 21/12/69) ----------
// เดิม: HR แก้ข้อมูลพนักงานแม้คนเดียว / ค่าตั้ง / นำเข้าไฟล์สแกนนิ้ว = เลขรุ่น HRC_VER / HRC_RV ของทุกคนเปลี่ยน → ข้อมูลใน Supabase ใช้ไม่ได้ทั้งหมด
// → แต่ละคนเปิดหน้าลงเวลาครั้งแรกหลังจากนั้นช้า 11–22 วินาที (ถาม Apps Script) · เช่น 18/12/69 08:23 แก้ข้อมูลพนักงาน 1 คน → เช้า 21/12 ช้า 6 คน
// ตอนนี้: hrcBump_ จด HRC_WARM → ตัวตั้งเวลาทุก 1 นาที (hrNotifyTick) ส่งข้อมูลหน้าแรก + ใบหน้าของทุกคนที่ลงทะเบียนไป Supabase ใหม่ให้ล่วงหน้า
// เวลาวันนี้ที่ลงผ่าน Supabase แล้วไม่ถูกทับ (clock_push เก็บ rec ที่มี punch_at ใหม่กว่าไว้)
function hrcWarmMark_() { try { props_().setProperty('HRC_WARM', String(Date.now())); } catch (e) {} }
function hrcWarm_() {
  var P = props_(), want = P.getProperty('HRC_WARM');
  if (!want || !hrceCfg_()) return;
  var C = CacheService.getScriptCache();
  if (C.get('HRC_WARM_RUN')) return;
  C.put('HRC_WARM_RUN', '1', 300);
  var t0 = Date.now(), n = 0, left = 0, skip = 0;
  try {
    var ver = hrcVer_('HRC_VER'), rv = hrcVer_('HRC_RV'), today = purToday_(), b = hrcBook_(), rb = b.rb(), cfg = hrcCfg_(rb), tm = hrtMap_(rb), emps = {};
    purRead_(rb, 'hr_emps').forEach(function (e) { emps[e.id] = e; });
    var geo = { set: !!(cfg.lat && cfg.lng), lat: Number(cfg.lat) || 0, lng: Number(cfg.lng) || 0, radius: Number(cfg.radius) || 200, maxAcc: Number(cfg.maxAcc) || 100 };
    purRead_(rb, 'hr_faces').forEach(function (f) {
      var uid = f.lineUserId, e = emps[f.empId];
      if (!uid || !f.empId) return;
      var dk = 'HRCWD_' + uid + '_' + ver + '_' + rv;
      if (C.get(dk)) return;
      if (!e || e.status === 'ลาออก') { skip++; try { C.put(dk, '1', 21600); } catch (x) {} return; }   // ลาออก: ให้ Supabase ตอบไม่ได้ → Apps Script ปิดกั้นตามเดิม
      if (Date.now() - t0 > 200000) { left++; return; }   // ทำต่อรอบหน้า (ตัวตั้งเวลาครั้งต่อไป)
      var me = { cfg: cfg, faces: hrcFaces_(f), enrolledAt: String(f.enrolledAt || ''), empId: f.empId,
        emp: { id: e.id, fullName: e.fullName || '', nickname: e.nickname || '', position: e.position || '', group: e.group || '', status: e.status || '' },
        fingers: Object.keys(tm).filter(function (m) { return tm[m] === f.empId; }) };
      try { C.put('HRCF_' + uid + '_' + ver + '_' + rv, JSON.stringify(me), 21600); } catch (x) {}   // ลงเวลาผ่าน Apps Script ก็ไม่ต้องอ่านใหม่
      var rec = hrcRecGet_(e.id, today);
      if (rec === undefined) try { var rid = 'F' + today.replace(/-/g, '') + '_' + e.id; rec = hrcRowOut_(hrcFindRow_(b.ss, rid, hrcRowHint_(rid))); hrcPutRec_(e.id, today, rec); } catch (x) { rec = null; }
      var out = { registered: true, emp: hrcEmpOut_(e), leaveUrl: hrcLeaveUrl_(e.id), geo: geo };
      var ok = false;
      try { ok = hrcePushState_(uid, out, rec, today, cfg, ver, rv) && hrcePushKit_(uid, me, cfg, ver, rv); } catch (x) {}
      if (ok) { n++; try { C.put(dk, '1', 21600); } catch (x) {} } else left++;
    });
    // เสร็จครบ และไม่มีเลขรุ่นใหม่ระหว่างทำ → เลิกจด
    if (!left && hrcVer_('HRC_VER') === ver && hrcVer_('HRC_RV') === rv && P.getProperty('HRC_WARM') === want) P.deleteProperty('HRC_WARM');
    try { P.setProperty('HRC_WARM_LAST', JSON.stringify({ at: purNow_(), n: n, skip: skip, left: left, ms: Date.now() - t0 })); } catch (x) {}
  } catch (e) {
    try { P.setProperty('HRC_WARM_LAST', JSON.stringify({ at: purNow_(), err: String(e.message || e).slice(0, 200), n: n, ms: Date.now() - t0 })); } catch (x) {}
  } finally { C.remove('HRC_WARM_RUN'); }
}
