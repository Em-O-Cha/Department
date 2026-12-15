// ==================== ระบบงานองค์กร (หลายแผนก) — Web App ====================
//
// โครงหน้าตาเว็บแอป: แต่ละแผนกเข้าด้วยรหัสผ่านของตัวเอง แยกกันโดยสิ้นเชิง
//   - กรอกรหัสผ่านทุกครั้งที่เข้า (ไม่จำรหัส/ไม่จำการเข้าระบบไว้ในเบราว์เซอร์ รีเฟรชหน้า = ต้องกรอกใหม่)
//   - รหัสผ่านไม่อยู่ในโค้ด: เก็บเป็นค่าแฮช (SHA-256 + salt) ใน Script Properties
//     แต่ละแผนกตั้ง/เปลี่ยนรหัสเองในหน้าเว็บ (ดู Admin.gs) — ผู้ดูแลระบบไม่เห็นและตั้งรหัสแทนแผนกไม่ได้
//   - หลังเข้าระบบ ได้ "ตั๋ว" ที่ใช้ได้กับแผนกนั้นแผนกเดียว ทุกฟังก์ชันที่อ่าน/เขียนข้อมูลต้องตรวจตั๋วก่อน
//     และเปิดได้เฉพาะ Google Sheet ของแผนกในตั๋วเท่านั้น (แผนกอื่นขอข้อมูลข้ามแผนกไม่ได้)
//   - ใส่รหัสผิด 5 ครั้งติด ล็อกแผนกนั้น 10 นาที
//
// ขั้นต่อไป (รอข้อมูลจากผู้ใช้): ใส่ sheetId / ownerEmail ของแต่ละแผนกด้านล่าง แล้วเพิ่มหน้าฟอร์มกรอกข้อมูล

// ==================== CONFIG ====================
var APP_NAME = 'บริษัท สปังกี้ฟู้ด จำกัด · ระบบงานองค์กร';

// โหมดการติดตั้ง
//   ''      = ระบบกลาง (แบบ 1) — ติดตั้งในบัญชีกลาง ทุกแผนกเข้าผ่านลิงก์เดียว
//   'HR' ฯลฯ = ระบบของแผนกเดียว (แบบ 2) — ติดตั้งสำเนาในบัญชีอีเมลของแผนกนั้น ข้อมูลไม่ผ่านบัญชีกลางเลย
// การย้ายแผนกจากแบบ 1 ไปแบบ 2 ดูขั้นตอนใน README.md
var ONLY_DEPT = '';

// sheetId    = ID ของ Google Sheet ของแผนก (ส่วนยาวๆ ใน URL ระหว่าง /d/ กับ /edit) — ใส่ภายหลัง
// ownerEmail = อีเมลเจ้าของข้อมูลของแผนก (ต้องแชร์ชีตให้บัญชีเจ้าของสคริปต์เป็น "ผู้แก้ไข")
// menus      = เมนูในหน้าแผนก (ตอนนี้เป็นตัวอย่าง รอกำหนดฟอร์มจริง)
// appUrl     = (เฉพาะระบบกลาง) ลิงก์ /exec ของระบบที่แผนกย้ายไปติดตั้งเองแล้ว (แบบ 2) — ใส่แล้วการ์ดในหน้าแรก
//              จะพาไปลิงก์นั้นแทน และระบบกลางจะไม่ให้เข้าแผนกนี้/ไม่แตะชีตของแผนกนี้อีก เว้นว่าง = ใช้ระบบกลาง
var DEPARTMENTS = [
  { key: 'HR',   name: 'ฝ่ายบุคคล',          en: 'Human Resources',     color: '#2563eb',
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: ['ข้อมูลพนักงาน', 'ลงเวลา / การลา', 'สวัสดิการ', 'ประเมินผลงาน'] },
  { key: 'ACC',  name: 'ฝ่ายบัญชี',          en: 'Accounting',          color: '#059669',
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: ['รายรับ - รายจ่าย', 'ใบแจ้งหนี้ / ใบเสร็จ', 'เจ้าหนี้ / ลูกหนี้', 'รายงานภาษี'] },
  { key: 'PUR',  name: 'จัดซื้อ & สต๊อกสินค้า', en: 'Purchasing & Stock',  color: '#d97706',
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: ['ใบขอซื้อ (PR)', 'ใบสั่งซื้อ (PO)', 'รับสินค้าเข้าสต๊อก', 'เบิก-จ่าย / คงเหลือ'] },
  { key: 'QA',   name: 'ฝ่ายประกันคุณภาพ',   en: 'Quality Assurance',   color: '#7c3aed',
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: ['ตรวจรับวัตถุดิบ', 'ตรวจสินค้าสำเร็จรูป', 'ข้อร้องเรียน / NC', 'เอกสารมาตรฐาน'] },
  { key: 'RD',   name: 'วิจัยและพัฒนา',       en: 'Research & Development', color: '#111827',
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: ['ผลิตภัณฑ์ใหม่', 'คู่ค้า', 'ต้นทุนสินค้า'] },
  { key: 'PROD', name: 'ฝ่ายผลิต',           en: 'Production',          color: '#0891b2',
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: ['แผนการผลิต', 'บันทึกการผลิต', 'เครื่องจักร / ซ่อมบำรุง', 'ของเสีย / สูญเสีย'] },
  { key: 'SHE',  name: 'ความปลอดภัยและสิ่งแวดล้อม', en: 'Safety & Environment', color: '#65a30d',
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: ['อุบัติเหตุ / เหตุการณ์เกือบเกิด', 'ตรวจความปลอดภัย', 'อบรมความปลอดภัย', 'ของเสีย / สิ่งแวดล้อม'] },
  { key: 'LOG',  name: 'ขนส่งและคลัง',       en: 'Logistics & Warehouse', color: '#db2777',
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: ['สต๊อกการ์ด (FM-WH-01-01)', 'รับเข้า / จ่ายออก', 'นำเข้าไฟล์ Excel', 'ดาวน์โหลด Excel / PDF'] },   // ระบบสต๊อกการ์ด (Log.gs, ผู้ใช้ขอ 1/12/69)
  // ต้นทุนสินค้า (COST) — การ์ดแยกอีกครั้ง (ผู้ใช้ขอ 24/11/69): รหัสผ่านของตัวเอง · ข้อมูลต้นทุนเก็บในชีตของ RD · ราคาวัตถุดิบดึงจากจัดซื้อ & สต๊อก (Cost.gs)
  { key: 'COST', name: 'ต้นทุนสินค้า',        en: 'Product Costing',     color: '#dc2626',
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: ['ต้นทุนสินค้า'] },
  // ฝ่ายช่าง (ผู้ใช้ขอ 28/11/69): แจ้งซ่อมผ่าน LINE OA ของฝ่ายช่าง / QR · ทะเบียนเครื่องจักร · แผน PM · อะไหล่ & ค่าใช้จ่าย (Mnt.gs / MntLine.gs)
  { key: 'MNT', name: 'ฝ่ายช่าง', en: 'Maintenance · ซ่อมบำรุง', color: '#475569',
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: ['แจ้งซ่อม', 'ทะเบียนเครื่องจักร', 'แผนบำรุงรักษา (PM)', 'อะไหล่ & ค่าใช้จ่าย'] },
  // ฝ่ายขาย (ผู้ใช้ขอ 27/11/69): เปิดระบบ Revenue Spunky Online เดิมในหน้าเดียวกัน (Sales.gs) · ไม่อยู่ในหน้าผู้บริหาร (มีแท็บ ฝ่ายขาย = Meeting Dashboard แล้ว)
  { key: 'SALES', name: 'ฝ่ายขาย',            en: 'Sales · Revenue Spunky Online', color: '#B8860B', noExec: true,
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: [] },
  // ฝ่ายการตลาด (ผู้ใช้ขอ 30/11/69, สีเหลือง #FFE900 → ตัวอักษรเข้มบนพื้นสีฝ่าย lightC ใน index.html) · Campaign Promotion 14/12/69 (Mkt.gs / marketing.js) · ไม่อยู่ในหน้าผู้บริหาร (มีแท็บ ฝ่ายการตลาด = Marketing Command Center แล้ว)
  { key: 'MKT', name: 'ฝ่ายการตลาด', en: 'Marketing · การตลาด', color: '#FFE900', noExec: true,
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: ['Dashboard Campaign Promotion', 'นำเข้าไฟล์ ยอดขาย / ค่าใช้จ่าย', 'ค่าใช้จ่ายการตลาด'] },
  // ฝ่าย Graphic Design (ผู้ใช้ขอ 30/11/69 · ระบบงานออกแบบ 1/12/69, Gd.gs / graphic.js): ฉลาก & สินค้า · Artwork โฆษณา · ไม่อยู่ในหน้าผู้บริหาร
  { key: 'GD', name: 'ฝ่าย Graphic Design', en: 'Graphic Design · งานออกแบบ', color: '#FF3EB5',
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: ['Dashboard งานออกแบบ', 'งานออกแบบฉลาก & สินค้า', 'งาน Artwork โฆษณา', 'แบรนด์ / กลุ่มลูกค้า / แพลตฟอร์ม'] },
  // ฝ่าย IT (ผู้ใช้ขอ 27/11/69): ระบบจัดการองค์กรที่ผู้ใช้เข้าเอง — แอดมินสมาชิก · Master Data Sales · Stripe (It.gs)
  { key: 'IT', name: 'ฝ่าย IT', en: 'IT · ระบบจัดการองค์กร', color: '#87CCD0', noExec: true,
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: [] },
  // ผู้บริหาร: ไม่ใช่แผนก — ดู Dashboard ของทุกฝ่ายได้อย่างเดียว (Executive.gs) · ตั้งรหัสผ่านเองด้วยรหัสตั้งค่าจากผู้ดูแลระบบ
  { key: 'EXEC', name: 'ผู้บริหาร',            en: 'Executive Dashboard', color: '#c62828', exec: true,
    sheetId: '', ownerEmail: '', appUrl: '',
    menus: [] }
];

var SESSION_TTL_SEC_ = 30 * 60;     // ไม่ได้ใช้งาน 30 นาที ต้องเข้าใหม่
var MAX_FAILS_ = 5;                  // ใส่รหัสผิดได้กี่ครั้งก่อนล็อก
var LOCK_SEC_ = 10 * 60;             // ล็อกนานเท่าไร
var HASH_ROUNDS_ = 300;

// ==================== Web App ====================
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

// รายชื่อแผนกสำหรับหน้าแรก (ไม่มี sheetId / อีเมล)
function getDepartments() {
  return activeDepartments_().map(function (d) {
    return { key: d.key, name: d.name, en: d.en, color: d.color, appUrl: ONLY_DEPT ? '' : (d.appUrl || ''), exec: !!d.exec,
      ready: !!PropertiesService.getScriptProperties().getProperty(pwPropKey_(d.key)) };   // ตั้งรหัสผ่านแล้วหรือยัง
  });
}

function login(deptKey, password) {
  var dept = findDept_(deptKey);
  if (!dept) return { ok: false, error: 'ไม่พบแผนก' };
  password = String(password || '');
  if (!password) return { ok: false, error: 'กรุณากรอกรหัสผ่าน' };

  var cache = CacheService.getScriptCache();
  var lockKey = 'lock_' + dept.key, failKey = 'fail_' + dept.key;
  if (cache.get(lockKey)) {
    return { ok: false, error: 'ใส่รหัสผิดหลายครั้ง แผนกนี้ถูกล็อกชั่วคราว ลองใหม่ในอีก 10 นาที' };
  }
  var pre = typeof loginPre_ === 'function' ? loginPre_(dept, password, cache, failKey) : null;
  if (pre) return pre;
  var stored = PropertiesService.getScriptProperties().getProperty(pwPropKey_(dept.key));
  if (!stored) return { ok: false, needSetup: true, error: 'แผนกนี้ยังไม่ได้ตั้งรหัสผ่าน — ขอรหัสตั้งค่าจากผู้ดูแลระบบ แล้วตั้งรหัสผ่านของแผนกเอง' };

  if (!verifyPassword_(password, stored)) {
    var fails = Number(cache.get(failKey) || 0) + 1;
    if (fails >= MAX_FAILS_) {
      cache.put(lockKey, '1', LOCK_SEC_);
      cache.remove(failKey);
      pwLog_(dept.key, 'lock');
      return { ok: false, error: 'ใส่รหัสผิด ' + MAX_FAILS_ + ' ครั้ง แผนกนี้ถูกล็อก 10 นาที' };
    }
    cache.put(failKey, String(fails), LOCK_SEC_);
    return { ok: false, error: 'รหัสผ่านไม่ถูกต้อง (เหลือ ' + (MAX_FAILS_ - fails) + ' ครั้ง)' };
  }

  cache.remove(failKey);
  return { ok: true, token: createSession_(dept.key), dept: deptView_(dept) };
}

function logout(token) {
  if (token) CacheService.getScriptCache().remove('sess_' + token);
  return { ok: true };
}

// ข้อมูลหน้าหลักของแผนก — คืนเฉพาะแผนกที่อยู่ในตั๋วเท่านั้น
function getDepartmentHome(token) {
  var dept = requireDept_(token);
  var view = deptView_(dept);
  view.sheet = sheetStatus_(dept);
  try { view.sheetLinks = deptSheetLinks_(dept); } catch (e) { view.sheetLinks = []; }
  return { ok: true, dept: view };
}

// ==================== ใช้ภายใน ====================
// แผนกที่การติดตั้งนี้แสดง (ระบบกลาง = ทุกแผนก, ระบบแผนกเดียว = แผนกนั้น)
function activeDepartments_() {
  if (!ONLY_DEPT) return DEPARTMENTS;
  return DEPARTMENTS.filter(function (d) { return d.key === ONLY_DEPT; });
}

// แผนกที่การติดตั้งนี้ "ดูแลข้อมูล" — แผนกที่ย้ายไปใช้ระบบของตัวเองแล้ว (มี appUrl) ระบบกลางจะหาไม่เจอ
// จึงเข้าระบบ/เปิดชีตของแผนกนั้นผ่านระบบกลางไม่ได้
function findDept_(key) {
  var list = activeDepartments_();
  for (var i = 0; i < list.length; i++) {
    if (list[i].key === key && (ONLY_DEPT || !list[i].appUrl)) return list[i];
  }
  return null;
}

// โมดูลที่ทำแล้วของแต่ละแผนก (หน้าเว็บสร้างเมนูตามโมดูล) — ยังไม่มี = เมนูตัวอย่าง
var DEPT_MODULES_ = { HR: 'hr', ACC: 'accounting', PUR: 'purchasing', QA: 'quality', SHE: 'safety', PROD: 'production', RD: 'rd', COST: 'cost', SALES: 'sales', IT: 'it', MNT: 'maintenance', GD: 'graphic', MKT: 'marketing', LOG: 'logistics', EXEC: 'executive' };
function deptView_(d) {
  return { key: d.key, name: d.name, en: d.en, color: d.color, menus: d.menus.slice(), ownerEmail: d.ownerEmail || '', module: DEPT_MODULES_[d.key] || '' };
}

// ⚡ (11/11/69) ลิงก์ Google Sheet / โฟลเดอร์ไฟล์ ของแผนก ตั้งในหน้าผู้ดูแลระบบ (เก็บใน Script Properties ไม่อยู่ในโค้ด)
function deptConfig_(key) {
  var raw = PropertiesService.getScriptProperties().getProperty('DEPT_CFG_' + key);
  var c = raw ? JSON.parse(raw) : {};
  var d = DEPARTMENTS.filter(function (x) { return x.key === key; })[0] || {};
  return { sheetId: c.sheetId || d.sheetId || '', folderId: c.folderId || '' };
}

// ตรวจตั๋ว + ต่ออายุ (sliding) — คืนแผนกของตั๋ว ใช้ในทุกฟังก์ชันที่แตะข้อมูล
// ตั๋วหมดอายุทันทีเมื่อแผนกเปลี่ยน/รีเซ็ตรหัสผ่าน (sessionKey_ ใน Admin.gs) · ตั๋วผู้ดูแลระบบใช้กับข้อมูลแผนกไม่ได้
function requireDept_(token) {
  var key = sessionKey_(token);
  var dept = key && key !== ADMIN_KEY_ ? findDept_(key) : null;
  if (!dept) throw new Error('SESSION_EXPIRED');
  return dept;
}

// เปิด Google Sheet ของแผนกในตั๋วเท่านั้น — ฟังก์ชันอ่าน/เขียนข้อมูลในอนาคตให้เรียกผ่านตัวนี้เสมอ
function openDeptSpreadsheet_(dept) {
  var id = deptConfig_(dept.key).sheetId;
  if (!id) throw new Error('แผนกนี้ยังไม่ได้เชื่อม Google Sheet');
  return SpreadsheetApp.openById(id);
}

// ลิงก์เปิด Google Sheet ของฝ่าย (ผู้ใช้ขอ 27/11/69: ทุกฝ่ายมีลิงก์เหมือนกัน) — แสดงในเมนูด้านซ้าย
// บัญชี: ชีตหลัก + CP Ram + ค่าใช้จ่าย (ถ้าเชื่อมไว้) · ต้นทุน: ชีตที่เก็บต้นทุนจริง (COST หรือ RD) · ผู้บริหาร: ไม่มี
function deptSheetLinks_(dept) {
  var url = function (id) { return 'https://docs.google.com/spreadsheets/d/' + id + '/edit'; }, out = [];
  if (dept.exec) return out;
  if (dept.key === 'IT') return typeof IT_MASTER_SHEET_ID_ !== 'undefined' ? [{ label: 'Master Data Sales', url: url(IT_MASTER_SHEET_ID_) }] : out;
  if (dept.key === 'SALES') return typeof salesSheetLinks_ === 'function' ? salesSheetLinks_() : out;
  var key = dept.key === 'COST' && typeof costHome_ === 'function' ? costHome_().key : dept.key, id = deptConfig_(key).sheetId;
  if (id) out.push({ label: dept.key === 'ACC' ? 'ชีตหลัก (ออเดอร์ 7-11 / ต่างประเทศ)' : 'Google Sheet ของฝ่าย', url: url(id) });
  if (dept.key === 'ACC' && id) {
    try { var ss = accReadBook_(dept); accRegister_();
      var cp = cpSheetId_(ss); if (cp) out.push({ label: 'ตารางส่งสินค้า CP Ram', url: url(cp) });
      var ap = apSheetId_(ss); if (ap) out.push({ label: 'ค่าใช้จ่าย (จ่าย)', url: url(ap) });
    } catch (e) {}
  }
  return out;
}
function sheetStatus_(dept) {
  if (!deptConfig_(dept.key).sheetId) return { connected: false, message: 'ยังไม่ได้เชื่อม Google Sheet' };
  try {
    var ss = openDeptSpreadsheet_(dept);
    return { connected: true, title: ss.getName(), tabs: ss.getSheets().map(function (s) { return s.getName(); }) };
  } catch (e) {
    return { connected: false, message: 'เปิดชีตไม่ได้ — ตรวจว่าแชร์ชีตให้บัญชีเจ้าของสคริปต์แล้ว' };
  }
}

function pwPropKey_(deptKey) { return 'PW_' + deptKey; }

function hashPassword_(password, salt) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + password, Utilities.Charset.UTF_8);
  for (var i = 1; i < HASH_ROUNDS_; i++) {
    bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes.concat(Utilities.newBlob(salt).getBytes()));
  }
  return Utilities.base64Encode(bytes);
}

function verifyPassword_(password, stored) {
  var parts = String(stored).split('$');
  if (parts.length !== 2) return false;
  var a = hashPassword_(password, parts[0]), b = parts[1];
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
