// หน้าลงเวลา (clock.html) เมนูของพนักงานเอง (ผู้ใช้ขอ 3/12/69): ประวัติการลงเวลารายเดือน + ประวัติของฉัน
// ยืนยันตัวตนด้วย LINE ID token เหมือน hrClockMyPhoto · เห็นเฉพาะข้อมูลของตัวเอง · อ่านจากฐานข้อมูลสำเนาของฝ่ายบุคคล

// ym = 'yyyy-MM' (ย้อนหลังได้ไม่เกิน 12 เดือน) → days: [{ date, in, out, late, lateOk (เหตุผลที่ไม่นับสาย), early, holiday, absent, leave, noScan }]
function hrClockMyTime(idToken, ym) {
  try {
    ym = String(ym || '');
    if (!/^\d{4}-\d{2}$/.test(ym)) return { ok: false, error: 'เลือกเดือนให้ถูกต้อง' };
    var today = purToday_(), lim = hrAddDays_(today, -400).slice(0, 7);
    if (ym > today.slice(0, 7) || ym < lim) return { ok: false, error: 'ดูย้อนหลังได้ไม่เกิน 12 เดือน' };
    // เลขรุ่นก่อนอ่านข้อมูล (ส่งประวัติให้ Supabase — ถ้ามีอะไรเปลี่ยนระหว่างคำนวณ Supabase จะไม่ใช้ผลนี้)
    var mt = hrceMeta_(), at0 = Date.now();
    var u = hrcUser_(idToken), b = hrcBook_(), me = hrcProfile_(b, u.id);
    if (!me) return { ok: false, error: 'ยังไม่ได้ลงทะเบียนใบหน้า' };
    // ผู้ใช้ขอ 18/12/69 (ประวัติขึ้นช้า ~10 วินาที เพราะทุกครั้งที่มีคนสแกน แท็บลงเวลาต้องอ่านชีตใหม่ทั้งแท็บ): เวลาของวันก่อน ๆ ไม่เปลี่ยน
    // → ใช้สำเนาในฐานข้อมูลที่คัดลอกวันนี้ได้ แม้หลังจากนั้นมีคนสแกนเพิ่ม (เปลี่ยนได้แค่แถววันนี้) แล้วเติมเวลาวันนี้ของคนนี้เอง
    // ฝ่ายบุคคลแก้ / นำเข้า / ลบเวลา (hrcTimeMark_) หลังคัดลอก = อ่านชีตใหม่ทั้งแท็บแบบเดิม
    var dayStart = purToDate_(today).getTime(), npw = Number(props_().getProperty('HRT_NPW') || 0);
    DB_STALE_OK_ = { hr_time: Math.max(dayStart, npw), hr_leaves: hrcLeavesOk_() };
    var rb = b.rb(), fingers = {}, byDate = {}, worked = {}, cfirst = '', first = purDate_(String(me.enrolledAt || '').slice(0, 10));
    (me.fingers || []).forEach(function (m) { fingers[m] = 1; });
    var tRows = purRead_(rb, 'hr_time');
    DB_STALE_OK_ = { hr_leaves: hrcLeavesOk_() };   // แท็บการลาอ่านด้านล่าง
    // เวลาวันนี้ของคนนี้ (สแกนหน้า): จากที่จำไว้ตอนสแกน (ไม่มี = หาแถวในชีตแถวเดียว) — แทนแถววันนี้ในสำเนาที่อาจยังไม่มี / ยังเก่า
    if (ym === today.slice(0, 7)) try {
      var rid = 'F' + today.replace(/-/g, '') + '_' + me.empId, rc = hrcRecGet_(me.empId, today), old = null;
      tRows = tRows.filter(function (r) { if (r.id === rid) { old = r; return false; } return true; });
      if (rc === undefined) { var fr = hrcFindRow_(b.ss, rid, hrcRowHint_(rid)); rc = hrcRowOut_(fr); if (fr) old = fr; hrcPutRec_(me.empId, today, rc); }
      if (rc && (rc.timeIn || rc.timeOut)) {
        var dy = hrcDay_(me.cfg, today, me.empId), nr = old ? Object.assign({}, old) : { id: rid, date: today, machineId: HRC_SRC_, empId: me.empId, kind: '',
          dayStatus: dy.work ? 'วันทำงาน' : 'วันหยุด', shift: dy.work ? dy.inT + '-' + dy.outT : '' };
        nr.timeIn = rc.timeIn || ''; nr.timeOut = rc.timeOut || ''; nr.lateMin = Number(rc.lateMin) || 0; nr.earlyMin = Number(rc.earlyMin) || 0;
        tRows.push(nr);
      } else if (old) tRows.push(old);
    } catch (e) {}
    tRows.forEach(function (r) {
      var d = String(r.date).slice(0, 10), mine = r.empId === me.empId || !!fingers[r.machineId];
      if (mine && d && (!first || d < first)) first = d;   // เริ่มนับ "ไม่ลงเวลา" ตั้งแต่วันแรกที่มีข้อมูลลงเวลาของคนนี้
      if (d && r.dayStatus !== 'วันหยุด' && (!cfirst || d < cfirst) && (hrtTime_(r.timeIn) || hrtTime_(r.timeOut))) cfirst = d;   // วันแรกที่ระบบมีข้อมูลลงเวลา
      if (d.slice(0, 7) !== ym) return;
      if (r.dayStatus !== 'วันหยุด' && (hrtTime_(r.timeIn) || hrtTime_(r.timeOut))) worked[d] = 1;   // วันที่บริษัทมีคนลงเวลา = วันทำงาน
      if (!mine) return;
      (byDate[r.date] = byDate[r.date] || []).push(hrtOut_(r));
    });
    // ใบลา / ขาดงานที่อนุมัติแล้ว (ไม่นับมาสาย — มาสายดูจากเวลาเข้า)
    var lv = {}, from = ym + '-01', to = ym + '-31';
    // เหตุผลมาสายที่ฝ่ายบุคคลเลือกจากรายการ (= ไม่นับสาย) (ผู้ใช้ขอ 12/12/69: หน้าประวัติให้บอกเหตุผลด้วย)
    var whyOk = {};
    try {
      hrPrepDaily_();
      var wl = hrdWhyList_(rb).l, wr = hrdWhyRange_(rb, from, to);
      Object.keys(wr).forEach(function (d) { var w = wr[d][me.empId]; if (w && w.l && wl.indexOf(w.l) >= 0) whyOk[d] = w.l; });
    } catch (e) {}
    purRead_(rb, 'hr_leaves').forEach(function (l) {
      if (l.empId !== me.empId || l.status !== 'อนุมัติ' || l.type === 'late') return;
      var f = String(l.dateFrom), t = String(l.dateTo || l.dateFrom);
      if (t < from || f > to) return;
      for (var d = f < from ? from : f, n = 0; d <= t && d <= to && n < 40; d = hrAddDays_(d, 1), n++) {
        if (d.slice(0, 7) !== ym) continue;
        var wd = new Date(d + 'T12:00:00Z').getUTCDay();
        if ((wd === 0 || wd === 6) && !HR_CAL_TYPES_[l.type]) continue;   // ลาปกติไม่นับเสาร์-อาทิตย์
        (lv[d] = lv[d] || []).push(l.type);
      }
    });
    var dates = {}; Object.keys(byDate).concat(Object.keys(lv)).forEach(function (d) { if (d <= today) dates[d] = 1; });
    var days = Object.keys(dates).sort().map(function (d) {
      var m = byDate[d] ? hrtMergeDay_(byDate[d]) : null, o = { date: d, in: '', out: '', late: 0, early: 0 };
      if (m) {
        o.in = m.timeIn || ''; o.out = m.timeOut || ''; o.late = Number(m.lateMin) || 0; o.early = Number(m.earlyMin) || 0;
        if (o.late > 0 && lv[d]) try { o.late = hrtLateAfterLeave_(o.late, m.timeIn, m.shift, hrtLeaveAllow_(purRead_(rb, 'hr_leaves'), hrSettings_(rb), me.empId, d, m.shift)); } catch (e) {}   // ลาครึ่งวัน (10/12/69)
        if (m.dayStatus === 'วันหยุด') { o.holiday = true; o.late = 0; o.early = 0; }
        if (m.kind === 'absent') o.absent = true; else if (m.kind && m.kind !== 'ok') o.leave = HRT_KINDS_[m.kind] || '';
        // มีรูปตอนสแกนหน้าไหม (ผู้ใช้ขอ 23/12/69: เลือกวันในปฏิทินแล้วดูรูปได้) · สแกนนิ้ว / HR บันทึกให้ = ไม่มีรูป
        o.inPh = byDate[d].some(function (x) { return !!x.inPhoto; }); o.outPh = byDate[d].some(function (x) { return !!x.outPhoto; });
      }
      if (o.late > 0 && whyOk[d]) o.lateOk = whyOk[d];
      (lv[d] || []).forEach(function (t) { if (t === 'absent') o.absent = true; else if (!o.leave) o.leave = HR_LEAVE_TYPES_[t] || 'ลา'; });
      if ((!o.in || !o.out) && !o.holiday && !o.absent && !o.leave && d < today) o.noScan = true;   // ขาดเข้า หรือ ขาดออก ก็นับ (ผู้ใช้ขอ 5/12/69)
      return o;
    });
    // ไม่ลงเวลา (ผู้ใช้ขอ 5/12/69): วันทำงาน (ชั่วโมงของวันนั้น > 0 และมีคนในบริษัทลงเวลา) ก่อนวันนี้ ที่ไม่มีเวลาเข้า-ออก / ใบลา / ขาดงาน
    // คนที่มีเวลาทำงานเฉพาะ (ผู้ใช้ขอ 7/12/69): นับตามวันทำงานของคนนั้น · วันที่บริษัทปกติทำงานแต่ไม่มีใครลงเวลาเลย (วันหยุดพิเศษ) ไม่นับ
    var hrs = hrDayHours_(hrSettings_(rb)), sch = hrcSchedOf_(me.cfg, me.empId);
    if (first) for (var d = ym + '-01', n = 0; d.slice(0, 7) === ym && d < today && n < 31; d = hrAddDays_(d, 1), n++) {
      var wd = new Date(d + 'T12:00:00Z').getUTCDay(), co = hrs[wd] > 0;
      if (dates[d] || d < first || !(sch ? !!(sch.days || [])[wd] && (worked[d] || !co) : worked[d] && co)) continue;
      days.push({ date: d, in: '', out: '', late: 0, early: 0, noScan: true });
    }
    days.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    DB_STALE_OK_ = null;
    // หน้าปฏิทิน (ผู้ใช้ขอ 8/12/69): วันทำงานของคนนี้ (จ.–อา. ตามเวลาเฉพาะคน / ของบริษัท) + วันหยุดบริษัทที่ผ่านมา (วันทำงานปกติแต่ไม่มีใครลงเวลาเลย)
    var wk7 = [], hol = [];
    for (var w = 0; w < 7; w++) wk7.push(sch ? !!(sch.days || [])[w] : hrs[w] > 0);
    for (var d2 = ym + '-01', n2 = 0; d2.slice(0, 7) === ym && d2 < today && n2 < 31; d2 = hrAddDays_(d2, 1), n2++) {
      if (cfirst && d2 > cfirst && hrs[new Date(d2 + 'T12:00:00Z').getUTCDay()] > 0 && !worked[d2]) hol.push(d2);   // ก่อนเริ่มใช้ระบบ = ไม่รู้ ไม่นับ
    }
    // ส่งให้ Supabase (HrClockEdge.gs): ครั้งต่อไปเปิดประวัติจาก Supabase — วันหลังจากวันนี้ Edge Function เติมเองด้วยกติกาเดียวกัน (first / co / sch)
    try {
      var co = [], sw = null; for (var i = 0; i < 7; i++) co.push(hrs[i] > 0);
      if (sch) { sw = []; for (var j = 0; j < 7; j++) sw.push(!!(sch.days || [])[j]); }
      hrcePush_({ hist: { emp_id: me.empId, ym: ym, ver: mt.ver, rv: mt.rv, lv: mt.lv, at: at0, day: today, data: { days: days, first: first || '', co: co, sch: sw, hol: hol } } });
    } catch (e) {}
    return { ok: true, ym: ym, days: days, wk: wk7, hol: hol };
  } catch (e) { var msg = String(e.message || e); return { ok: false, error: /[฀-๿]/.test(msg) ? msg : 'โหลดประวัติไม่ได้ — ลองใหม่อีกครั้ง' }; }
}

// ข้อมูลพนักงานของตัวเอง (เฉพาะข้อมูลทั่วไป ไม่ส่งเลขบัตร / ที่อยู่ / เงินเดือน)
// รูปพนักงาน (รูปย่อในทะเบียน) สำหรับหน้า "ข้อมูลของฉัน" (ผู้ใช้ขอ 4/12/69) · รูปอยู่ในชีตเท่านั้น (ไม่อยู่ในฐานข้อมูลสำเนา) → อ่านชีตครั้งเดียวแล้วจำไว้ 6 ชม.
// HRC_VER เปลี่ยนเมื่อแก้ทะเบียนพนักงาน (hrSaveEmp) → รูปใหม่ขึ้นเอง
function hrcMyThumb_(b, empId) {
  var C = CacheService.getScriptCache(), k = 'HRCPH_' + empId + '_' + hrcVer_('HRC_VER'), hit = C.get(k);
  if (hit != null) return hit === '-' ? '' : hit;
  var t = '';
  try {
    var e = hrPeople_(b.ss).filter(function (x) { return x.id === empId; })[0];
    if (e && /^data:image\//.test(String(e.photoThumb))) t = String(e.photoThumb);
  } catch (e2) { return ''; }
  try { C.put(k, t || '-', 21600); } catch (e3) {}
  return t;
}
function hrClockMe(idToken) {
  try {
    var u = hrcUser_(idToken), b = hrcBook_(), me = hrcProfile_(b, u.id);
    if (!me) return { ok: false, error: 'ยังไม่ได้ลงทะเบียนใบหน้า' };
    var rb = b.rb(), e = hrById_(purRead_(rb, 'hr_emps'), me.empId) || {};
    var f = purRead_(rb, 'hr_faces').filter(function (x) { return x.lineUserId === u.id; })[0] || {};
    var at = f.enrolledAt || me.enrolledAt || ''; if (at instanceof Date) at = Utilities.formatDate(at, PUR_TZ_, 'yyyy-MM-dd HH:mm'); at = String(at);
    return { ok: true, photo: hrcMyThumb_(b, me.empId),
      emp: { code: e.code || '', startDate: purDate_(e.startDate) || '', empType: e.empType || '', nationality: e.nationality || '',
        // หน้า "ข้อมูลของฉัน" แบบแยกหมวด (ผู้ใช้ขอ 5/12/69) · เลขบัตรส่งแบบปิดบัง (เห็นแค่ 4 ตัวท้าย)
        gender: e.gender || '', religion: e.religion || '', birthDate: purDate_(e.birthDate) || '', education: e.education || '',
        idMask: hrcMaskId_(e.idNo), building: e.building || '', nameAlt: e.nameAlt || '',
        phone: String(e.phone || ''), addrNow: e.addrNow || '', emergencyName: e.emergencyName || '', emergencyPhone: String(e.emergencyPhone || '') },
      face: { at: at, lineName: f.lineName || '' } };
  } catch (e2) { var msg = String(e2.message || e2); return { ok: false, error: /[฀-๿]/.test(msg) ? msg : 'โหลดข้อมูลไม่ได้ — ลองใหม่อีกครั้ง' }; }
}

function hrcMaskId_(v) {
  var d = String(v || '').replace(/[^0-9A-Za-z]/g, '');
  if (d.length < 5) return d ? '••••' : '';
  return new Array(d.length - 3).join('•') + d.slice(-4);
}

// แท็บลงเวลาถูกเขียนโดยไม่ใช่การสแกนหน้า (นำเข้าไฟล์สแกนนิ้ว / HR แก้ / ลงให้ / ลบ / ย้ายรูป) → ประวัติต้องอ่านชีตใหม่ (hrClockMyTime)
var HRC_PUNCHING_ = false, HRC_NPW_DONE_ = false;
// แท็บการลาถูกเขียนโดยไม่ใช่การสแกนหน้า (ขอลา / อนุมัติ / HR แก้ ฯลฯ) → HRL_NPW · การสแกนหน้าเพิ่มแค่รายการมาสาย ซึ่งการหักลาช่วงเช้า / ประวัติไม่ใช้
var HRC_NPL_DONE_ = false;
function hrcTimeMark_(sheetId, tab) {
  if (HRC_PUNCHING_) return;
  var isT = tab === HRT_TABLE_.tab && !HRC_NPW_DONE_, isL = tab === 'การลา' && !HRC_NPL_DONE_;
  if (!isT && !isL) return;
  if (sheetId !== deptConfig_('HR').sheetId) return;
  if (isT) HRC_NPW_DONE_ = true; else HRC_NPL_DONE_ = true;
  try { props_().setProperty(isT ? 'HRT_NPW' : 'HRL_NPW', String(Date.now())); } catch (e) {}
}
// สำเนาแท็บการลาที่ใช้ได้แม้ไม่สด (ผู้ใช้ถาม 18/12/69 ทำไมบันทึกช้า: คนมาสายทุกคนต้องอ่านแท็บการลาจากชีตใหม่ทั้งแท็บ ~8 วินาที
// เพราะคนสายก่อนหน้าเพิ่มรายการมาสายลงแท็บนี้) — ใช้ได้เมื่อคัดลอกหลังการแก้แท็บการลาครั้งล่าสุดที่ไม่ใช่การสแกนหน้า
function hrcLeavesOk_() {
  var v = Number(props_().getProperty('HRL_NPW') || 0);
  if (!v) { v = Date.now(); try { props_().setProperty('HRL_NPW', String(v)); } catch (e) {} }   // ครั้งแรก: สำเนาก่อนหน้านี้ไม่รู้ว่ามีการแก้อะไร → อ่านใหม่ครั้งหนึ่ง
  return v;
}
