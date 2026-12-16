// ==================== ฝ่ายการตลาด (MKT) — Campaign Promotion (ผู้ใช้ขอ 14/12/69) ====================
// หน้าเว็บ: Department/marketing.js (window.MKTM) · ข้อมูลอยู่ใน Google Sheet + โฟลเดอร์ของฝ่าย (ตั้งลิงก์ในหน้าผู้ดูแล)
// 1) ยอดขายช่วงโปรโมชั่น + Redemption: นำเข้าไฟล์ Report Stamp ของ 7-Eleven (.xls / .xlsx / .csv) หรือไฟล์ "ค่า REDEMPTION" (CRR6040: Event = สัญญา, ยอดขายประมาณจากจำนวน × ราคาโปร) — หน้าเว็บอ่านไฟล์เอง
//    1 แถว = สินค้า 1 รายการใน 1 สัญญา (Condition Contract No.) · PMA = 2 หลักแรกของรหัสสินค้า (32 น้ำพริก / 33 ก๋วยเตี๋ยว)
// 2) ค่าใช้จ่ายการตลาด: นำเข้าไฟล์ Ad Facebook / Ad TikTok / KOL / ป้ายสื่อ (Excel / CSV) หรือเพิ่มเอง
// 3) แคมเปญ = สัญญา × PMA · กล่องรายละเอียด (ชื่อ Campaign · เงื่อนไข · % Redemption · ค่าใช้จ่าย KOL) กรอกในหน้า Dashboard
//    ช่วงวันที่ของแคมเปญใช้แบ่งค่าใช้จ่ายที่ลงวันที่ไว้เข้าแคมเปญ (คิดในหน้าเว็บ)

var MKT_TABLES_ = {
  mkt_promos: { tab: 'แคมเปญโปรโมชั่น', cols: [
    ['id', 'รหัส'], ['contract', 'เลขที่สัญญา (Contract No.)'], ['pma', 'กลุ่ม PMA'], ['name', 'ชื่อ Campaign'], ['detail', 'รายละเอียดจากไฟล์'],
    ['startDate', 'เริ่มโปร'], ['endDate', 'สิ้นสุดโปร'], ['condition', 'เงื่อนไข'], ['redeemPct', '% Redemption'], ['kolCost', 'ค่าใช้จ่าย KOL (บาท)'],
    ['note', 'หมายเหตุ'], ['source', 'ที่มา'], ['createdAt', 'สร้างเมื่อ'], ['updatedAt', 'แก้ไขล่าสุด'],
    // ผู้ใช้ขอ 16/12/69: รวมยอดขายหลายสัญญา / หลายไฟล์ที่เป็นแคมเปญเดียวกัน → key ของแคมเปญหลัก (C<สัญญา> / M<รหัส>) · ว่าง = ไม่ได้รวม
    ['mergeTo', 'รวมกับแคมเปญ']] },
  mkt_sales: { tab: 'ยอดขายโปรโมชั่น (นำเข้า)', cols: [
    ['id', 'รหัส'], ['contract', 'เลขที่สัญญา (Contract No.)'], ['detail', 'รายละเอียด (Income Detail)'], ['kindText', 'ประเภท (Description)'],
    ['startDate', 'เริ่มโปร'], ['endDate', 'สิ้นสุดโปร'], ['settleDate', 'วันที่ชำระสัญญา'],
    ['code', 'รหัสสินค้า'], ['product', 'ชื่อสินค้า'], ['pma', 'กลุ่ม PMA'], ['volume', 'ยอดซื้อ (Purchase Volume)'],
    ['rate', 'อัตรา (Condition Rate)'], ['unit', 'หน่วยอัตรา'], ['amount', 'ค่าสนับสนุน (Amount per Product)'],
    ['fiDoc', 'เลขที่เอกสาร FI'], ['total', 'ยอดรวมทั้งสัญญา'], ['file', 'ไฟล์'], ['importedAt', 'นำเข้าเมื่อ'],
    ['qty', 'จำนวนที่ขาย (ไฟล์ค่า REDEMPTION)'],
    // ผู้ใช้ขอ 16/12/69: เก็บไฟล์ต้นฉบับไว้เปิดดูในหน้าเว็บ (Drive ส่วนตัว อ่านผ่านเซิร์ฟเวอร์ mktSrcFile)
    ['srcId', 'ไฟล์ต้นฉบับ (Drive)']] },
  mkt_costs: { tab: 'ค่าใช้จ่ายการตลาด', cols: [
    ['id', 'รหัส'], ['channel', 'ช่องทาง'], ['date', 'วันที่'], ['endDate', 'ถึงวันที่'], ['campaign', 'แคมเปญ / รายการ'], ['pma', 'กลุ่ม PMA'],
    ['cost', 'ค่าใช้จ่าย (บาท)'], ['orders', 'คำสั่งซื้อ'], ['revenue', 'รายได้'], ['note', 'หมายเหตุ'], ['file', 'ไฟล์'], ['createdAt', 'บันทึกเมื่อ'],
    // ผู้ใช้ขอ 14/12/69: กรอกค่าใช้จ่ายเป็นชุด (เช่น KOL หลายคน) แล้วเลือกผูกกับยอดขายตอนนำเข้า
    ['batch', 'ชุดค่าใช้จ่าย'], ['title', 'หัวข้อชุด'], ['links', 'ผูกกับแคมเปญ (สัญญา)']] },
  // ผลตอบรับโพสต์ (ไฟล์สถิติโพสต์ของเพจ Facebook · ผู้ใช้ส่งมา 14/12/69) — ไม่มีค่าใช้จ่าย ใช้ดูยอดดู / การมีส่วนร่วมในช่วงแคมเปญ
  mkt_posts: { tab: 'ผลตอบรับโพสต์', cols: [
    ['id', 'รหัส'], ['postId', 'ID โพสต์'], ['platform', 'แพลตฟอร์ม'], ['page', 'เพจ'], ['date', 'วันที่เผยแพร่'], ['time', 'เวลา'], ['type', 'ประเภทโพสต์'],
    ['title', 'ข้อความโพสต์ (บรรทัดแรก)'], ['link', 'ลิงก์'], ['views', 'ยอดดู'], ['reach', 'ผู้ชม (Reach)'], ['reactions', 'ความรู้สึก'],
    ['comments', 'ความคิดเห็น'], ['shares', 'การแชร์'], ['clicks', 'การคลิกทั้งหมด'], ['paidViews', 'ดูจากโพสต์ที่โปรโมท'],
    ['file', 'ไฟล์'], ['importedAt', 'นำเข้าเมื่อ']] },
  // ยอดขายรายวันตามสินค้า (ไฟล์ PEAK "สรุปยอดขายรายวันตามสินค้า/บริการ" · ผู้ใช้ขอ 16/12/69) — 1 แถว = 1 วัน · items = JSON {ชื่อสินค้า: ยอดขาย}
  mkt_daily: { tab: 'ยอดขายรายวัน (นำเข้า)', cols: [
    ['id', 'รหัส'], ['date', 'วันที่'], ['total', 'ยอดขายรวม (บาท)'], ['items', 'ยอดขายแยกสินค้า (JSON)'], ['file', 'ไฟล์'], ['importedAt', 'นำเข้าเมื่อ']] },
  // Campaign ที่วาดบนกราฟยอดขายรายวัน (กรอกเอง)
  mkt_tcamps: { tab: 'Campaign บนกราฟยอดขาย', cols: [
    ['id', 'รหัส'], ['name', 'ชื่อ Campaign'], ['startDate', 'เริ่ม'], ['endDate', 'สิ้นสุด'], ['color', 'สี'], ['note', 'หมายเหตุ'], ['products', 'สินค้าที่ร่วม (ว่าง = ทุกสินค้า)'],
    ['createdAt', 'สร้างเมื่อ'], ['updatedAt', 'แก้ไขล่าสุด']] }
};
var MKT_CH_ = { kol: 'KOL', fb: 'Ad Facebook', tiktok: 'Ad TikTok', sign: 'ป้ายสื่อ', star: 'แสตมป์ / ดาว 7-Eleven', other: 'อื่น ๆ' };
var MKT_NUMS_ = ['qty', 'redeemPct', 'kolCost', 'volume', 'rate', 'amount', 'total', 'cost', 'orders', 'revenue', 'views', 'reach', 'reactions', 'comments', 'shares', 'clicks', 'paidViews'];

// ---------- พื้นฐาน ----------
function requireMkt_(token) {
  var dept = requireDept_(token);
  if (DEPT_MODULES_[dept.key] !== 'marketing') throw new Error('แผนกนี้ไม่มีระบบ Campaign Promotion');
  return dept;
}
function mktRegister_() {
  Object.keys(MKT_TABLES_).forEach(function (k) { PUR_TABLES_[k] = MKT_TABLES_[k]; });
  ['startDate', 'endDate', 'settleDate', 'date'].forEach(function (k) { PUR_DATE_KEYS_[k] = 1; });
}
function mktBook_(dept) { mktRegister_(); return purBook_(dept); }
function mktReadBook_(dept) { return deptReadBook_(dept, mktBook_, mktRegister_); }
function mktNum_(v) { var n = purNum_(v); return n === '' ? '' : Math.round(n * 100) / 100; }
function mktPma_(v) { v = String(v == null ? '' : v).replace(/\D/g, ''); return v === '32' || v === '33' ? v : ''; }
function mktText_(v, max) { return String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max || 500); }
function mktOut_(o) {
  var x = {};
  Object.keys(o).forEach(function (k) { if (k !== '_row') x[k] = o[k]; });
  MKT_NUMS_.forEach(function (k) { if (k in x) x[k] = x[k] === '' || x[k] == null ? '' : (Number(x[k]) || 0); });
  if ('pma' in x) x.pma = mktPma_(x.pma);
  if ('contract' in x) x.contract = String(x.contract == null ? '' : x.contract);
  if ('code' in x) x.code = String(x.code == null ? '' : x.code);
  return x;
}
// เขียนทั้งแท็บใหม่ครั้งเดียว (นำเข้าไฟล์ = หลายร้อยแถว)
function mktRewrite_(ss, name, list) {
  var sh = purSheet_(ss, name), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, head.length).clearContent();
  if (!list.length) return;
  var rows = list.map(function (o) { var c = {}; Object.keys(o).forEach(function (k) { if (k !== '_row') c[k] = o[k]; }); return purRowValues_(sh, name, c, head); });
  sh.getRange(2, 1, rows.length, head.length).setValues(rows);
  if (sh.getLastRow() > rows.length + 1) { try { sh.deleteRows(rows.length + 2, sh.getLastRow() - rows.length - 1); } catch (e) {} }
}

// ---------- โหลด ----------
function mktLoad(token) {
  var dept = requireMkt_(token), kol = mktKolSync_(dept, false), ss = mktReadBook_(dept);
  return { ok: true, today: purToday_(), kol: mktKolOut_(kol),
    promos: purRead_(ss, 'mkt_promos').map(mktOut_).map(function (p) {
      if (p.source === 'ไฟล์' && p.detail && (!p.name || p.name === mktOldShort_(p.detail))) p.name = mktCampName_(p.detail);
      return p;
    }),
    sales: purRead_(ss, 'mkt_sales').map(mktOut_),
    costs: purRead_(ss, 'mkt_costs').map(mktOut_),
    posts: purRead_(ss, 'mkt_posts').map(mktOut_).map(function (x) { x.postId = String(x.postId == null ? '' : x.postId); return x; }) };
}

// ---------- นำเข้า Report Stamp (ยอดขาย + Redemption) ----------
// data = { file, rows: [{contract, detail, kindText, startDate, endDate, settleDate, code, product, pma, volume, rate, unit, amount, fiDoc, total}] }
// สัญญาเดิม + รหัสสินค้าเดิม = แทนที่ · สร้างแคมเปญ (สัญญา × PMA) ให้เองถ้ายังไม่มี (ไม่ทับช่องที่การตลาดกรอกไว้)
function mktImportSales(token, data) {
  var dept = requireMkt_(token);
  data = data || {};
  var file = purClean_(data.file, 150), inRows = Array.isArray(data.rows) ? data.rows.slice(0, 3000) : [];
  var now = purNow_(), clean = [], srcId = /^[\w-]{20,80}$/.test(String(data.srcId || '')) ? String(data.srcId) : '';
  inRows.forEach(function (r) {
    r = r || {};
    var contract = purClean_(r.contract, 40), code = purClean_(r.code, 40);
    if (!contract || !code) return;
    clean.push({ contract: contract, detail: mktText_(r.detail, 300), kindText: purClean_(r.kindText, 120),
      startDate: purDate_(r.startDate), endDate: purDate_(r.endDate), settleDate: purDate_(r.settleDate),
      code: code, product: purClean_(r.product, 200), pma: mktPma_(r.pma), volume: mktNum_(r.volume), rate: mktNum_(r.rate),
      unit: purClean_(r.unit, 10), amount: mktNum_(r.amount), fiDoc: purClean_(r.fiDoc, 40), total: mktNum_(r.total), qty: mktNum_(r.qty), file: file, importedAt: now, srcId: srcId });
  });
  if (!clean.length) return { ok: false, error: 'ไม่พบรายการสินค้าในไฟล์ (ต้องมีเลขที่สัญญาและรหัสสินค้า)' };
  return purLocked_(function () {
    var ss = mktBook_(dept), sales = purRead_(ss, 'mkt_sales').map(mktOut_), promos = purRead_(ss, 'mkt_promos');
    var key = function (x) { return x.contract + '|' + x.code; }, newKeys = {}, added = 0, replaced = 0;
    clean.forEach(function (x) { newKeys[key(x)] = 1; });
    var keep = sales.filter(function (x) { if (newKeys[key(x)]) { replaced++; return false; } return true; });
    added = clean.length - replaced;
    clean.forEach(function (x) { x.id = purId_('MS'); });
    var oldSrc = sales.filter(function (x) { return newKeys[key(x)] && x.srcId; }).map(function (x) { return x.srcId; });
    mktRewrite_(ss, 'mkt_sales', keep.concat(clean));
    mktTrashSrc_(oldSrc, keep.concat(clean));
    // ไฟล์แสตมป์ / ดาว (CRR1208) เคยนำเข้าเป็นค่าใช้จ่ายช่องทาง star (@429) → ตอนนี้เป็นแคมเปญ: ลบแถวค่าใช้จ่ายเดิมของ Scheme เดียวกัน (ไม่นับซ้ำ)
    var stc = {}; clean.forEach(function (x) { if (/^แสตมป์/.test(x.kindText)) stc[x.contract] = 1; });
    var oldStar = 0;
    if (Object.keys(stc).length) {
      var costs = purRead_(ss, 'mkt_costs').map(mktOut_), kept = costs.filter(function (c) { var m = c.channel === 'star' && String(c.note || '').match(/^Scheme\s+(\S+)/); return !(m && stc[m[1]]); });
      oldStar = costs.length - kept.length;
      if (oldStar) mktRewrite_(ss, 'mkt_costs', kept);
    }
    var groups = {}, made = 0;
    clean.forEach(function (x) { var g = x.contract + '|' + (x.pma || ''); if (!groups[g]) groups[g] = x; });
    Object.keys(groups).forEach(function (g) {
      var x = groups[g], p = promos.filter(function (y) { return String(y.contract) === x.contract && mktPma_(y.pma) === (x.pma || ''); })[0];
      if (p) {
        var ch = false;
        if (!p.startDate && x.startDate) { p.startDate = x.startDate; ch = true; }
        if (!p.endDate && x.endDate) { p.endDate = x.endDate; ch = true; }
        if (!p.detail && x.detail) { p.detail = x.detail; ch = true; }
        if ((p.redeemPct === '' || p.redeemPct == null) && x.unit === '%' && x.rate !== '') { p.redeemPct = x.rate; ch = true; }
        if (ch) { p.updatedAt = now; purWrite_(ss, 'mkt_promos', p); }
        return;
      }
      purWrite_(ss, 'mkt_promos', { id: purId_('MP'), contract: x.contract, pma: x.pma, name: mktCampName_(x.detail),
        detail: x.detail, startDate: x.startDate, endDate: x.endDate, condition: '', redeemPct: x.unit === '%' ? x.rate : '',
        kolCost: '', note: '', source: 'ไฟล์', createdAt: now, updatedAt: now });
      made++;
    });
    purLogWrite_(ss, 'นำเข้ายอดขายโปรโมชั่น', 'mkt_sales', Object.keys(groups).join(','), file + ' · เพิ่ม ' + added + ' · แทนที่ ' + replaced + ' รายการ · แคมเปญใหม่ ' + made + (oldStar ? ' · ลบค่าใช้จ่ายแสตมป์เดิม ' + oldStar : ''));
    return { ok: true, added: added, replaced: replaced, campaigns: made, oldStar: oldStar };
  });
}
// ชื่อ Campaign ตั้งต้น = ข้อความ Income Detail ในไฟล์ทั้งหมด (ผู้ใช้ขอ 14/12/69: "ชื่อนี้เอามาให้หมด" — ไม่ตัดคำนำหน้า / ช่วงวันที่)
function mktCampName_(detail) { return String(detail || '').replace(/\s+/g, ' ').trim().slice(0, 300); }
// ชื่อเดิมที่ระบบเคยตัดให้สั้น (ก่อน 14/12/69) → แสดงชื่อเต็มแทน ถ้าการตลาดยังไม่ได้แก้ชื่อเอง
function mktOldShort_(detail) {
  return String(detail || '').replace(/\d{1,2}\/\d{1,2}\/\d{4}\s*-\s*\d{1,2}\/\d{1,2}\/\d{4}/g, '').replace(/^สนับสนุน\S*\s*/, '').trim().slice(0, 150);
}
// ลบข้อมูลยอดขายของสัญญา (ทั้งไฟล์) + แคมเปญที่มาจากไฟล์ของสัญญานั้น
function mktDeleteContract(token, contract) {
  var dept = requireMkt_(token);
  contract = purClean_(contract, 40);
  if (!contract) return { ok: false, error: 'ไม่พบเลขที่สัญญา' };
  return purLocked_(function () {
    var ss = mktBook_(dept), sales = purRead_(ss, 'mkt_sales').map(mktOut_), promos = purRead_(ss, 'mkt_promos').map(mktOut_);
    var keepS = sales.filter(function (x) { return x.contract !== contract; }), keepP = promos.filter(function (x) { return x.contract !== contract; });
    if (keepS.length === sales.length && keepP.length === promos.length) return { ok: false, error: 'ไม่พบข้อมูลของสัญญานี้' };
    mktRewrite_(ss, 'mkt_sales', keepS);
    mktRewrite_(ss, 'mkt_promos', keepP);
    mktTrashSrc_(sales.filter(function (x) { return x.contract === contract && x.srcId; }).map(function (x) { return x.srcId; }), keepS);
    purLogWrite_(ss, 'ลบยอดขายโปรโมชั่น', 'mkt_sales', contract, (sales.length - keepS.length) + ' รายการ · แคมเปญ ' + (promos.length - keepP.length));
    return { ok: true };
  });
}

// ---------- ไฟล์ต้นฉบับของยอดขาย (ผู้ใช้ขอ 16/12/69: กดดูไฟล์ Excel ที่นำเข้าได้) ----------
// เก็บในโฟลเดอร์ของฝ่าย / "ไฟล์ยอดขายที่นำเข้า" (ไม่แชร์ลิงก์) · โฟลเดอร์ใช้ไม่ได้ → Drive ของบัญชีสคริปต์
var MKT_SRC_MB_ = 15;
function mktSrcFolder_(dept) {
  var name = 'ไฟล์ยอดขายที่นำเข้า', fid = deptConfig_(dept.key).folderId;
  if (fid) {
    try { var parent = DriveApp.getFolderById(fid), it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); } catch (e) {}
  }
  var root = DriveApp.getRootFolder(), n2 = name + ' (ฝ่ายการตลาด)', it2 = root.getFoldersByName(n2);
  return it2.hasNext() ? it2.next() : root.createFolder(n2);
}
function mktUploadSrc(token, name, b64) {
  var dept = requireMkt_(token);
  var bytes = Utilities.base64Decode(String(b64 || '').replace(/^data:[^,]+,/, ''));
  if (!bytes.length) return { ok: false, error: 'ไฟล์ว่าง' };
  if (bytes.length > MKT_SRC_MB_ * 1048576) return { ok: false, error: 'ไฟล์ใหญ่เกิน ' + MKT_SRC_MB_ + ' MB — ข้อมูลยังนำเข้าได้ แต่ไม่ได้เก็บไฟล์ต้นฉบับ' };
  var safe = purClean_(name, 150).replace(/[\\/:*?"<>|]/g, '_') || 'ไฟล์ยอดขาย.xls';
  var f = mktSrcFolder_(dept).createFile(Utilities.newBlob(bytes, 'application/octet-stream', safe));
  return { ok: true, id: f.getId() };
}
// อ่านไฟล์ต้นฉบับ (เฉพาะไฟล์ที่ผูกกับยอดขายในชีต)
function mktSrcFile(token, id) {
  var dept = requireMkt_(token);
  id = String(id || '');
  var ok = id && purRead_(mktReadBook_(dept), 'mkt_sales').some(function (x) { return x.srcId === id; });
  if (!ok) return { ok: false, error: 'ไม่พบไฟล์นี้ในข้อมูลที่นำเข้า' };
  try {
    var f = DriveApp.getFileById(id), blob = f.getBlob();
    if (blob.getBytes().length > MKT_SRC_MB_ * 1048576) return { ok: false, error: 'ไฟล์ใหญ่เกินจะแสดงในหน้าเว็บ' };
    return { ok: true, name: f.getName(), b64: Utilities.base64Encode(blob.getBytes()) };
  } catch (e) { return { ok: false, error: 'เปิดไฟล์ต้นฉบับไม่ได้ (อาจถูกลบออกจาก Drive แล้ว)' }; }
}
// ไฟล์ที่ไม่มีแถวยอดขายอ้างถึงแล้ว → ถังขยะ
function mktTrashSrc_(ids, rows) {
  var used = {}; (rows || []).forEach(function (x) { if (x.srcId) used[x.srcId] = 1; });
  var seen = {};
  (ids || []).forEach(function (id) { if (!id || used[id] || seen[id]) return; seen[id] = 1; try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} });
}

// ---------- แคมเปญ (กล่องรายละเอียด) ----------
function mktSavePromo(token, p) {
  var dept = requireMkt_(token);
  p = p || {};
  var name = purClean_(p.name, 300), pma = mktPma_(p.pma), st = purDate_(p.startDate), en = purDate_(p.endDate);
  if (!name) return { ok: false, error: 'ใส่ชื่อ Campaign' };
  if (st && en && en < st) return { ok: false, error: 'วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม' };
  var pct = mktNum_(p.redeemPct), kol = mktNum_(p.kolCost);
  if (pct !== '' && (pct < 0 || pct > 100)) return { ok: false, error: '% Redemption ต้องอยู่ระหว่าง 0 – 100' };
  if (kol !== '' && kol < 0) return { ok: false, error: 'ค่าใช้จ่าย KOL ต้องไม่ติดลบ' };
  return purLocked_(function () {
    var ss = mktBook_(dept), list = purRead_(ss, 'mkt_promos'), now = purNow_();
    var old = p.id ? list.filter(function (x) { return x.id === p.id; })[0] : null;
    if (p.id && !old) return { ok: false, error: 'ไม่พบแคมเปญนี้ (อาจถูกลบไปแล้ว)' };
    if (!old && (!st || !en)) return { ok: false, error: 'ใส่วันที่เริ่ม และวันที่สิ้นสุดโปร' };
    if (!old && !pma) return { ok: false, error: 'เลือกกลุ่ม PMA' };
    var o = old || { id: purId_('MP'), contract: '', source: 'กรอกเอง', detail: '', createdAt: now };
    if (!old || o.source !== 'ไฟล์') { o.pma = pma || mktPma_(o.pma); if (st) o.startDate = st; if (en) o.endDate = en; }
    else { if (st) o.startDate = st; if (en) o.endDate = en; }
    o.name = name; o.condition = mktText_(p.condition, 1000); o.redeemPct = pct; o.kolCost = kol; o.note = mktText_(p.note, 1000);
    o.updatedAt = now;
    purWrite_(ss, 'mkt_promos', o);
    purLogWrite_(ss, old ? 'แก้รายละเอียดแคมเปญ' : 'เพิ่มแคมเปญ', 'mkt_promos', o.id,
      'PMA ' + (o.pma || '-') + ' · ' + name + ' · % Redemption ' + (pct === '' ? '-' : pct) + ' · KOL ' + (kol === '' ? '-' : kol));
    var row = purRead_(ss, 'mkt_promos').filter(function (x) { return x.id === o.id; })[0];
    return { ok: true, promo: mktOut_(row) };
  });
}
function mktDeletePromo(token, id) {
  var dept = requireMkt_(token);
  return purLocked_(function () {
    var ss = mktBook_(dept), row = purRead_(ss, 'mkt_promos').filter(function (x) { return x.id === id; })[0];
    if (!row) return { ok: false, error: 'ไม่พบแคมเปญนี้' };
    if (row.source === 'ไฟล์') return { ok: false, error: 'แคมเปญนี้มาจากไฟล์ — ลบทั้งไฟล์ได้ที่หน้า "นำเข้าไฟล์"' };
    purSheet_(ss, 'mkt_promos').deleteRow(row._row);
    purLogWrite_(ss, 'ลบแคมเปญ', 'mkt_promos', id, row.name);
    return { ok: true };
  });
}

// ---------- รวมแคมเปญ (ผู้ใช้ขอ 16/12/69: แคมเปญเดียวกันแต่ไฟล์แยกสัญญา) ----------
// keys = key ของทุกแคมเปญที่จะรวม (C<สัญญา> / M<รหัส>) · main = แคมเปญหลัก (ใช้ชื่อ / % / เงื่อนไขของอันนี้) — หน้าเว็บคำนวณยอดรวมใหม่เอง
function mktCampKey_(p) { return p.contract ? 'C' + p.contract : 'M' + p.id; }
function mktMergeCamps(token, keys, main) {
  var dept = requireMkt_(token);
  keys = (Array.isArray(keys) ? keys : []).map(function (k) { return purClean_(k, 60); }).filter(String);
  main = purClean_(main, 60);
  if (keys.indexOf(main) < 0) keys.unshift(main);
  keys = keys.filter(function (k, i) { return keys.indexOf(k) === i; }).slice(0, 30);
  if (keys.length < 2) return { ok: false, error: 'เลือกแคมเปญอย่างน้อย 2 แคมเปญ' };
  return purLocked_(function () {
    var ss = mktBook_(dept), list = purRead_(ss, 'mkt_promos'), now = purNow_(), has = {}, n = 0;
    list.forEach(function (p) { has[mktCampKey_(p)] = 1; });
    var miss = keys.filter(function (k) { return !has[k]; });
    if (miss.length) return { ok: false, error: 'ไม่พบแคมเปญ ' + miss.join(', ') + ' (อาจถูกลบไปแล้ว) — โหลดหน้าใหม่' };
    list.forEach(function (p) {
      var own = mktCampKey_(p), to = String(p.mergeTo || '');
      if (keys.indexOf(own) < 0 && keys.indexOf(to) < 0) return;   // แคมเปญที่เคยรวมเข้ากับตัวที่เลือก ย้ายตามไปด้วย
      var v = own === main ? '' : main;
      if (to === v) return;
      p.mergeTo = v; p.updatedAt = now; purWrite_(ss, 'mkt_promos', p); n++;
    });
    purLogWrite_(ss, 'รวมแคมเปญ', 'mkt_promos', main, keys.join(' + '));
    return { ok: true, promos: purRead_(ss, 'mkt_promos').map(mktOut_), changed: n };
  });
}
// แยกออก: key = แคมเปญหลัก → แยกทุกแคมเปญที่รวมไว้ · key = แคมเปญที่ถูกรวม → แยกเฉพาะอันนั้น
function mktUnmergeCamp(token, key) {
  var dept = requireMkt_(token);
  key = purClean_(key, 60);
  return purLocked_(function () {
    var ss = mktBook_(dept), list = purRead_(ss, 'mkt_promos'), now = purNow_(), n = 0;
    list.forEach(function (p) {
      if (!p.mergeTo || (String(p.mergeTo) !== key && mktCampKey_(p) !== key)) return;
      p.mergeTo = ''; p.updatedAt = now; purWrite_(ss, 'mkt_promos', p); n++;
    });
    if (!n) return { ok: false, error: 'แคมเปญนี้ไม่ได้รวมกับแคมเปญอื่น' };
    purLogWrite_(ss, 'แยกแคมเปญที่รวมไว้', 'mkt_promos', key, n + ' รายการ');
    return { ok: true, promos: purRead_(ss, 'mkt_promos').map(mktOut_) };
  });
}

// ---------- ค่าใช้จ่ายการตลาด ----------
// นำเข้า: data = { file, channel, pma, rows: [{date, endDate, campaign, cost, orders, revenue}] }
// แถวที่มี ช่องทาง + วันที่ + ถึงวันที่ + แคมเปญ + PMA ตรงกับของเดิม = แทนที่ (นำเข้าไฟล์ช่วงเดิมซ้ำได้ ไม่นับซ้ำ)
function mktImportCosts(token, data) {
  var dept = requireMkt_(token);
  data = data || {};
  var ch = MKT_CH_[data.channel] ? data.channel : '', pma = mktPma_(data.pma), file = purClean_(data.file, 150);
  if (!ch) return { ok: false, error: 'เลือกช่องทางของไฟล์ (KOL / Ad Facebook / Ad TikTok / ป้ายสื่อ / แสตมป์ / ดาว 7-Eleven / อื่น ๆ)' };
  var now = purNow_(), clean = [];
  (Array.isArray(data.rows) ? data.rows.slice(0, 5000) : []).forEach(function (r) {
    r = r || {};
    var d = purDate_(r.date), e = purDate_(r.endDate), cost = mktNum_(r.cost);
    if (!d || cost === '') return;
    if (e && e < d) e = '';
    clean.push({ channel: ch, date: d, endDate: e && e !== d ? e : '', campaign: purClean_(r.campaign, 150), pma: 'pma' in r ? mktPma_(r.pma) : pma,
      cost: cost, orders: mktNum_(r.orders), revenue: mktNum_(r.revenue), note: purClean_(r.note, 500), file: file, createdAt: now });
  });
  if (!clean.length) return { ok: false, error: 'ไม่พบแถวที่มีวันที่และค่าใช้จ่าย' };
  return purLocked_(function () {
    var ss = mktBook_(dept), costs = purRead_(ss, 'mkt_costs').map(mktOut_);
    var key = function (x) { return [x.channel, x.date, x.endDate || '', x.campaign || '', mktPma_(x.pma)].join('|'); }, nk = {}, rep = 0;
    var oldLinks = {};
    clean.forEach(function (x) { nk[key(x)] = 1; x.id = purId_('MC'); });
    var keep = costs.filter(function (x) { if (x.file && nk[key(x)]) { rep++; if (x.links) oldLinks[key(x)] = x.links; return false; } return true; });
    clean.forEach(function (x) { x.links = oldLinks[key(x)] || ''; });
    mktRewrite_(ss, 'mkt_costs', keep.concat(clean));
    var sum = clean.reduce(function (s, x) { return s + (Number(x.cost) || 0); }, 0);
    purLogWrite_(ss, 'นำเข้าค่าใช้จ่ายการตลาด', 'mkt_costs', ch, MKT_CH_[ch] + ' · ' + file + ' · ' + clean.length + ' แถว (แทนที่ ' + rep + ') · รวม ' + Math.round(sum * 100) / 100 + ' บาท');
    return { ok: true, added: clean.length - rep, replaced: rep, total: Math.round(sum * 100) / 100, ids: clean.map(function (x) { return x.id; }) };
  });
}
// เพิ่ม / แก้ค่าใช้จ่ายทีละรายการ (เช่น ป้ายสื่อ / KOL ที่ไม่มีไฟล์)
function mktSaveCost(token, c) {
  var dept = requireMkt_(token);
  c = c || {};
  var ch = MKT_CH_[c.channel] ? c.channel : '', d = purDate_(c.date), e = purDate_(c.endDate), cost = mktNum_(c.cost);
  if (!ch) return { ok: false, error: 'เลือกช่องทาง' };
  if (!d) return { ok: false, error: 'ใส่วันที่' };
  if (e && e < d) return { ok: false, error: 'ถึงวันที่ต้องไม่ก่อนวันที่' };
  if (cost === '' || cost < 0) return { ok: false, error: 'ใส่ค่าใช้จ่าย (บาท)' };
  return purLocked_(function () {
    var ss = mktBook_(dept), list = purRead_(ss, 'mkt_costs'), now = purNow_();
    var old = c.id ? list.filter(function (x) { return x.id === c.id; })[0] : null;
    if (c.id && !old) return { ok: false, error: 'ไม่พบรายการนี้ (อาจถูกลบไปแล้ว)' };
    if (old && old.file === MKT_KOL_FILE_) return { ok: false, error: 'รายการนี้ดึงมาจากชีต KOL — แก้ในชีต KOL แล้วระบบจะอัปเดตเอง' };
    var o = old || { id: purId_('MC'), file: '', createdAt: now };
    o.channel = ch; o.date = d; o.endDate = e && e !== d ? e : ''; o.campaign = purClean_(c.campaign, 150); o.pma = mktPma_(c.pma);
    o.cost = cost; o.orders = mktNum_(c.orders); o.revenue = mktNum_(c.revenue); o.note = mktText_(c.note, 500);
    if (c.links != null) o.links = mktLinks_(c.links);
    purWrite_(ss, 'mkt_costs', o);
    purLogWrite_(ss, old ? 'แก้ค่าใช้จ่ายการตลาด' : 'เพิ่มค่าใช้จ่ายการตลาด', 'mkt_costs', o.id, MKT_CH_[ch] + ' · ' + d + ' · ' + cost + ' บาท · ' + o.campaign);
    return { ok: true };
  });
}
// ลบหลายรายการพร้อมกัน (ids) หรือทั้งไฟล์ (file + channel)
function mktDeleteCosts(token, ids, file, channel) {
  var dept = requireMkt_(token);
  ids = Array.isArray(ids) ? ids : [];
  return purLocked_(function () {
    var ss = mktBook_(dept), costs = purRead_(ss, 'mkt_costs').map(mktOut_), idm = {};
    ids.forEach(function (i) { idm[i] = 1; });
    var gone = costs.filter(function (x) { return idm[x.id] || (file && x.file === file && (!channel || x.channel === channel)); });
    if (!gone.length) return { ok: false, error: 'ไม่พบรายการที่จะลบ' };
    if (gone.some(function (x) { return x.file === MKT_KOL_FILE_; })) return { ok: false, error: 'รายการจากชีต KOL ลบที่นี่ไม่ได้ — ลบแถวในชีต KOL แล้วระบบจะลบตามเอง' };
    mktRewrite_(ss, 'mkt_costs', costs.filter(function (x) { return gone.indexOf(x) < 0; }));
    purLogWrite_(ss, 'ลบค่าใช้จ่ายการตลาด', 'mkt_costs', file || ids.slice(0, 5).join(','), gone.length + ' รายการ');
    return { ok: true, removed: gone.length };
  });
}
// เพิ่ม / แก้ค่าใช้จ่ายเป็นชุด: data = { batch?, channel, title, date, endDate, pma, note, items: [{id?, name, cost}] }
// 1 รายการ = 1 แถว (เช่น KOL แต่ละคน) · แก้ชุดเดิม = แทนที่ทั้งชุด (คงการผูกแคมเปญของแถวที่ยังอยู่)
function mktSaveCostSet(token, data) {
  var dept = requireMkt_(token);
  data = data || {};
  var ch = MKT_CH_[data.channel] ? data.channel : '', d = purDate_(data.date), e = purDate_(data.endDate);
  if (!ch) return { ok: false, error: 'เลือกช่องทาง' };
  if (!d) return { ok: false, error: 'ใส่วันที่' };
  if (e && e < d) return { ok: false, error: 'ถึงวันที่ต้องไม่ก่อนวันที่' };
  var items = (Array.isArray(data.items) ? data.items.slice(0, 200) : []).map(function (it) {
    it = it || {}; return { id: purClean_(it.id, 40), name: purClean_(it.name, 150), cost: mktNum_(it.cost) };
  }).filter(function (it) { return it.name || it.cost !== ''; });
  if (!items.length) return { ok: false, error: 'ใส่อย่างน้อย 1 รายการ (ชื่อ + ยอดเงิน)' };
  for (var i = 0; i < items.length; i++) {
    if (!items[i].name) return { ok: false, error: 'รายการที่ ' + (i + 1) + ': ใส่ชื่อ' };
    if (items[i].cost === '' || items[i].cost < 0) return { ok: false, error: 'รายการที่ ' + (i + 1) + ': ใส่ยอดเงิน (บาท)' };
  }
  var links = mktLinks_(data.links);
  return purLocked_(function () {
    var ss = mktBook_(dept), costs = purRead_(ss, 'mkt_costs').map(mktOut_), now = purNow_();
    var batch = purClean_(data.batch, 40), old = batch ? costs.filter(function (x) { return x.batch === batch; }) : [];
    if (batch && !old.length) return { ok: false, error: 'ไม่พบชุดค่าใช้จ่ายนี้ (อาจถูกลบไปแล้ว)' };
    if (!batch) batch = purId_('MB');
    var byId = {}; old.forEach(function (x) { byId[x.id] = x; });
    var title = purClean_(data.title, 150), pma = mktPma_(data.pma), note = mktText_(data.note, 500);
    var rows = items.map(function (it) {
      var o = byId[it.id] || { id: purId_('MC'), file: '', createdAt: now, links: links };
      o.channel = ch; o.date = d; o.endDate = e && e !== d ? e : ''; o.campaign = it.name; o.pma = pma; o.cost = it.cost;
      o.orders = o.orders == null ? '' : o.orders; o.revenue = o.revenue == null ? '' : o.revenue; o.note = note;
      o.batch = batch; o.title = title;
      if (data.links != null) o.links = links;
      return o;
    });
    mktRewrite_(ss, 'mkt_costs', costs.filter(function (x) { return x.batch !== batch; }).concat(rows));
    var sum = rows.reduce(function (s2, x) { return s2 + (Number(x.cost) || 0); }, 0);
    purLogWrite_(ss, old.length ? 'แก้ชุดค่าใช้จ่ายการตลาด' : 'เพิ่มชุดค่าใช้จ่ายการตลาด', 'mkt_costs', batch,
      MKT_CH_[ch] + ' · ' + (title || '-') + ' · ' + rows.length + ' รายการ · ' + Math.round(sum * 100) / 100 + ' บาท');
    return { ok: true, batch: batch, ids: rows.map(function (x) { return x.id; }) };
  });
}
// ลิงก์ = รายการสัญญา / แคมเปญ คั่นด้วย , (C<เลขสัญญา> หรือ M<รหัสแคมเปญกรอกเอง>)
function mktLinks_(v) {
  var a = Array.isArray(v) ? v : String(v == null ? '' : v).split(',');
  var seen = {};
  return a.map(function (x) { return String(x || '').trim().slice(0, 50); }).filter(function (x) { if (!/^[CM]\S+$/.test(x) || seen[x]) return false; seen[x] = 1; return true; }).slice(0, 40).join(',');
}
// ผูกค่าใช้จ่ายกับแคมเปญ: keys = แคมเปญที่กำลังแก้ · ids = ค่าใช้จ่ายที่ติ๊ก (ที่ไม่ติ๊กแต่เคยผูกกับ keys เหล่านี้ = ถอดออก)
function mktLinkCosts(token, keys, ids) {
  var dept = requireMkt_(token);
  keys = mktLinks_(keys).split(',').filter(String);
  if (!keys.length) return { ok: false, error: 'ไม่พบแคมเปญที่จะผูก' };
  var on = {}; (Array.isArray(ids) ? ids : []).forEach(function (i) { on[String(i)] = 1; });
  return purLocked_(function () {
    var ss = mktBook_(dept), costs = purRead_(ss, 'mkt_costs').map(mktOut_), ch = 0, n = 0;
    costs.forEach(function (x) {
      var cur = String(x.links || '').split(',').filter(String), before = cur.join(',');
      keys.forEach(function (k) {
        var i = cur.indexOf(k);
        if (on[x.id] && i < 0) cur.push(k);
        if (!on[x.id] && i >= 0) cur.splice(i, 1);
      });
      if (on[x.id]) n++;
      var after = mktLinks_(cur);
      if (after !== before) { x.links = after; ch++; }
    });
    if (ch) mktRewrite_(ss, 'mkt_costs', costs);
    purLogWrite_(ss, 'ผูกค่าใช้จ่ายกับแคมเปญ', 'mkt_costs', keys.join(','), n + ' รายการ (เปลี่ยน ' + ch + ')');
    return { ok: true, linked: n, changed: ch };
  });
}
function mktLog(token, limit) {
  var dept = requireMkt_(token), ss = mktBook_(dept);
  return { ok: true, rows: purRead_(ss, 'log').reverse().slice(0, Math.min(500, Number(limit) || 200)) };
}

// ---------- ผลตอบรับโพสต์ (Facebook) ----------
// data = { file, rows: [{postId, platform, page, date, time, type, title, link, views, reach, reactions, comments, shares, clicks, paidViews}] }
// โพสต์เดิม (ID เดียวกัน) = แทนที่ด้วยตัวเลขล่าสุด
function mktImportPosts(token, data) {
  var dept = requireMkt_(token);
  data = data || {};
  var file = purClean_(data.file, 150), now = purNow_(), clean = [], seen = {};
  (Array.isArray(data.rows) ? data.rows.slice(0, 5000) : []).forEach(function (r) {
    r = r || {};
    var pid = purClean_(r.postId, 60).replace(/\D/g, ''), d = purDate_(r.date);
    if (!pid || !d || seen[pid]) return;
    seen[pid] = 1;
    var o = { postId: pid, platform: purClean_(r.platform, 20) || 'Facebook', page: purClean_(r.page, 80), date: d, time: purClean_(r.time, 5),
      type: purClean_(r.type, 30), title: purClean_(r.title, 200), link: /^https:\/\/(www\.)?facebook\.com\//.test(String(r.link || '')) ? String(r.link).slice(0, 300) : '',
      file: file, importedAt: now };
    ['views', 'reach', 'reactions', 'comments', 'shares', 'clicks', 'paidViews'].forEach(function (k) { o[k] = mktNum_(r[k]); });
    clean.push(o);
  });
  if (!clean.length) return { ok: false, error: 'ไม่พบโพสต์ในไฟล์ (ต้องมี ID โพสต์ และวันที่เผยแพร่)' };
  return purLocked_(function () {
    var ss = mktBook_(dept), old = purRead_(ss, 'mkt_posts').map(mktOut_), nk = {}, rep = 0;
    clean.forEach(function (x) { nk[x.postId] = 1; x.id = purId_('MO'); });
    var keep = old.filter(function (x) { if (nk[String(x.postId)]) { rep++; return false; } return true; });
    mktRewrite_(ss, 'mkt_posts', keep.concat(clean));
    purLogWrite_(ss, 'นำเข้าผลตอบรับโพสต์', 'mkt_posts', file, clean.length + ' โพสต์ (แทนที่ ' + rep + ')');
    return { ok: true, added: clean.length - rep, replaced: rep };
  });
}
function mktDeletePosts(token, file) {
  var dept = requireMkt_(token);
  file = purClean_(file, 150);
  return purLocked_(function () {
    var ss = mktBook_(dept), old = purRead_(ss, 'mkt_posts').map(mktOut_), keep = old.filter(function (x) { return x.file !== file; });
    if (keep.length === old.length) return { ok: false, error: 'ไม่พบโพสต์ของไฟล์นี้' };
    mktRewrite_(ss, 'mkt_posts', keep);
    purLogWrite_(ss, 'ลบผลตอบรับโพสต์', 'mkt_posts', file, (old.length - keep.length) + ' โพสต์');
    return { ok: true, removed: old.length - keep.length };
  });
}

// ==================== ดึงค่าใช้จ่าย KOL จากชีตของทีมการตลาดอัตโนมัติ (ผู้ใช้ขอ 15/12/69) ====================
// ชีต "Data base mkt." แท็บ KOL (ไอดีอยู่ใน MktPrivate.gs ซึ่งไม่คัดลอกไป repo สาธารณะ) — ชีตคือต้นทาง: แก้ / ลบในชีต ระบบตามเอง
// ตรวจเวลาแก้ไขไฟล์ (Drive) ทุกครั้งที่เปิดหน้า (เก็บไว้ 60 วิ) · ข้อมูลไม่เปลี่ยนจริง = ไม่เขียนซ้ำ · ไม่ใช้ตัวตั้งเวลา (ต้องขอสิทธิ์เพิ่ม)
// 1 แถวในแท็บ = 1 รายการ (ช่องทาง KOL) · Month + Week Start (W1 1–7 / W2 8–14 / W3 15–21 / W4 22–สิ้นเดือน) = ช่วงวันที่
var MKT_KOL_FILE_ = 'ชีต KOL (Data base mkt.)';
var MKT_KOL_TAB_ = 'KOL';
var MKT_KOL_COLS_ = { month: /^month$|^เดือน$/i, week: /^week\s*start$|^week$|^สัปดาห์/i, creator: /creator|^kol$|ชื่อ\s*kol/i, platform: /^platform$|แพลตฟอร์ม/i,
  campaign: /^campaign$|แคมเปญ/i, cost: /^cost$|ค่าใช้จ่าย|ค่าจ้าง/i, views: /^views?$|ยอดดู/i, engage: /^engagement$/i, status: /content\s*status/i,
  perf: /performance/i, link: /ลิงก์|link|post\s*id/i };
var MKT_TH_MON_ = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
var MKT_TH_MS_ = ['มค', 'กพ', 'มีค', 'เมย', 'พค', 'มิย', 'กค', 'สค', 'กย', 'ตค', 'พย', 'ธค'];
var MKT_EN_MS_ = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function mktKolId_() {
  var p = PropertiesService.getScriptProperties().getProperty('MKT_KOL_SHEET');
  return p || (typeof MKT_KOL_SHEET_ !== 'undefined' ? MKT_KOL_SHEET_ : '');
}
// เวลาแก้ไขล่าสุดของชีต KOL (ใช้คีย์เดียวกับ DeptDb / RespCache) — ใส่ไว้ในตราผลที่เก็บของ mktLoad ด้วย
function mktKolEd_() {
  var id = mktKolId_(); if (!id) return '';
  var c = CacheService.getScriptCache(), v = c.get('DBE_' + id);
  if (v) return v;
  try { v = String(DriveApp.getFileById(id).getLastUpdated().getTime()); } catch (e) { v = 'x'; }
  c.put('DBE_' + id, v, 60);
  return v;
}
function mktKolState_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('MKT_KOL_STATE') || '{}'); } catch (e) { return {}; } }
function mktKolSave_(st) { PropertiesService.getScriptProperties().setProperty('MKT_KOL_STATE', JSON.stringify(st)); }
// เดือน: ไทย (เต็ม / ย่อ) · อังกฤษ · ตัวเลข · วันที่ · มีปีหรือไม่มีก็ได้ → {m, y (0 = ไม่ระบุ)}
function mktKolMonth_(v) {
  if (v instanceof Date) { var p = Utilities.formatDate(v, PUR_TZ_, 'yyyy-M').split('-'); return { m: +p[1], y: +p[0] }; }
  var s = String(v == null ? '' : v).trim(); if (!s) return null;
  var t = s.replace(/\s+/g, ''), tn = t.replace(/\./g, ''), lo = t.toLowerCase(), m = 0, i;
  for (i = 0; i < 12 && !m; i++) if (t.indexOf(MKT_TH_MON_[i]) === 0) m = i + 1;
  for (i = 0; i < 12 && !m; i++) if (tn.indexOf(MKT_TH_MS_[i]) === 0 && !/^[ก-๙]/.test(tn.slice(MKT_TH_MS_[i].length))) m = i + 1;
  for (i = 0; i < 12 && !m; i++) if (lo.indexOf(MKT_EN_MS_[i]) === 0) m = i + 1;
  var rest = s, mm;
  if (!m && (mm = s.match(/^(\d{1,2})(?:\s*[\/\-.]\s*(\d{2,4}))?$/))) { m = +mm[1]; rest = mm[2] || ''; }
  if (!m || m > 12) return null;
  var y = 0, y4 = String(rest).match(/(\d{4})/), y2 = String(rest).match(/(?:^|\D)(\d{2})\s*$/);
  if (y4) y = +y4[1]; else if (y2 && /\D/.test(s)) y = +y2[1] >= 50 ? 1957 + (+y2[1]) : 2000 + (+y2[1]);
  if (y > 2400) y -= 543;
  if (y && (y < 2000 || y > 2100)) y = 0;
  return { m: m, y: y };
}
function mktKolMd5_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function mktKolPad_(n) { return (n < 10 ? '0' : '') + n; }
// อ่านแท็บ KOL → แถวค่าใช้จ่าย · old = แถวเดิมในระบบ (ใช้ปีเดิมของแถวที่เคยดึงแล้ว เพราะในชีตไม่มีปี)
function mktKolRows_(values, old, today) {
  if (!values || !values.length) throw new Error('แท็บ ' + MKT_KOL_TAB_ + ' ว่าง');
  var hr = -1, ix = {};
  for (var r = 0; r < Math.min(10, values.length) && hr < 0; r++) {
    var row = values[r].map(function (x) { return String(x == null ? '' : x).trim(); }), m = {};
    Object.keys(MKT_KOL_COLS_).forEach(function (k) { var i = row.findIndex(function (c) { return c && MKT_KOL_COLS_[k].test(c); }); if (i >= 0) m[k] = i; });
    if (m.month != null && m.cost != null && m.creator != null) { hr = r; ix = m; }
  }
  if (hr < 0) throw new Error('ไม่พบหัวคอลัมน์ Month / Creator / Cost ในแท็บ ' + MKT_KOL_TAB_);
  var oldY = {}; (old || []).forEach(function (o) { var y = String(o.date || '').slice(0, 4); if (y) oldY[o.id] = +y; });
  var ty = +today.slice(0, 4), tm = +today.slice(5, 7), seen = {}, out = [], skipped = 0;
  var cell = function (row, k) { return ix[k] == null ? '' : row[ix[k]]; };
  var txt = function (v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 150); };
  for (r = hr + 1; r < values.length; r++) {
    var row2 = values[r], creator = txt(cell(row2, 'creator')), cost = mktNum_(cell(row2, 'cost'));
    var mo = mktKolMonth_(cell(row2, 'month'));
    if (!creator && cost === '') continue;
    if (cost === '' || cost <= 0) { if (creator) skipped++; continue; }
    if (!mo) { skipped++; continue; }
    var plat = txt(cell(row2, 'platform'), 40), camp = txt(cell(row2, 'campaign')), wk = (String(cell(row2, 'week')).match(/\d/) || [''])[0];
    var key = [mo.m, wk, creator, plat, camp].join('|').toLowerCase();
    seen[key] = (seen[key] || 0) + 1;
    var id = 'MK' + mktKolMd5_(key).slice(0, 14) + (seen[key] > 1 ? '_' + seen[key] : '');
    var y = mo.y || oldY[id];
    if (!y) { var diff = mo.m - tm; y = diff > 2 ? ty - 1 : diff < -9 ? ty + 1 : ty; }
    var last = new Date(y, mo.m, 0).getDate(), w = +wk || 0;
    var from = w ? Math.min([1, 8, 15, 22, 29][Math.min(w, 5) - 1], last) : 1, to = !w || w >= 4 ? last : from + 6;
    var ym = y + '-' + mktKolPad_(mo.m) + '-';
    var note = [];
    if (cell(row2, 'views') !== '') note.push('ยอดดู ' + cell(row2, 'views'));
    if (cell(row2, 'engage') !== '') note.push('Engagement ' + cell(row2, 'engage'));
    if (txt(cell(row2, 'status'))) note.push(txt(cell(row2, 'status'), 60));
    if (txt(cell(row2, 'perf'))) note.push(txt(cell(row2, 'perf'), 60));
    if (txt(cell(row2, 'link'), 300)) note.push(txt(cell(row2, 'link'), 300));
    out.push({ id: id, channel: 'kol', date: ym + mktKolPad_(from), endDate: to !== from ? ym + mktKolPad_(to) : '',
      campaign: purClean_(creator + (plat ? ' · ' + plat : ''), 150), pma: /ก๋วยเตี๋ยว|หมี่/.test(camp) ? '33' : /พริก/.test(camp) ? '32' : '',
      cost: Math.round(cost * 100) / 100, orders: '', revenue: '', note: purClean_(note.join(' · '), 500), title: purClean_(camp, 150), batch: '', sheetRow: r + 1 });
  }
  return { rows: out, skipped: skipped };
}
// ดึง (force = กดปุ่ม "ดึงตอนนี้") · คืนสถานะ ไม่โยน error ออกไป (หน้าเว็บต้องเปิดได้เสมอ)
function mktKolSync_(dept, force) {
  var id = mktKolId_(); if (!id) return null;
  var st = mktKolState_(), ed = mktKolEd_(), now = purNow_();
  if (!force && st.ed === ed && st.v === 1 && !(st.err && Date.now() - (st.t || 0) > 600000)) return st;
  try {
    var sh = null, ssK = SpreadsheetApp.openById(id);
    ssK.getSheets().forEach(function (s) { if (!sh && s.getName().trim().toLowerCase() === MKT_KOL_TAB_.toLowerCase()) sh = s; });
    if (!sh) throw new Error('ไม่พบแท็บ ' + MKT_KOL_TAB_ + ' ในชีต');
    var values = sh.getDataRange().getValues();
    var res = purLocked_(function () {
      var ss = mktBook_(dept), costs = purRead_(ss, 'mkt_costs').map(mktOut_);
      var old = costs.filter(function (x) { return x.file === MKT_KOL_FILE_; }), byId = {};
      old.forEach(function (x) { byId[x.id] = x; });
      var got = mktKolRows_(values, old, purToday_()), rows = got.rows;
      var cmpK = ['channel', 'date', 'endDate', 'campaign', 'pma', 'cost', 'note', 'title'];
      var add = 0, chg = 0, same = 0;
      rows.forEach(function (o) {
        var p = byId[o.id];
        o.file = MKT_KOL_FILE_; o.createdAt = p ? p.createdAt : now; o.links = p ? (p.links || '') : '';
        if (!p) add++; else if (cmpK.some(function (k) { return String(p[k] == null ? '' : p[k]) !== String(o[k] == null ? '' : o[k]); })) chg++; else same++;
        delete o.sheetRow;
      });
      var del = old.length - same - chg;
      if (add || chg || del) {
        mktRewrite_(ss, 'mkt_costs', costs.filter(function (x) { return x.file !== MKT_KOL_FILE_; }).concat(rows));
        purLogWrite_(ss, 'ดึงค่าใช้จ่าย KOL จากชีต', 'mkt_costs', MKT_KOL_FILE_, rows.length + ' รายการ · ใหม่ ' + add + ' · แก้ ' + chg + ' · ลบ ' + del);
      }
      return { n: rows.length, sum: Math.round(rows.reduce(function (s, x) { return s + x.cost; }, 0) * 100) / 100, add: add, chg: chg, del: del, skipped: got.skipped };
    });
    st = { v: 1, t: Date.now(), ed: ed, at: now, n: res.n, sum: res.sum, skipped: res.skipped, err: '',
      last: res.add || res.chg || res.del ? { at: now, add: res.add, chg: res.chg, del: res.del } : st.last || null };
  } catch (e) {
    st = { v: 1, t: Date.now(), ed: ed, at: now, n: st.n || 0, sum: st.sum || 0, skipped: st.skipped || 0, last: st.last || null,
      err: /permission|access|denied|สิทธิ์/i.test(String(e.message)) ? 'เปิดชีต KOL ไม่ได้ (ไม่มีสิทธิ์) — ให้เจ้าของชีตแชร์ให้บัญชีระบบเป็นผู้แก้ไข / ผู้มีสิทธิ์ดู' : String(e.message || e).slice(0, 200) };
  }
  mktKolSave_(st);
  return st;
}
function mktKolOut_(st) {
  if (!st) return null;
  return { at: st.at || '', n: st.n || 0, sum: st.sum || 0, skipped: st.skipped || 0, err: st.err || '', last: st.last || null,
    url: 'https://docs.google.com/spreadsheets/d/' + mktKolId_() + '/edit', file: MKT_KOL_FILE_ };
}
// ปุ่ม "ดึงตอนนี้"
function mktKolSync(token) {
  var dept = requireMkt_(token);
  CacheService.getScriptCache().remove('DBE_' + mktKolId_());
  var st = mktKolSync_(dept, true);
  if (!st) return { ok: false, error: 'ยังไม่ได้ตั้งชีต KOL' };
  return { ok: !st.err, error: st.err, kol: mktKolOut_(st) };
}
