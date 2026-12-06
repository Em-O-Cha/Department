// ==================== สำรองข้อมูลไปบัญชีสำรอง (ผู้ใช้ขอ 6/12/69 หลังตรวจความปลอดภัย) ====================
// หน้าผู้ดูแลระบบ → "สำรองข้อมูล": ใส่อีเมลบัญชี Google สำรอง → ระบบแชร์ชีต / โฟลเดอร์ของทุกฝ่าย + ชีตของระบบอื่น
// ให้บัญชีนั้นแบบ "ดูอย่างเดียว" แล้วบัญชีสำรองใช้ "โปรแกรมสำรองข้อมูล" (โปรเจกต์ backup-pull) ดึงสำเนาไปเก็บเองทุกสัปดาห์
// รายการไฟล์ของระบบอื่น + รหัสโปรแกรม อยู่ใน BackupIds.gs (ไฟล์ส่วนตัว ไม่อยู่ใน repo สาธารณะ)
var BACKUP_SB_SHEET_NAME_ = 'สำรองข้อมูล Supabase (อัตโนมัติ)';   // members-line SbBackup.gs เขียนลงชีตชื่อนี้ทุกวัน

function bkTargets_() {
  var out = [];
  activeDepartments_().forEach(function (d) {
    if (d.exec) return;
    var c = deptConfig_(d.key);
    if (c.sheetId) out.push({ name: d.name + ' · Google Sheet', id: c.sheetId });
    if (c.folderId) out.push({ name: d.name + ' · โฟลเดอร์ไฟล์', id: c.folderId, folder: true });
  });
  try {   // ฝ่ายบัญชี: ชีต CP Ram + ชีตค่าใช้จ่าย (เชื่อมแยกในหน้าเว็บฝ่ายบัญชี)
    var acc = findDept_('ACC');
    if (acc && deptConfig_('ACC').sheetId) {
      var main = accBook_(acc), cp = cpSheetId_(main), ap = apSheetId_(main);
      if (cp) out.push({ name: 'ฝ่ายบัญชี · ตารางส่งสินค้า CP Ram', id: cp });
      if (ap) out.push({ name: 'ฝ่ายบัญชี · ค่าใช้จ่าย (จ่าย)', id: ap });
    }
  } catch (e) {}
  if (typeof BACKUP_EXTRA_IDS_ !== 'undefined') BACKUP_EXTRA_IDS_.forEach(function (x) { out.push({ name: x.name, id: x.id }); });
  out.push({ name: 'สำรองข้อมูล Supabase (สมาชิก / ใบเสร็จ / ออเดอร์)', id: bkSbSheet_() });
  if (typeof BACKUP_SCRIPT_ID_ !== 'undefined') out.push({ name: 'โปรแกรมสำรองข้อมูล', id: BACKUP_SCRIPT_ID_, prog: true });
  var seen = {};
  return out.filter(function (x) { if (!x.id || seen[x.id]) return false; seen[x.id] = 1; return true; });
}
// ชีตที่ members-line สำรองข้อมูล Supabase ลงทุกวัน (หาตามชื่อ — ยังไม่มีก็สร้างไว้ก่อน)
function bkSbSheet_() {
  var it = DriveApp.getFilesByName(BACKUP_SB_SHEET_NAME_);
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) return f.getId(); }
  return SpreadsheetApp.create(BACKUP_SB_SHEET_NAME_).getId();
}
function bkScriptUrl_() { return typeof BACKUP_SCRIPT_ID_ !== 'undefined' ? 'https://script.google.com/d/' + BACKUP_SCRIPT_ID_ + '/edit' : ''; }

function adminBackupStatus(token) {
  requireAdmin_(token);
  var p = props_(), last = JSON.parse(p.getProperty('BACKUP_LAST') || 'null');
  return { ok: true, email: p.getProperty('BACKUP_EMAIL') || '', last: last, scriptUrl: bkScriptUrl_() };
}

// แชร์ทุกไฟล์ให้บัญชีสำรอง (ดูอย่างเดียว) · เปลี่ยนอีเมล = เอาสิทธิ์ของอีเมลเดิมออกด้วย
function adminBackupShare(token, email) {
  requireAdmin_(token);
  email = String(email || '').trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) return { ok: false, error: 'อีเมลไม่ถูกต้อง' };
  var me = String(ownerEmail_() || '').toLowerCase();
  if (email === me) return { ok: false, error: 'ต้องเป็นบัญชีสำรองแยกต่างหาก ไม่ใช่บัญชีที่ใช้ระบบอยู่ตอนนี้' };
  var p = props_(), old = String(p.getProperty('BACKUP_EMAIL') || '').toLowerCase();
  var rows = bkTargets_().map(function (x) {
    try {
      var f = x.folder ? DriveApp.getFolderById(x.id) : DriveApp.getFileById(x.id);
      f.addViewer(email);
      if (old && old !== email) try { f.removeViewer(old); } catch (e1) {}
      return { name: x.name, ok: true, folder: !!x.folder, prog: !!x.prog };
    } catch (e) {
      var m = String(e && e.message || e);
      return { name: x.name, ok: false, folder: !!x.folder, prog: !!x.prog,
        error: /access|permission|สิทธิ์|denied/i.test(m) ? 'ไม่มีสิทธิ์แชร์ไฟล์นี้ (ให้เจ้าของไฟล์แชร์เอง)' : 'แชร์ไม่ได้: ' + m.slice(0, 120) };
    }
  });
  var ok = rows.filter(function (r) { return r.ok; }).length;
  p.setProperty('BACKUP_EMAIL', email);
  var last = { at: Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm'), ok: ok, fail: rows.length - ok };
  p.setProperty('BACKUP_LAST', JSON.stringify(last));
  return { ok: true, email: email, rows: rows, last: last, scriptUrl: bkScriptUrl_() };
}
