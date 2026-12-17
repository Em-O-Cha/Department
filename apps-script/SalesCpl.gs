// ==================== ฝ่ายขาย (SALES) — เรื่องร้องเรียนสินค้า (ผู้ใช้ขอ 15/12/69) ====================
// แยกเป็นของฝ่ายขายเอง ไม่เชื่อมกับระบบข้อร้องเรียนของ QA (ผู้ใช้เลือก) · หน้าเว็บ Department/salescpl.js (window.SALESC) ในการ์ดฝ่ายขาย
// ข้อมูล: Google Sheet ของฝ่ายขาย (ถ้าผู้ดูแลระบบตั้งลิงก์ไว้) ไม่งั้นระบบสร้างชีต "เรื่องร้องเรียนสินค้า (ฝ่ายขาย)" ใน Drive ของบัญชีสคริปต์เอง
//   (รหัสชีตใน Script Property SALES_CPL_SHEET) · รูปเก็บใน Drive แบบส่วนตัว (ไม่เปิดลิงก์สาธารณะ) หน้าเว็บขอดูผ่าน scPhotos
// 1 เรื่อง = 1 แถว: รับเรื่อง (ช่องทาง ออเดอร์ ลูกค้า สินค้า ปัญหา รูป) → ดำเนินการ (ผู้รับผิดชอบ ตอบลูกค้า การชดเชย) → ปิดเรื่อง (สรุปผล)

var SC_TABLES_ = {
  sc_complaints: { tab: 'เรื่องร้องเรียนสินค้า', cols: [
    ['id', 'รหัส'], ['code', 'เลขที่'], ['recvDate', 'วันที่รับเรื่อง'], ['receiver', 'ผู้รับเรื่อง'], ['channel', 'ช่องทาง'], ['orderNo', 'เลขที่ออเดอร์'],
    ['custName', 'ชื่อลูกค้า'], ['custPhone', 'เบอร์โทรลูกค้า'], ['product', 'สินค้า'], ['qty', 'จำนวนที่มีปัญหา'], ['lot', 'LOT / วันหมดอายุ'],
    ['issueType', 'ประเภทปัญหา'], ['detail', 'รายละเอียดปัญหา'], ['files', 'รูปปัญหา'],
    ['status', 'สถานะ'], ['owner', 'ผู้รับผิดชอบ'], ['replyDate', 'วันที่ตอบลูกค้า'],
    ['remedy', 'การชดเชย'], ['remedyCost', 'มูลค่าชดเชย (บาท)'], ['remedyNote', 'รายละเอียดการชดเชย'],
    ['qaReplyDate', 'วันที่ QA ตอบกลับ'], ['qaBy', 'QA ผู้ตอบ'], ['qaReply', 'QA ตอบกลับลูกค้าอย่างไร'], ['qaFiles', 'รูป / วิดีโอคำตอบ QA'],
    ['closeDate', 'วันที่ปิดเรื่อง'], ['result', 'สรุปผล'], ['days', 'ระยะเวลา (วัน)'],
    ['createdAt', 'สร้างเมื่อ'], ['updatedAt', 'แก้ไขล่าสุด']] },
  sc_settings: { tab: 'ตั้งค่าเรื่องร้องเรียน', cols: [['id', 'รายการ'], ['value', 'ค่า']] }
};
var SC_STATUS_ = { new: 'รับเรื่องแล้ว', doing: 'กำลังดำเนินการ', wait: 'รอลูกค้า / รอสินค้า', check: 'ได้รับสินค้าแล้ว กำลังตรวจสอบ', done: 'ปิดเรื่องแล้ว', cancel: 'ยกเลิก' };
var SC_SETTINGS_DEFAULT_ = {
  channels: 'TikTok Shop\nShopee\nLazada\nLINE Shop / LINE OA\nFacebook\nInstagram (IG)\n7-Eleven\nหน้าร้าน / บูธ\nตัวแทนจำหน่าย\nโทรศัพท์\nอื่น ๆ',
  issueTypes: 'สินค้าเสียหายจากการขนส่ง\nส่งผิด / ส่งไม่ครบ\nส่งช้า\nบรรจุภัณฑ์รั่ว / แตก\nสิ่งแปลกปลอม\nรสชาติ / กลิ่นผิดปกติ\nเชื้อรา / เน่าเสีย\nหมดอายุ / ใกล้หมดอายุ\nฉลากไม่ถูกต้อง\nอื่น ๆ',
  remedies: 'ส่งสินค้าใหม่ให้\nคืนเงิน\nให้ส่วนลด / คูปอง\nส่งสินค้าชดเชยเพิ่ม\nขอโทษ / ชี้แจง\nไม่มีการชดเชย',
  people: '', products: '', closeDays: '7'
};
var SC_MAX_PHOTOS_ = 10, SC_MAX_MB_ = 10, SC_MAX_VIDEOS_ = 3;
function scCol_(slot) { return slot === 'qa' ? 'qaFiles' : 'files'; }
function scIsVid_(f) { return /^video\//.test(String((f && f.mime) || '')); }

// ---------- พื้นฐาน ----------
function requireSales_(token) {
  var dept = requireDept_(token);
  if (DEPT_MODULES_[dept.key] !== 'sales') throw new Error('แผนกนี้ไม่มีระบบงานขาย');
  return dept;
}
function scRegister_() {
  Object.keys(SC_TABLES_).forEach(function (k) { PUR_TABLES_[k] = SC_TABLES_[k]; });
  ['recvDate', 'replyDate', 'qaReplyDate', 'closeDate'].forEach(function (k) { PUR_DATE_KEYS_[k] = 1; });
  ['remedyCost', 'days'].forEach(function (k) { PUR_NUM_KEYS_[k] = 1; });
}
// รหัสชีตที่เก็บเรื่องร้องเรียน: ชีตของฝ่ายขาย (ตั้งในหน้าผู้ดูแลระบบ) หรือชีตที่ระบบสร้างให้ (ครั้งแรกที่เปิดหน้า)
function scSheetId_(create) {
  var id = deptConfig_('SALES').sheetId;
  if (id) return id;
  var P = PropertiesService.getScriptProperties();
  id = P.getProperty('SALES_CPL_SHEET');
  if (id || !create) return id || '';
  var lock = LockService.getUserLock();   // ไม่ใช้ script lock (คำสั่งบันทึกถือ script lock อยู่)
  lock.waitLock(20000);
  try {
    id = P.getProperty('SALES_CPL_SHEET');
    if (!id) {
      var ss = SpreadsheetApp.create('เรื่องร้องเรียนสินค้า (ฝ่ายขาย)');
      try { ss.setSpreadsheetTimeZone(PUR_TZ_); } catch (e) {}
      id = ss.getId();
      P.setProperty('SALES_CPL_SHEET', id);
    }
  } finally { lock.releaseLock(); }
  return id;
}
function scBook_(id) {
  scRegister_();
  id = id || scSheetId_(true);
  var ss = SpreadsheetApp.openById(id);
  // ชีตที่ระบบสร้างเอง: แท็บแรกว่าง "Sheet1" → ใช้เป็นแท็บเรื่องร้องเรียน
  try {
    if (!ss.getSheetByName(SC_TABLES_.sc_complaints.tab)) {
      var first = ss.getSheets()[0];
      if (ss.getSheets().length === 1 && first.getLastRow() === 0 && /^(Sheet1|ชีต1|แผ่นงาน1)$/.test(first.getName())) first.setName(SC_TABLES_.sc_complaints.tab);
    }
  } catch (e) {}
  return ss;
}
function scText_(v, max) { return String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max || 1000); }
function scSettings_(ss) {
  var s = {};
  Object.keys(SC_SETTINGS_DEFAULT_).forEach(function (k) { s[k] = SC_SETTINGS_DEFAULT_[k]; });
  var rows = purRead_(ss, 'sc_settings');
  rows.forEach(function (x) { if (x.id && SC_SETTINGS_DEFAULT_.hasOwnProperty(x.id)) s[x.id] = String(x.value == null ? '' : x.value); });
  scAddIg_(ss, rows, s);
  return s;
}
// เพิ่ม "Instagram (IG)" ในช่องทางที่บันทึกไว้แล้ว ครั้งเดียว (ผู้ใช้ขอ 15/12/69) — ลบออกเองภายหลังได้ ไม่กลับมาอีก
function scAddIg_(ss, rows, s) {
  var P = PropertiesService.getScriptProperties();
  if (P.getProperty('SC_IG_ADDED')) return;
  try {
    var r = rows.filter(function (x) { return x.id === 'channels'; })[0];
    if (r && !/instagram|(^|\W)ig(\W|$)/i.test(String(r.value))) {
      var a = String(r.value).split('\n'), i = -1;
      a.forEach(function (x, k) { if (/facebook/i.test(x)) i = k; });
      a.splice(i >= 0 ? i + 1 : a.length, 0, 'Instagram (IG)');
      s.channels = a.join('\n');
      purWrite_(ss, 'sc_settings', { _row: r._row, id: 'channels', value: s.channels });
    }
    P.setProperty('SC_IG_ADDED', '1');
  } catch (e) {}
}
function scNextCode_(list, date) {
  var pre = 'SC' + String(date).slice(2, 4) + String(date).slice(5, 7) + '-', n = 0;
  list.forEach(function (x) { if (String(x.code).indexOf(pre) === 0) n = Math.max(n, parseInt(String(x.code).slice(pre.length), 10) || 0); });
  return pre + ('00' + (n + 1)).slice(-3);
}
function scOut_(c, today, closeDays) {
  var fo = function (f) { return { id: f.id, name: f.name, mime: f.mime, size: f.size, at: f.at, share: f.share }; };
  c.files = purParseFiles_(c.files).map(fo); c.qaFiles = purParseFiles_(c.qaFiles).map(fo);
  c.status = SC_STATUS_[c.status] ? c.status : 'new';
  c.open = c.status !== 'done' && c.status !== 'cancel';
  c.age = c.recvDate ? Math.max(0, Math.round((purToDate_(c.closeDate || today) - purToDate_(c.recvDate)) / 864e5)) : '';
  c.overdue = c.open && closeDays > 0 && c.age !== '' && c.age > closeDays;
  delete c._row;
  return c;
}

// ---------- โหลด ----------
function scLoad(token) {
  requireSales_(token);
  var sid = scSheetId_(true), ss = scBook_(sid), today = purToday_(), s = scSettings_(ss), cd = Number(s.closeDays) || 0;
  return { ok: true, today: today, settings: s, statuses: SC_STATUS_, sheetUrl: 'https://docs.google.com/spreadsheets/d/' + sid + '/edit',
    stock: scStockProducts_(),
    items: purRead_(ss, 'sc_complaints').map(function (c) { return scOut_(c, today, cd); })
      .sort(function (a, b) { return String(b.recvDate + b.code).localeCompare(String(a.recvDate + a.code)); }) };
}

// รายชื่อสินค้าจาก Stock Flow (แท็บ Inventory: A = SKU, B = ชื่อสินค้า) ให้เลือกในช่องสินค้า (ผู้ใช้ขอ 15/12/69) · เก็บไว้ 30 นาที
function scStockProducts_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('SC_STOCK_P');
  if (hit) try { return JSON.parse(hit); } catch (e) {}
  var out = [];
  try {
    var id = '';
    if (typeof SALES_SHEETS_ !== 'undefined') SALES_SHEETS_.forEach(function (x) { if (/Stock Flow/.test(x.label)) id = x.id; });
    if (!id) return [];
    var sh = SpreadsheetApp.openById(id).getSheetByName('Inventory');
    if (!sh || sh.getLastRow() < 2) return [];
    var seen = {};
    sh.getRange(2, 1, sh.getLastRow() - 1, 3).getDisplayValues().forEach(function (r) {
      var sku = String(r[0] || '').trim(), name = String(r[1] || '').replace(/\s+/g, ' ').trim();
      if (!sku || !name || seen[name]) return;
      seen[name] = 1; out.push({ sku: sku.slice(0, 30), name: name.slice(0, 150), pack: String(r[2] || '').trim().slice(0, 60) });
    });
    cache.put('SC_STOCK_P', JSON.stringify(out), 1800);
  } catch (e) { return []; }
  return out;
}

// ---------- บันทึก ----------
function scSave(token, c) {
  requireSales_(token);
  c = c || {};
  var recv = purDate_(c.recvDate), reply = purDate_(c.replyDate), close = purDate_(c.closeDate);
  if (!recv) return { ok: false, error: 'ใส่วันที่รับเรื่อง' };
  if (recv > purToday_()) return { ok: false, error: 'วันที่รับเรื่องต้องไม่เกินวันนี้' };
  var product = purClean_(c.product, 150), issue = purClean_(c.issueType, 100), detail = scText_(c.detail, 3000);
  if (!product) return { ok: false, error: 'ใส่ชื่อสินค้า' };
  if (!issue) return { ok: false, error: 'เลือกประเภทปัญหา' };
  if (!detail) return { ok: false, error: 'ใส่รายละเอียดปัญหา' };
  if (reply && reply < recv) return { ok: false, error: 'วันที่ตอบลูกค้าต้องไม่ก่อนวันที่รับเรื่อง' };
  var qaDate = purDate_(c.qaReplyDate);
  if (qaDate && qaDate < recv) return { ok: false, error: 'วันที่ QA ตอบกลับต้องไม่ก่อนวันที่รับเรื่อง' };
  if (qaDate && qaDate > purToday_()) return { ok: false, error: 'วันที่ QA ตอบกลับต้องไม่เกินวันนี้' };
  var st = SC_STATUS_[c.status] ? c.status : 'new';
  if (st === 'done' && !close) close = purToday_();
  if (st !== 'done' && st !== 'cancel') close = '';
  if (close && close < recv) return { ok: false, error: 'วันที่ปิดเรื่องต้องไม่ก่อนวันที่รับเรื่อง' };
  if (st === 'done' && !scText_(c.result, 10)) return { ok: false, error: 'ใส่สรุปผลก่อนปิดเรื่อง' };
  var cost = purNum_(c.remedyCost);
  if (cost !== '' && cost < 0) return { ok: false, error: 'มูลค่าชดเชยต้องไม่ติดลบ' };
  var sid = scSheetId_(true);
  return purLocked_(function () {
    var ss = scBook_(sid), list = purRead_(ss, 'sc_complaints'), now = purNow_();
    var old = c.id ? list.filter(function (x) { return x.id === c.id; })[0] : null;
    if (c.id && !old) return { ok: false, error: 'ไม่พบเรื่องนี้ (อาจถูกลบไปแล้ว)' };
    var o = old || { id: purId_('SC'), code: scNextCode_(list, recv), files: '[]', qaFiles: '[]', createdAt: now };
    var prevSt = old ? old.status : '';
    o.recvDate = recv; o.receiver = purClean_(c.receiver, 80); o.channel = purClean_(c.channel, 80); o.orderNo = purClean_(c.orderNo, 80);
    o.custName = purClean_(c.custName, 120); o.custPhone = purClean_(c.custPhone, 40); o.product = product; o.qty = purClean_(c.qty, 60);
    o.lot = purClean_(c.lot, 80); o.issueType = issue; o.detail = detail;
    o.status = st; o.owner = purClean_(c.owner, 80); o.replyDate = reply;
    o.remedy = purClean_(c.remedy, 100); o.remedyCost = cost; o.remedyNote = scText_(c.remedyNote, 1000);
    o.qaReplyDate = qaDate; o.qaBy = purClean_(c.qaBy, 80); o.qaReply = scText_(c.qaReply, 3000);
    o.closeDate = close; o.result = scText_(c.result, 2000);
    o.days = close ? Math.round((purToDate_(close) - purToDate_(recv)) / 864e5) : '';
    o.updatedAt = now;
    purWrite_(ss, 'sc_complaints', o);
    purLogWrite_(ss, old ? 'แก้เรื่องร้องเรียน' : 'รับเรื่องร้องเรียน', 'sc_complaints', o.id,
      o.code + ' ' + o.product + ' · ' + o.issueType + ' · ' + SC_STATUS_[st] + (old && prevSt !== st ? ' (เดิม ' + (SC_STATUS_[prevSt] || prevSt) + ')' : ''));
    var s = scSettings_(ss), row = purRead_(ss, 'sc_complaints').filter(function (x) { return x.id === o.id; })[0];
    return { ok: true, item: scOut_(row, purToday_(), Number(s.closeDays) || 0) };
  });
}
function scDelete(token, id) {
  requireSales_(token);
  var sid = scSheetId_(true);
  return purLocked_(function () {
    var ss = scBook_(sid), row = purRead_(ss, 'sc_complaints').filter(function (x) { return x.id === id; })[0];
    if (!row) return { ok: false, error: 'ไม่พบเรื่องนี้' };
    purParseFiles_(row.files).concat(purParseFiles_(row.qaFiles)).forEach(function (f) { try { DriveApp.getFileById(f.id).setTrashed(true); } catch (e) {} });
    purSheet_(ss, 'sc_complaints').deleteRow(row._row);
    purLogWrite_(ss, 'ลบเรื่องร้องเรียน', 'sc_complaints', id, row.code + ' ' + row.product + ' · ' + row.issueType);
    return { ok: true };
  });
}

// ---------- รูป (ส่วนตัว ไม่แชร์ลิงก์) ----------
function scFolder_() {
  var P = PropertiesService.getScriptProperties(), id = P.getProperty('SALES_CPL_FOLDER');
  if (id) { try { var f0 = DriveApp.getFolderById(id); if (!f0.isTrashed()) return f0; } catch (e) {} }
  var name = 'รูปเรื่องร้องเรียนสินค้า (ฝ่ายขาย)', parent = null, fid = deptConfig_('SALES').folderId;
  if (fid) { try { parent = DriveApp.getFolderById(fid); } catch (e) { parent = null; } }
  parent = parent || DriveApp.getRootFolder();
  var it = parent.getFoldersByName(name), f = it.hasNext() ? it.next() : parent.createFolder(name);
  P.setProperty('SALES_CPL_FOLDER', f.getId());
  return f;
}
function scUpload(token, id, name, mime, b64, slot) {
  var col = scCol_(slot);
  requireSales_(token);
  mime = String(mime || '');
  if (!/^image\/(jpeg|png|webp)$/.test(mime)) return { ok: false, error: 'แนบได้เฉพาะรูปภาพ (JPG / PNG)' };
  var bytes = Utilities.base64Decode(String(b64 || '').replace(/^data:[^,]+,/, ''));
  if (!bytes.length) return { ok: false, error: 'ไฟล์ว่าง' };
  if (bytes.length > SC_MAX_MB_ * 1048576) return { ok: false, error: 'รูปใหญ่เกิน ' + SC_MAX_MB_ + ' MB' };
  var sid = scSheetId_(true);
  var cur = purRead_(scBook_(sid), 'sc_complaints').filter(function (x) { return x.id === id; })[0];
  if (!cur) return { ok: false, error: 'บันทึกเรื่องก่อน แล้วค่อยแนบรูป' };
  if (purParseFiles_(cur[col]).filter(function (f) { return !scIsVid_(f); }).length >= SC_MAX_PHOTOS_) return { ok: false, error: 'แนบรูปได้สูงสุด ' + SC_MAX_PHOTOS_ + ' รูปต่อเรื่อง' };
  var safe = purClean_(name, 80).replace(/[\\/:*?"<>|]/g, '_') || 'photo.jpg';
  var file = scFolder_().createFile(Utilities.newBlob(bytes, mime, cur.code + (col === 'qaFiles' ? '_QA_' : '_') + safe));
  var f = { id: file.getId(), name: safe, mime: mime, size: bytes.length, at: purNow_() };
  return purLocked_(function () {
    var ss = scBook_(sid), o = purRead_(ss, 'sc_complaints').filter(function (x) { return x.id === id; })[0];
    if (!o) { try { file.setTrashed(true); } catch (e) {} return { ok: false, error: 'ไม่พบเรื่องนี้' }; }
    var files = purParseFiles_(o[col]); files.push(f);
    o[col] = JSON.stringify(files); o.updatedAt = purNow_();
    purWrite_(ss, 'sc_complaints', o);
    purLogWrite_(ss, col === 'qaFiles' ? 'แนบรูปคำตอบ QA' : 'แนบรูปเรื่องร้องเรียน', 'sc_complaints', id, o.code + ' · ' + safe);
    return { ok: true, files: files };
  });
}
// วิดีโอ: เริ่ม → ส่งเป็นชิ้น (VidUpload.gs) · วิดีโอแชร์แบบมีลิงก์ดูได้ เพื่อเล่นในหน้าเว็บ (Drive ไม่ให้เล่นไฟล์ส่วนตัวผ่านหน้าเว็บ)
function scVideoStart(token, id, name, mime, size, slot) {
  var col = scCol_(slot);
  requireSales_(token);
  var sid = scSheetId_(true);
  var cur = purRead_(scBook_(sid), 'sc_complaints').filter(function (x) { return x.id === id; })[0];
  if (!cur) return { ok: false, error: 'บันทึกเรื่องก่อน แล้วค่อยแนบวิดีโอ' };
  if (purParseFiles_(cur[col]).filter(scIsVid_).length >= SC_MAX_VIDEOS_) return { ok: false, error: 'แนบวิดีโอได้สูงสุด ' + SC_MAX_VIDEOS_ + ' ไฟล์ต่อเรื่อง' };
  var safe = purClean_(name, 80).replace(/[\\/:*?"<>|]/g, '_') || 'video.mp4';
  return vupStart_(scFolder_().getId(), cur.code + (col === 'qaFiles' ? '_QA_' : '_') + safe, String(mime || ''), size, { k: 'sc', id: id, name: safe, col: col });
}
function scVideoChunk(token, up, offset, b64) {
  requireSales_(token);
  var r = vupChunk_(up, offset, b64);
  if (!r.ok || !r.done) return r;
  if (!r.meta || r.meta.k !== 'sc') return { ok: false, error: 'การอัปโหลดนี้ไม่ใช่ของฝ่ายขาย' };
  var id = r.meta.id, col = r.meta.col === 'qaFiles' ? 'qaFiles' : 'files', sid = scSheetId_(true), shared = vupShare_(r.fileId);
  var f = { id: r.fileId, name: r.meta.name, mime: r.mime, size: r.size, at: purNow_(), share: shared ? 1 : 0 };
  return purLocked_(function () {
    var ss = scBook_(sid), o = purRead_(ss, 'sc_complaints').filter(function (x) { return x.id === id; })[0];
    if (!o) { try { DriveApp.getFileById(r.fileId).setTrashed(true); } catch (e) {} return { ok: false, error: 'ไม่พบเรื่องนี้' }; }
    var files = purParseFiles_(o[col]); files.push(f);
    o[col] = JSON.stringify(files); o.updatedAt = purNow_();
    purWrite_(ss, 'sc_complaints', o);
    purLogWrite_(ss, col === 'qaFiles' ? 'แนบวิดีโอคำตอบ QA' : 'แนบวิดีโอเรื่องร้องเรียน', 'sc_complaints', id, o.code + ' · ' + f.name);
    return { ok: true, done: true, files: files };
  });
}
function scRemovePhoto(token, id, fileId) {
  requireSales_(token);
  var sid = scSheetId_(true);
  return purLocked_(function () {
    var ss = scBook_(sid), o = purRead_(ss, 'sc_complaints').filter(function (x) { return x.id === id; })[0];
    if (!o) return { ok: false, error: 'ไม่พบเรื่องนี้' };
    var col = purParseFiles_(o.qaFiles).some(function (x) { return x.id === fileId; }) ? 'qaFiles' : 'files', files = purParseFiles_(o[col]);
    if (!files.some(function (x) { return x.id === fileId; })) return { ok: false, error: 'ไม่พบรูป' };
    files = files.filter(function (x) { return x.id !== fileId; });
    o[col] = JSON.stringify(files); o.updatedAt = purNow_();
    purWrite_(ss, 'sc_complaints', o);
    try { DriveApp.getFileById(fileId).setTrashed(true); } catch (e) {}
    purLogWrite_(ss, 'ลบรูปเรื่องร้องเรียน', 'sc_complaints', id, o.code);
    return { ok: true, files: files, slot: col === 'qaFiles' ? 'qa' : '' };
  });
}
// รูปย่อ / รูปเต็ม เป็น data URL — ส่งเฉพาะรูปที่อยู่ในเรื่องร้องเรียนของฝ่ายขาย (≤ 16 รูปต่อครั้ง) · เก็บในแคช 6 ชม.
function scPhotos(token, ids, w) {
  requireSales_(token);
  w = Math.max(160, Math.min(1600, Math.round(Number(w) || 400)));
  var list = (Array.isArray(ids) ? ids : []).map(String).filter(function (x, i, a) { return /^[\w-]{20,100}$/.test(x) && a.indexOf(x) === i; }).slice(0, 16);
  var out = {};
  if (!list.length) return { ok: true, photos: out };
  var cache = CacheService.getScriptCache(), ck = function (id) { return 'SCP_' + id + '_' + w; };
  var hit = {}; try { hit = cache.getAll(list.map(ck)) || {}; } catch (e) {}
  var need = list.filter(function (id) { if (hit[ck(id)]) { out[id] = hit[ck(id)]; return false; } return true; });
  if (!need.length) return { ok: true, photos: out };
  var sid = scSheetId_(false), known = '';
  if (sid) purRead_(scBook_(sid), 'sc_complaints').forEach(function (r) { known += String(r.files || '') + String(r.qaFiles || ''); });
  need = need.filter(function (id) { if (known.indexOf('"' + id + '"') < 0) { out[id] = ''; return false; } return true; });
  var got = sheThumbs_(need, w);
  need.forEach(function (id) {
    var b = got[id];
    if (!b) { try { var f = DriveApp.getFileById(id); b = f.getSize() <= 900000 && !/^video\//.test(f.getMimeType()) ? f.getBlob() : f.getThumbnail(); } catch (e) { b = null; } }
    var d = b ? 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()) : '';
    out[id] = d;
    if (d && d.length < 95000) { try { cache.put(ck(id), d, 21600); } catch (e) {} }
  });
  return { ok: true, photos: out };
}

// ---------- ตั้งค่า / ประวัติ ----------
function scSaveSettings(token, s) {
  requireSales_(token);
  s = s || {};
  var sid = scSheetId_(true);
  return purLocked_(function () {
    var ss = scBook_(sid), rows = purRead_(ss, 'sc_settings'), changed = [];
    Object.keys(SC_SETTINGS_DEFAULT_).forEach(function (k) {
      if (!s.hasOwnProperty(k)) return;
      var v = k === 'closeDays' ? String(Math.max(0, Math.min(365, Math.round(Number(s[k]) || 0)))) : scText_(s[k], 4000).split('\n').map(function (x) { return purClean_(x, 100); }).filter(String).join('\n');
      var r = rows.filter(function (x) { return x.id === k; })[0];
      if (r && String(r.value) === v) return;
      purWrite_(ss, 'sc_settings', r ? { _row: r._row, id: k, value: v } : { id: k, value: v });
      changed.push(k);
    });
    if (changed.length) purLogWrite_(ss, 'แก้ตั้งค่าเรื่องร้องเรียน', 'sc_settings', '', changed.join(', '));
    return { ok: true, settings: scSettings_(ss) };
  });
}
function scLog(token, limit) {
  requireSales_(token);
  var sid = scSheetId_(false);
  if (!sid) return { ok: true, rows: [] };
  var ss = scBook_(sid);
  return { ok: true, rows: purRead_(ss, 'log').filter(function (r) { return /ร้องเรียน/.test(String(r.action || '')); }).reverse().slice(0, Math.min(500, Number(limit) || 200)) };
}
