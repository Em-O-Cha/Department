// ==================== ฝ่าย Graphic Design (GD) — งานออกแบบ (ผู้ใช้ขอ 1/12/69) ====================
// หน้าเว็บ: Department/graphic.js (window.GDM) · ข้อมูลอยู่ใน Google Sheet + โฟลเดอร์ของฝ่าย (ตั้งลิงก์ในหน้าผู้ดูแลแล้ว)
// งาน 1 แถว = งานออกแบบ 1 งาน · kind = label (ฉลาก & สินค้า) | ad (Artwork โฆษณา)
//  - ฉลาก & สินค้า: รับ Brief (ชื่องาน · แบรนด์ · กลุ่มลูกค้า · ข้อมูลฉลาก/สินค้า · ความเร่งด่วน · วันที่รับงาน · กำหนดเสร็จ)
//    → ไฟล์ Artwork (PNG / JPG) → วันที่เสร็จจริง · เอกสารลูกค้าเซ็น Approve (รูป / PDF) · วันที่ส่งโรงพิมพ์
//  - Artwork โฆษณา: ชื่องาน · แบรนด์ · แพลตฟอร์ม · วันที่รับงาน · กำหนดเสร็จ · วันที่เสร็จจริง · ไฟล์งาน
//  - สถานะ (ทั้ง 2 แบบ): รอการออกแบบ · กำลังออกแบบ · รอลูกค้าเซ็น Approve กลับ · ออกแบบเรียบร้อย · พักงานออกแบบ · ยกเลิกออกแบบ

var GD_TABLES_ = {
  gd_jobs: { tab: 'งานออกแบบ', cols: [
    ['id', 'รหัส'], ['code', 'เลขที่งาน'], ['kind', 'ประเภทงาน'], ['name', 'ชื่องาน'], ['brand', 'แบรนด์'],
    ['customers', 'กลุ่มลูกค้า'], ['platforms', 'แพลตฟอร์ม'], ['urgency', 'ความเร่งด่วน'],
    ['product', 'ชื่อสินค้า'], ['size', 'ขนาด / น้ำหนัก'], ['brief', 'ข้อมูลฉลาก / รายละเอียด Brief'],
    ['recvDate', 'วันที่รับงาน'], ['dueDate', 'กำหนดเสร็จ'], ['doneDate', 'วันที่เสร็จจริง'], ['printDate', 'วันที่ส่งโรงพิมพ์'],
    ['status', 'สถานะ'], ['designer', 'ผู้ออกแบบ'], ['requester', 'ผู้สั่งงาน'],
    ['files', 'ไฟล์ Artwork'], ['approve', 'เอกสาร Approve'], ['note', 'หมายเหตุ'], ['briefFiles', 'ภาพประกอบ Brief'],
    ['finals', 'ส่ง Artwork Final'],
    ['createdAt', 'สร้างเมื่อ'], ['updatedAt', 'แก้ไขล่าสุด']] },
  gd_settings: { tab: 'ตั้งค่า', cols: [['id', 'รายการ'], ['value', 'ค่า']] }
};
var GD_KIND_ = { label: 'ฉลาก & สินค้า', ad: 'Artwork โฆษณา' };
var GD_STATUS_ = { wait: 'รอการออกแบบ', doing: 'กำลังออกแบบ', approve: 'รอลูกค้าเซ็น Approve กลับ', done: 'ออกแบบเรียบร้อย', hold: 'พักงานออกแบบ', cancel: 'ยกเลิกออกแบบ' };
var GD_URG_ = { low: 'ไม่เร่ง', normal: 'ปกติ', high: 'ด่วน', urgent: 'ด่วนมาก' };
var GD_SETTINGS_DEFAULT_ = {
  brands: 'Em-O-Cha (Export), เอมโอชา (TH), UMAMISOU, OEM Sahala, OEM PONO',
  customers: '7-11, Online',
  platforms: 'Facebook, Instagram, TikTok, LINE OA, Shopee, Lazada, Website, YouTube, ป้าย / สิ่งพิมพ์',
  designers: '',
  // รายชื่อให้เลือกในฟอร์มงาน แยกตามประเภทงาน (ผู้ใช้ขอ 1/12/69) · ค่าตั้งต้นอยู่ใน GdPeople.gs (ไม่อยู่ใน repo สาธารณะ)
  reqLabel: '', desLabel: '', reqAd: '', desAd: ''
};
var GD_MAX_ART_ = 30, GD_MAX_APPROVE_ = 5, GD_MAX_BRIEF_ = 10, GD_MAX_MB_ = 20;
// ส่ง Artwork Final (ผู้ใช้ขอ 1/12/69): เสร็จครั้งแรกแล้วอาจต้องแก้อีกหลายรอบ → เก็บได้ 5 ครั้ง แต่ละครั้ง = วันที่ + สิ่งที่แก้ไข + ภาพไม่เกิน 5 ภาพ
// คอลัมน์ finals = JSON [{date, note, files: [...]}] ตามลำดับครั้ง · ช่องแนบไฟล์ = final1 … final5
var GD_MAX_FINALS_ = 5, GD_MAX_FINAL_IMG_ = 5;
function gdFinals_(v) {
  var a; try { a = typeof v === 'string' ? JSON.parse(v || '[]') : v; } catch (e) { a = []; }
  return (Array.isArray(a) ? a : []).slice(0, GD_MAX_FINALS_).map(function (r) {
    r = r || {};
    return { date: purDate_(r.date) || '', note: gdText_(r.note, 1000), files: Array.isArray(r.files) ? r.files : purParseFiles_(r.files) };
  });
}
// ช่องแนบไฟล์ → { key: files | approve | briefFiles } หรือ { fin: index ของครั้งที่ (0–4) }
function gdSlot_(slot) {
  var m = /^final([1-5])$/.exec(String(slot || ''));
  if (m) return { fin: +m[1] - 1 };
  return { key: slot === 'approve' ? 'approve' : slot === 'briefFiles' ? 'briefFiles' : 'files' };
}

// ---------- พื้นฐาน ----------
function requireGd_(token) {
  var dept = requireDept_(token);
  if (DEPT_MODULES_[dept.key] !== 'graphic') throw new Error('แผนกนี้ไม่มีระบบงานออกแบบ');
  return dept;
}
function gdRegister_() {
  Object.keys(GD_TABLES_).forEach(function (k) { PUR_TABLES_[k] = GD_TABLES_[k]; });
  ['recvDate', 'dueDate', 'doneDate', 'printDate'].forEach(function (k) { PUR_DATE_KEYS_[k] = 1; });
}
function gdBook_(dept) { gdRegister_(); return purBook_(dept); }
function gdReadBook_(dept) { return deptReadBook_(dept, gdBook_, gdRegister_); }
function gdText_(v, max) { return String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max || 1000); }
function gdLines_(v, maxN, maxLen) {
  var a = Array.isArray(v) ? v : String(v || '').split(/\n|,(?=\s*\S)/);
  var seen = {}, out = [];
  a.forEach(function (x) { x = purClean_(x, maxLen || 80); if (x && !seen[x]) { seen[x] = 1; out.push(x); } });
  return out.slice(0, maxN || 60);
}
function gdSettings_(ss) {
  var s = {};
  Object.keys(GD_SETTINGS_DEFAULT_).forEach(function (k) { s[k] = GD_SETTINGS_DEFAULT_[k]; });
  if (typeof GD_PEOPLE_DEFAULT_ !== 'undefined') Object.keys(GD_PEOPLE_DEFAULT_).forEach(function (k) { if (!s[k]) s[k] = GD_PEOPLE_DEFAULT_[k]; });
  purRead_(ss, 'gd_settings').forEach(function (x) { if (x.id && GD_SETTINGS_DEFAULT_.hasOwnProperty(x.id)) s[x.id] = String(x.value == null ? '' : x.value); });
  return s;
}
function gdNextCode_(list, kind, date) {
  var pre = (kind === 'ad' ? 'GA' : 'GL') + String(date).slice(2, 4) + String(date).slice(5, 7) + '-', n = 0;
  list.forEach(function (x) { if (String(x.code).indexOf(pre) === 0) n = Math.max(n, parseInt(String(x.code).slice(pre.length), 10) || 0); });
  return pre + ('00' + (n + 1)).slice(-3);
}
function gdOut_(j, today) {
  j.customers = gdLines_(j.customers, 20); j.platforms = gdLines_(j.platforms, 30);
  j.files = purParseFiles_(j.files); j.approve = purParseFiles_(j.approve); j.briefFiles = purParseFiles_(j.briefFiles);
  j.finals = gdFinals_(j.finals);
  j.kind = j.kind === 'ad' ? 'ad' : 'label';
  j.status = GD_STATUS_[j.status] ? j.status : 'wait';
  j.urgency = GD_URG_[j.urgency] ? j.urgency : 'normal';
  j.open = j.status === 'wait' || j.status === 'doing' || j.status === 'approve';
  j.overdue = j.open && !!j.dueDate && j.dueDate < today;
  return j;
}

// ---------- ไฟล์ ----------
function gdFallback_() {
  var name = 'ไฟล์งานออกแบบ (Graphic Design)', it = DriveApp.getRootFolder().getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.getRootFolder().createFolder(name);
}
function gdFolder_(dept, name) {
  var fid = deptConfig_(dept.key).folderId;
  if (fid) {
    try {
      var parent = DriveApp.getFolderById(fid), it = parent.getFoldersByName(name);
      return it.hasNext() ? it.next() : parent.createFolder(name);
    } catch (e) {}
  }
  var fb = gdFallback_(), it2 = fb.getFoldersByName(name);
  return it2.hasNext() ? it2.next() : fb.createFolder(name);
}
// แชร์แบบมีลิงก์ดูได้ (หน้าเว็บแสดงรูปย่อได้) · โฟลเดอร์ของบัญชีฝ่ายแชร์ไม่ได้ → ย้ายสำเนาไป Drive ของบัญชีสคริปต์
function gdShare_(file) {
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); return file; }
  catch (e) {
    var copy = file.makeCopy(file.getName(), gdFallback_());
    copy.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    try { file.setTrashed(true); } catch (e2) {}
    return copy;
  }
}
function gdTrash_(files) { (files || []).forEach(function (f) { try { if (f && f.id) DriveApp.getFileById(f.id).setTrashed(true); } catch (e) {} }); }

// ---------- โหลด ----------
function gdLoad(token) {
  var dept = requireGd_(token), ss = gdReadBook_(dept), today = purToday_();
  return { ok: true, today: today, settings: gdSettings_(ss), hasFolder: !!deptConfig_(dept.key).folderId,
    jobs: purRead_(ss, 'gd_jobs').map(function (j) { return gdOut_(j, today); }) };
}

// หน้าผู้บริหาร (Executive.gs EXEC_BASE_.GD · ผู้ใช้ขอ 1/12/69): ข้อมูลเดียวกับ Dashboard ของฝ่าย แต่ตัดช่องที่ไม่ได้ใช้ออก
// ใช้ตัววาดเดียวกัน GDM.dashHtml (graphic.js) · ช่วงวันที่มาจากหน้าผู้บริหาร
function gdDashData_(dept) {
  var ss = gdReadBook_(dept), today = purToday_();
  var jobs = purRead_(ss, 'gd_jobs').map(function (j) {
    j = gdOut_(j, today);
    return { id: j.id, code: j.code, kind: j.kind, name: j.name, brand: j.brand, customers: j.customers, platforms: j.platforms,
      urgency: j.urgency, status: j.status, recvDate: j.recvDate, dueDate: j.dueDate, doneDate: j.doneDate, printDate: j.printDate,
      open: j.open, overdue: j.overdue, files: j.files.slice(0, 1), approve: j.approve.map(function () { return {}; }), updatedAt: j.updatedAt,
      finals: j.finals.map(function (f) { return { date: f.date, files: f.files.slice(0, 1) }; }) };
  });
  return { kind: 'graphic', today: today, jobs: jobs };
}

// ---------- บันทึกงาน ----------
function gdSaveJob(token, j) {
  var dept = requireGd_(token);
  j = j || {};
  var kind = j.kind === 'ad' ? 'ad' : 'label';
  var name = purClean_(j.name, 150);
  if (!name) return { ok: false, error: 'ใส่ชื่องาน' };
  var recv = purDate_(j.recvDate), due = purDate_(j.dueDate), done = purDate_(j.doneDate), print = purDate_(j.printDate);
  if (!recv) return { ok: false, error: 'ใส่วันที่รับงาน' };
  if (kind === 'label' && !due) return { ok: false, error: 'ใส่กำหนดเสร็จ' };
  if (due && due < recv) return { ok: false, error: 'กำหนดเสร็จต้องไม่ก่อนวันที่รับงาน' };
  if (done && done < recv) return { ok: false, error: 'วันที่เสร็จจริงต้องไม่ก่อนวันที่รับงาน' };
  if (print && print < recv) return { ok: false, error: 'วันที่ส่งโรงพิมพ์ต้องไม่ก่อนวันที่รับงาน' };
  var st = GD_STATUS_[j.status] ? j.status : 'wait';
  if (st === 'done' && !done) done = purToday_();
  if (kind === 'ad' && !gdLines_(j.platforms).length) return { ok: false, error: 'เลือกแพลตฟอร์มอย่างน้อย 1 ช่องทาง' };
  var finIn = (Array.isArray(j.finals) ? j.finals : []).slice(0, GD_MAX_FINALS_);
  for (var fi = 0; fi < finIn.length; fi++) {
    var fd = purDate_((finIn[fi] || {}).date);
    if (!fd) return { ok: false, error: 'ส่ง Artwork Final ครั้งที่ ' + (fi + 1) + ': ใส่วันที่ส่ง' };
    if (fd < recv) return { ok: false, error: 'ส่ง Artwork Final ครั้งที่ ' + (fi + 1) + ': วันที่ต้องไม่ก่อนวันที่รับงาน' };
  }
  return purLocked_(function () {
    var ss = gdBook_(dept), list = purRead_(ss, 'gd_jobs'), now = purNow_();
    var old = j.id ? list.filter(function (x) { return x.id === j.id; })[0] : null;
    if (j.id && !old) return { ok: false, error: 'ไม่พบงานนี้ (อาจถูกลบไปแล้ว)' };
    var o = old || { id: purId_('GD'), code: gdNextCode_(list, kind, recv), kind: kind, files: '[]', approve: '[]', briefFiles: '[]', finals: '[]', createdAt: now };
    // ครั้งที่ส่ง Final: วันที่ / สิ่งที่แก้ไข มาจากฟอร์ม · ภาพของแต่ละครั้งคงไว้ตามลำดับ · ครั้งที่ถูกลบออก (ท้ายรายการ) → ภาพไปถังขยะ
    var finOld = gdFinals_(old ? old.finals : '[]');
    var finNew = finIn.map(function (r, i) { return { date: purDate_(r.date), note: gdText_(r.note, 1000), files: (finOld[i] || {}).files || [] }; });
    finOld.slice(finNew.length).forEach(function (r) { gdTrash_(r.files); });
    var prevSt = old ? old.status : '';
    o.name = name; o.brand = purClean_(j.brand, 80);
    o.customers = kind === 'label' ? gdLines_(j.customers, 20).join('\n') : '';
    o.platforms = kind === 'ad' ? gdLines_(j.platforms, 30).join('\n') : '';
    o.urgency = GD_URG_[j.urgency] ? j.urgency : 'normal';
    o.product = purClean_(j.product, 150); o.size = purClean_(j.size, 80); o.brief = gdText_(j.brief, 3000);
    o.recvDate = recv; o.dueDate = due; o.doneDate = done; o.printDate = kind === 'label' ? print : '';
    o.status = st; o.designer = purClean_(j.designer, 80); o.requester = purClean_(j.requester, 80);
    o.note = gdText_(j.note, 1000); o.updatedAt = now;
    o.finals = JSON.stringify(finNew);
    purWrite_(ss, 'gd_jobs', o);
    purLogWrite_(ss, old ? 'แก้งานออกแบบ' : 'เพิ่มงานออกแบบ', 'gd_jobs', o.id,
      o.code + ' ' + o.name + ' · ' + GD_STATUS_[st] + (old && prevSt !== st ? ' (เดิม ' + (GD_STATUS_[prevSt] || prevSt) + ')' : '')
      + (finNew.length !== finOld.length ? ' · ส่ง Final ' + finNew.length + ' ครั้ง' : ''));
    var row = purRead_(ss, 'gd_jobs').filter(function (x) { return x.id === o.id; })[0];
    return { ok: true, job: gdOut_(row, purToday_()) };
  });
}
function gdDeleteJob(token, id) {
  var dept = requireGd_(token);
  return purLocked_(function () {
    var ss = gdBook_(dept), row = purRead_(ss, 'gd_jobs').filter(function (x) { return x.id === id; })[0];
    if (!row) return { ok: false, error: 'ไม่พบงานนี้' };
    gdTrash_(purParseFiles_(row.files).concat(purParseFiles_(row.approve), purParseFiles_(row.briefFiles)));
    gdFinals_(row.finals).forEach(function (r) { gdTrash_(r.files); });
    purSheet_(ss, 'gd_jobs').deleteRow(row._row);
    purLogWrite_(ss, 'ลบงานออกแบบ', 'gd_jobs', id, row.code + ' ' + row.name);
    return { ok: true };
  });
}

// ---------- แนบไฟล์ ----------
// slot = files (Artwork: PNG / JPG) | approve (เอกสารลูกค้าเซ็น Approve: รูป / PDF) | briefFiles (ภาพประกอบ Brief: PNG / JPG, ผู้ใช้ขอ 1/12/69) · ส่งไฟล์จริงไม่ย่อ (≤ 20 MB)
function gdUploadFile(token, id, slot, name, mime, b64) {
  var dept = requireGd_(token), sl = gdSlot_(slot), fin = sl.fin;
  mime = String(mime || '');
  var isImg = /^image\/(png|jpeg)$/.test(mime);
  if (sl.key === 'files' && !isImg) return { ok: false, error: 'ไฟล์ Artwork ต้องเป็น PNG หรือ JPG' };
  if (sl.key === 'briefFiles' && !isImg) return { ok: false, error: 'ภาพประกอบ Brief ต้องเป็น PNG หรือ JPG' };
  if (fin != null && !isImg) return { ok: false, error: 'ภาพส่ง Artwork Final ต้องเป็น PNG หรือ JPG' };
  if (sl.key === 'approve' && !/^(image\/(png|jpeg)|application\/pdf)$/.test(mime)) return { ok: false, error: 'เอกสาร Approve ต้องเป็นรูป (PNG / JPG) หรือ PDF' };
  var bytes = Utilities.base64Decode(String(b64 || '').replace(/^data:[^,]+,/, ''));
  if (!bytes.length) return { ok: false, error: 'ไฟล์ว่าง' };
  if (bytes.length > GD_MAX_MB_ * 1024 * 1024) return { ok: false, error: 'ไฟล์ใหญ่เกิน ' + GD_MAX_MB_ + ' MB' };
  var cur = purRead_(gdBook_(dept), 'gd_jobs').filter(function (x) { return x.id === id; })[0];
  if (!cur) return { ok: false, error: 'บันทึกงานก่อน แล้วค่อยแนบไฟล์' };
  var curFiles, max;
  if (fin != null) {
    var cf = gdFinals_(cur.finals)[fin];
    if (!cf) return { ok: false, error: 'บันทึกการส่ง Final ครั้งที่ ' + (fin + 1) + ' ก่อน แล้วค่อยแนบภาพ' };
    curFiles = cf.files; max = GD_MAX_FINAL_IMG_;
  } else {
    curFiles = purParseFiles_(cur[sl.key]);
    max = sl.key === 'approve' ? GD_MAX_APPROVE_ : sl.key === 'briefFiles' ? GD_MAX_BRIEF_ : GD_MAX_ART_;
  }
  if (curFiles.length >= max) return { ok: false, error: 'แนบได้สูงสุด ' + max + ' ไฟล์' };
  var safe = purClean_(name, 80).replace(/[\\/:*?"<>|]/g, '_') || (fin != null ? 'final' + (fin + 1) : sl.key === 'approve' ? 'approve' : sl.key === 'briefFiles' ? 'brief' : 'artwork');
  var folder = fin != null ? 'Artwork Final (ส่งแก้ไข)' : sl.key === 'approve' ? 'เอกสาร Approve ลูกค้า' : sl.key === 'briefFiles' ? 'ภาพประกอบ Brief' : (cur.kind === 'ad' ? 'Artwork โฆษณา' : 'Artwork ฉลาก & สินค้า');
  var file = gdShare_(gdFolder_(dept, folder).createFile(Utilities.newBlob(bytes, mime, cur.code + (fin != null ? '_Final' + (fin + 1) : '') + '_' + safe)));
  var f = { id: file.getId(), name: safe, mime: mime, size: bytes.length, url: 'https://lh3.googleusercontent.com/d/' + file.getId(), at: purNow_() };
  return purLocked_(function () {
    var ss = gdBook_(dept), o = purRead_(ss, 'gd_jobs').filter(function (x) { return x.id === id; })[0];
    if (!o) { gdTrash_([f]); return { ok: false, error: 'ไม่พบงานนี้' }; }
    var files;
    if (fin != null) {
      var fl = gdFinals_(o.finals);
      if (!fl[fin]) { gdTrash_([f]); return { ok: false, error: 'ไม่พบการส่ง Final ครั้งที่ ' + (fin + 1) }; }
      fl[fin].files.push(f); files = fl[fin].files; o.finals = JSON.stringify(fl);
    } else {
      files = purParseFiles_(o[sl.key]); files.push(f); o[sl.key] = JSON.stringify(files);
    }
    o.updatedAt = purNow_();
    purWrite_(ss, 'gd_jobs', o);
    purLogWrite_(ss, fin != null ? 'แนบภาพส่ง Final ครั้งที่ ' + (fin + 1) : sl.key === 'approve' ? 'แนบเอกสาร Approve' : sl.key === 'briefFiles' ? 'แนบภาพประกอบ Brief' : 'แนบไฟล์ Artwork', 'gd_jobs', id, o.code + ' · ' + safe);
    return { ok: true, files: files };
  });
}
function gdRemoveFile(token, id, slot, fileId) {
  var dept = requireGd_(token), sl = gdSlot_(slot), fin = sl.fin;
  return purLocked_(function () {
    var ss = gdBook_(dept), o = purRead_(ss, 'gd_jobs').filter(function (x) { return x.id === id; })[0];
    if (!o) return { ok: false, error: 'ไม่พบงานนี้' };
    var fl = fin != null ? gdFinals_(o.finals) : null;
    if (fin != null && !fl[fin]) return { ok: false, error: 'ไม่พบการส่ง Final ครั้งที่ ' + (fin + 1) };
    var all = fin != null ? fl[fin].files : purParseFiles_(o[sl.key]), gone = all.filter(function (x) { return x.id === fileId; })[0];
    if (!gone) return { ok: false, error: 'ไม่พบไฟล์นี้' };
    var files = all.filter(function (x) { return x.id !== fileId; });
    if (fin != null) { fl[fin].files = files; o.finals = JSON.stringify(fl); } else o[sl.key] = JSON.stringify(files);
    o.updatedAt = purNow_();
    purWrite_(ss, 'gd_jobs', o);
    gdTrash_([gone]);
    purLogWrite_(ss, fin != null ? 'ลบภาพส่ง Final ครั้งที่ ' + (fin + 1) : sl.key === 'approve' ? 'ลบเอกสาร Approve' : sl.key === 'briefFiles' ? 'ลบภาพประกอบ Brief' : 'ลบไฟล์ Artwork', 'gd_jobs', id, o.code + ' · ' + gone.name);
    return { ok: true, files: files };
  });
}

// ---------- ตั้งค่า (แบรนด์ / กลุ่มลูกค้า / แพลตฟอร์ม / ผู้ออกแบบ) ----------
function gdSaveSettings(token, s) {
  var dept = requireGd_(token);
  s = s || {};
  return purLocked_(function () {
    var ss = gdBook_(dept), rows = purRead_(ss, 'gd_settings'), changed = [];
    Object.keys(GD_SETTINGS_DEFAULT_).forEach(function (k) {
      if (s[k] === undefined) return;
      var val = gdLines_(s[k], 60, 80).join(', ');
      var r = rows.filter(function (x) { return x.id === k; })[0];
      if (r && String(r.value) === val) return;
      if (!r && val === GD_SETTINGS_DEFAULT_[k]) return;
      purWrite_(ss, 'gd_settings', r ? Object.assign(r, { value: val }) : { id: k, value: val });
      changed.push(k);
    });
    if (changed.length) purLogWrite_(ss, 'แก้ตั้งค่า', 'gd_settings', changed.join(','), '');
    return { ok: true, settings: gdSettings_(ss) };
  });
}
function gdLog(token, limit) {
  var dept = requireGd_(token), ss = gdBook_(dept);
  return { ok: true, rows: purRead_(ss, 'log').reverse().slice(0, Math.min(500, Number(limit) || 200)) };
}
