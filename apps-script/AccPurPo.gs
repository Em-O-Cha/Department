// ฝ่ายบัญชีเห็นใบ PO ที่ฝ่ายจัดซื้ออัปโหลด (ผู้ใช้ขอ 28/11/69)
// ข้อมูล PO อ่านจากชีตฝ่ายจัดซื้อ (ใบPRPO + รายการPRPO + ผู้ขาย) เฉพาะ PO ที่มีไฟล์แนบ (หน้า "เอกสาร PO (อนุมัติแล้ว)")
// สถานะฝั่งบัญชีเก็บในชีตหลักฝ่ายบัญชี แท็บ "PO จากฝ่ายจัดซื้อ": ใหม่ (ยังไม่มีแถว) → seen รับทราบแล้ว → plan ลง PO ล่วงหน้าแล้ว → paid จ่ายแล้ว
var ACCPO_TABLE_ = { tab: 'PO จากฝ่ายจัดซื้อ', cols: [
  ['id', 'รหัสใบ PO'], ['docNo', 'เลขที่ PO'], ['vendorName', 'ผู้ขาย'], ['status', 'สถานะฝ่ายบัญชี'], ['note', 'หมายเหตุฝ่ายบัญชี'],
  ['seenAt', 'เปิดดูครั้งแรก'], ['seenBy', 'เปิดดูโดย'], ['updatedAt', 'แก้ไขเมื่อ']] };
var ACCPO_ST_ = { seen: 'รับทราบแล้ว', plan: 'ลง PO ล่วงหน้าแล้ว', paid: 'จ่ายแล้ว' };
function accPoReg_() { PUR_TABLES_.acc_purpo = ACCPO_TABLE_; }
function accPurDept_() { return DEPARTMENTS.filter(function (x) { return x.key === 'PUR'; })[0]; }
function accPoHasFile_(d) { return purParseFiles_(d.files).some(function (f) { return /pdf|image/.test(f.mime || '') || /\.(pdf|jpe?g|png|webp)$/i.test(f.name || ''); }); }

function accPurPos(token) {
  var dept = requireAcc_(token); accPoReg_();
  var pur = accPurDept_();
  if (!pur || !deptConfig_('PUR').sheetId) return { ok: false, error: 'ฝ่ายจัดซื้อยังไม่ได้ตั้งชีตข้อมูล' };
  var ps;
  try { ps = purReadBook_(pur); } catch (e) { return { ok: false, error: 'เปิดข้อมูลฝ่ายจัดซื้อไม่ได้: ' + String(e && e.message || e).slice(0, 120) }; }
  var docs = purRead_(ps, 'docs').filter(function (d) { return d.type === 'PO' && accPoHasFile_(d); });
  var ids = {}; docs.forEach(function (d) { ids[d.id] = 1; });
  var items = {}; purRead_(ps, 'docItems').forEach(function (it) { if (ids[it.docId]) (items[it.docId] = items[it.docId] || []).push(it); });
  var vend = {}; purRead_(ps, 'vendors').forEach(function (v) { vend[v.id] = v; });
  var st = {}; purRead_(accReadBook_(dept), 'acc_purpo').forEach(function (r) { st[r.id] = r; });
  var list = docs.map(function (d) {
    var v = vend[d.vendorId] || {}, a = st[d.id] || {};
    var its = (items[d.id] || []).sort(function (x, y) { return (Number(x.line) || 0) - (Number(y.line) || 0); }).map(function (x) {
      return { name: x.materialName || '', qty: x.qty, unit: x.unit || '', price: x.price, amount: x.amount };
    });
    var files = purParseFiles_(d.files).map(function (f) { return { id: f.id, name: f.name, mime: f.mime || '', label: f.label || '', at: f.at || '' }; });
    return {
      id: d.id, docNo: d.docNo || '', vendorName: d.vendorName || v.name || '', orderDate: d.orderDate || '', dueDate: d.dueDate || '', deliveryDate: d.deliveryDate || '',
      approvedDate: d.approvedDate || '', approvedBy: d.approvedBy || '', status: d.status || '', total: Number(d.total) || its.reduce(function (s, x) { return s + (Number(x.amount) || 0); }, 0),
      note: d.note || '', createdAt: String(d.createdAt || ''), updatedAt: String(d.updatedAt || ''), items: its, files: files,
      vendor: { name: v.name || d.vendorName || '', taxId: String(v.taxId || ''), creditDays: v.creditDays, phone: v.phone || d.vendorPhone || '', contact: v.contact || '', bank: v.bank || '', bankAccount: String(v.bankAccount || ''), address: v.address || '' },
      acc: { status: a.status || '', note: a.note || '', seenAt: String(a.seenAt || ''), seenBy: a.seenBy || '', updatedAt: String(a.updatedAt || '') }
    };
  }).sort(function (x, y) { return (y.createdAt || y.orderDate).localeCompare(x.createdAt || x.orderDate); });
  return { ok: true, pos: list, today: purToday_(), statuses: ACCPO_ST_ };
}

// เปิดไฟล์ PO (ไฟล์อยู่ในโฟลเดอร์ฝ่ายจัดซื้อ ไม่ได้แชร์สาธารณะ → ส่งเนื้อไฟล์ให้หน้าเว็บเปิดเอง)
function accPurPoFile(token, docId, fileId) {
  requireAcc_(token);
  var pur = accPurDept_(), ps = purReadBook_(pur);
  var d = purRead_(ps, 'docs').filter(function (x) { return x.id === docId && x.type === 'PO'; })[0];
  if (!d || !purParseFiles_(d.files).some(function (f) { return f.id === fileId; })) return { ok: false, error: 'ไม่พบไฟล์นี้ในใบ PO (ฝ่ายจัดซื้ออาจลบไปแล้ว)' };
  var b;
  try { b = DriveApp.getFileById(fileId).getBlob(); } catch (e) { return { ok: false, error: 'เปิดไฟล์ไม่ได้ — ไฟล์อาจถูกลบ หรือบัญชีระบบไม่มีสิทธิ์ในโฟลเดอร์ฝ่ายจัดซื้อ' }; }
  var mime = b.getContentType();
  if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(mime)) return { ok: false, error: 'ไฟล์นี้ไม่ใช่ PDF หรือรูป' };
  return { ok: true, b64: Utilities.base64Encode(b.getBytes()), name: b.getName(), mime: mime };
}

// สถานะฝั่งบัญชี: seen (เปิดดู) / plan / paid / '' (กลับเป็นรับทราบ) · note = หมายเหตุ
function accPurPoSetStatus(token, docId, status, note, by) {
  var dept = requireAcc_(token); accPoReg_();
  if (status && !ACCPO_ST_[status]) return { ok: false, error: 'สถานะไม่ถูกต้อง' };
  var pur = accPurDept_(), d = purRead_(purReadBook_(pur), 'docs').filter(function (x) { return x.id === docId && x.type === 'PO'; })[0];
  if (!d) return { ok: false, error: 'ไม่พบใบ PO นี้ในฝ่ายจัดซื้อแล้ว' };
  return purLocked_(function () {
    var ss = accBook_(dept), row = purRead_(ss, 'acc_purpo').filter(function (r) { return r.id === docId; })[0], now = purNow_();
    if (!row) row = { id: docId, seenAt: now, seenBy: purClean_(by, 60) };
    row.docNo = d.docNo || ''; row.vendorName = d.vendorName || '';
    row.status = status || 'seen';
    if (note != null) row.note = purClean_(note, 500);
    row.updatedAt = now;
    purWrite_(ss, 'acc_purpo', row);
    if (status && status !== 'seen') purLogWrite_(ss, 'สถานะ PO จากฝ่ายจัดซื้อ', 'acc_purpo', docId, (d.docNo || '') + ' → ' + ACCPO_ST_[status]);
    delete row._row;
    return { ok: true, acc: { status: row.status, note: row.note || '', seenAt: String(row.seenAt || ''), seenBy: row.seenBy || '', updatedAt: String(row.updatedAt) } };
  });
}
