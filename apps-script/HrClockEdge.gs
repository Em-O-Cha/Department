// ==================== หน้าลงเวลา: ส่งข้อมูลให้ Supabase ของฝ่ายบุคคล (ผู้ใช้ขอ 8/12/69 แผน B) ====================
//
// เปิดหน้าลงเวลา / ประวัติการลงเวลา อ่านจาก Edge Function "clock" ในโปรเจกต์ Supabase ของฝ่ายบุคคล (ซอร์ส: supabase-hr/functions/clock)
// แทนการถาม Apps Script ทุกครั้ง (Apps Script ใช้เวลาเริ่มทำงาน ~3 วินาที) · ข้อมูลทั้งหมดยังมาจากที่นี่:
//   clock_meta  = เลขรุ่น HRC_VER (ตั้งค่า / ลงทะเบียน / แก้ทะเบียน) · HRC_RV (นำเข้า / แก้ / ลบเวลา) · HRC_LV (แท็บการลา / ตั้งค่าเปลี่ยน) + LIFF ID
//   clock_state = ข้อมูลหน้าแรกของคนที่ลงทะเบียนแล้ว (ส่งตอนเปิดหน้าผ่าน Apps Script) + เวลาวันนี้ (ส่งตอนลงเวลา)
//   clock_hist  = ประวัติรายเดือน (ส่งตอนคำนวณใน hrClockMyTime) · clock_worked = วันที่บริษัทมีคนลงเวลาด้วยใบหน้า
// เลขรุ่นไม่ตรง / ส่งไม่สำเร็จ → Edge Function ตอบ fallback แล้วหน้าเว็บถาม Apps Script ตามเดิม (ไม่มีวันได้ข้อมูลผิด เพียงช้าเหมือนเดิม)
// รหัสโปรเจกต์ / กุญแจ = ฐานข้อมูลสำเนาของฝ่ายบุคคลในหน้าผู้ดูแล (deptDbCfg_('HR')) — ไม่มีในโค้ด

function hrceCfg_() { try { return deptDbCfg_('HR'); } catch (e) { return null; } }
function hrceUrl_() { var c = hrceCfg_(); return c ? c.url.replace(/\/+$/, '') + '/functions/v1/clock' : ''; }
function hrceMeta_() {
  return { ver: Number(hrcVer_('HRC_VER')) || 0, rv: Number(hrcVer_('HRC_RV')) || 0, lv: Number(hrcVer_('HRC_LV')) || 0, liff: hrcLiffId_() };
}
// p = { state?, rec?, hist? } · ส่งเลขรุ่นปัจจุบันไปด้วยทุกครั้ง (ฝั่ง Supabase ไม่ยอมให้เลขรุ่นถอยหลัง)
function hrcePush_(p) {
  var c = hrceCfg_(); if (!c) return false;
  p = p || {}; p.meta = hrceMeta_();
  try {
    var r = UrlFetchApp.fetch(c.url.replace(/\/+$/, '') + '/rest/v1/rpc/clock_push', { method: 'post', contentType: 'application/json',
      headers: deptDbHeaders_(c.key), payload: JSON.stringify({ p: p }), muteHttpExceptions: true });
    return r.getResponseCode() < 300;
  } catch (e) { return false; }
}
function hrcePushMeta_() { return hrcePush_({}); }
// วันทำงานทั้ง 7 วัน (0 = อาทิตย์) ของคนนี้ — Edge Function เลือกตามวันของวันนี้
function hrceWeek_(cfg, empId) {
  var out = []; for (var wd = 0; wd < 7; wd++) out.push(hrcDay_(cfg, hrAddDays_('2026-01-04', wd), empId));   // 4 ม.ค. 2026 = วันอาทิตย์
  return out;
}
// หน้าแรกของคนที่ลงทะเบียนแล้ว (ver / rv = เลขรุ่นตอนเริ่มอ่านข้อมูล)
function hrcePushState_(uid, out, rec, today, cfg, ver, rv) {
  if (!uid || !out || !out.emp) return false;
  return hrcePush_({ state: { uid: uid, emp_id: out.emp.id, ver: Number(ver) || 0, rv: Number(rv) || 0,
    base: { registered: true, emp: out.emp, leaveUrl: out.leaveUrl, geo: out.geo }, week: hrceWeek_(cfg, out.emp.id),
    rec: rec || null, rec_day: today, punch_at: 0 } });
}
// ลงเวลาสำเร็จ: เวลาวันนี้ + ประวัติของคนนี้ต้องคำนวณใหม่ (punch_at) + วันนี้บริษัทมีคนลงเวลา
// hx = เวลาที่ฝ่ายบุคคลแก้ / ลง / ลบเวลาของคนนี้ล่าสุด (hrcPersonTouch_) → ประวัติที่คำนวณก่อนเวลานั้นใช้ไม่ได้ (Edge Function เทียบ)
function hrcePushRec_(uid, date, rec, work, hx, at) {
  var r = rec ? Object.assign({}, rec) : null;
  if (r && hx) r.hx = hx;
  return hrcePush_({ rec: { uid: uid, day: date, rec: r, punch_at: Number(at) || Date.now(), worked: !!work } });
}
// ---------- HR แก้เวลาของคนเดียว (ผู้ใช้ขอ 11/12/69) ----------
// เดิม: แก้ / ลงให้ / ลบเวลาของคนเดียว = เปลี่ยนเลขรุ่น HRC_RV ของทุกคน → ทุกคนเปิดหน้าลงเวลาช้า 10–20 วินาที (ถาม Apps Script) จนกว่าจะเปิดครั้งหนึ่ง
// ตอนนี้: คำนวณเวลาวันนี้ของคนนั้นใหม่ทันที (cache + Supabase) และให้ประวัติของคนนั้นคนเดียวคำนวณใหม่ (HRC_HX = {empId: ms}) · คนอื่นเปิดเร็วเหมือนเดิม
// นำเข้าไฟล์สแกนนิ้ว / จับคู่รายชื่อ / ค่าตั้ง ยังเปลี่ยนเลขรุ่นของทุกคน (กระทบหลายคน)
function hrcHxMap_() { try { return JSON.parse(props_().getProperty('HRC_HX') || '{}') || {}; } catch (e) { return {}; } }
function hrcHx_(empId) { return Number(hrcHxMap_()[empId]) || 0; }
function hrcPersonTouch_(ss, empIds) {
  var ids = (empIds || []).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
  if (!ids.length) return;
  var now = Date.now(), m = hrcHxMap_(), cut = now - 45 * 86400000;
  Object.keys(m).forEach(function (k) { if (!(Number(m[k]) > cut)) delete m[k]; });
  ids.forEach(function (id) { m[id] = now; });
  try { props_().setProperty('HRC_HX', JSON.stringify(m)); } catch (e) { try { hrcBump_('HRC_RV'); } catch (x) {} return; }   // จดไม่ได้ = ทำแบบเดิม (ทุกคนคำนวณใหม่)
  var today = purToday_(), uids = {}, edge = !!hrceCfg_();
  if (edge) try { purRead_(hrcBook_().rb(), 'hr_faces').forEach(function (f) { if (f.lineUserId && f.empId) uids[f.empId] = f.lineUserId; }); } catch (e) {}
  ids.forEach(function (id) {
    var rid = 'F' + today.replace(/-/g, '') + '_' + id, rec;
    try { rec = hrcRowOut_(hrcFindRow_(ss, rid, hrcRowHint_(rid))); } catch (e) { try { hrcBump_('HRC_RV'); } catch (x) {} return; }
    hrcPutRec_(id, today, rec);
    if (edge && uids[id]) try { hrcePushRec_(uids[id], today, rec, false, now); } catch (e) {}
  });
}
// แท็บการลา / ตั้งค่าของฝ่ายบุคคลถูกเขียน → ประวัติที่คำนวณไว้ใช้ไม่ได้ (เรียกจาก dbStampTab_ · ครั้งเดียวต่อการทำงาน)
var HRCE_LV_DONE_ = false, HRCE_SKIP_LV_ = false;
function hrceTabMark_(sheetId, tab) {
  if (HRCE_LV_DONE_ || HRCE_SKIP_LV_ || (tab !== 'การลา' && tab !== 'ตั้งค่า')) return;
  if (sheetId !== deptConfig_('HR').sheetId) return;
  HRCE_LV_DONE_ = true;
  try { props_().setProperty('HRC_LV', String(Date.now())); } catch (e) { return; }
  hrcePushMeta_();
}
