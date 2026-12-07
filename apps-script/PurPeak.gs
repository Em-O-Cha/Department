// ==================== ดึงใบสั่งซื้อ (PO) จาก PEAK เข้าหน้า "เอกสาร PO" ของฝ่ายจัดซื้อ ====================
// ผู้ใช้ขอ 7/12/69: เขียนโค้ดรอไว้ก่อน แล้วค่อยใส่รหัสทีหลัง (ConnectId / ConnectKey / User Token จาก PEAK)
// รหัสเก็บใน Script Property PUR_PEAK (JSON) · ไม่ส่งค่ากลับหน้าเว็บ (บอกแค่ว่าใส่แล้วหรือยัง) · ห้ามเขียนลง git
// API (ตามคู่มือ PEAK): ทุกคำขอมี Time-Stamp (yyyyMMddHHmmss UTC) + Time-Signature = HMAC-SHA1(Time-Stamp, connectId)
//   ขอ Client Token: POST /api/v1/ClientToken  body {peakClientToken: {connectId, password: ConnectKey}} (ใช้ได้ 24 ชม. → จำไว้ 20 ชม.)
//   รายการ PO: GET /api/v1/PurchaseOrders/list?dateStart&dateEnd (yyyyMMdd)&status=0&limit (≤100)&page · รายละเอียด 1 ใบ: GET /api/v1/PurchaseOrders?code= / ?id= · ผู้ติดต่อ: GET /api/v1/contacts?id=  (ยังไม่เห็นคู่มือส่วนนี้ → อ่านแบบยืดหยุ่น)
// PEAK จำกัด 10 ครั้ง/นาที → จำผู้ติดต่อไว้ (PUR_PEAK_CONTACTS) และจำผู้ขายที่จับคู่แล้ว (PUR_PEAK_VMAP) เพื่อไม่ต้องถามซ้ำ
var PEAK_BASE_ = 'https://api.peakaccount.com/api/v1/';
var PEAK_TOKEN_PATH_ = 'ClientToken';   // ตามคู่มือ "Create Client Token" (ผู้ใช้ส่งมา 7/12/69)
var PEAK_LIMIT_ = 100;

function peakProps_() { return PropertiesService.getScriptProperties(); }
function peakJsonProp_(k) { try { return JSON.parse(peakProps_().getProperty(k) || '{}') || {}; } catch (e) { return {}; } }
function peakCfg_() { return peakJsonProp_('PUR_PEAK'); }
function peakReady_(c) { return !!(c.connectId && c.connectKey && c.userToken); }
function peakTs_() { return Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHHmmss'); }
function peakSig_(ts, key) {
  return Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_1, ts, key, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
// หา key ใด ๆ ในผลตอบกลับ (ไม่สนตัวพิมพ์เล็ก-ใหญ่) เช่น PeakPurchaseOrders / peakPurchaseOrders
function peakKey_(o, name) {
  if (!o || typeof o !== 'object') return undefined;
  var low = String(name).toLowerCase(), ks = Object.keys(o);
  for (var i = 0; i < ks.length; i++) if (ks[i].toLowerCase() === low) return o[ks[i]];
  return undefined;
}
function peakFind_(o, test, depth) {
  if (!o || typeof o !== 'object' || (depth || 0) > 6) return undefined;
  var ks = Object.keys(o);
  for (var i = 0; i < ks.length; i++) { if (test(ks[i], o[ks[i]])) return o[ks[i]]; }
  for (var j = 0; j < ks.length; j++) { var r = peakFind_(o[ks[j]], test, (depth || 0) + 1); if (r !== undefined) return r; }
  return undefined;
}
function peakErr_(code, text) {
  if (code === 429) return 'PEAK จำกัดการเรียกข้อมูล 10 ครั้งต่อนาที — รอ 1 นาทีแล้วลองใหม่';
  if (code === 401 || code === 403) return 'PEAK ไม่ยอมรับรหัสเชื่อมต่อ (' + code + ') — ตรวจ ConnectId / ConnectKey / User Token ในหน้าตั้งค่าเชื่อมต่อ PEAK';
  var d = '';
  try { var j = JSON.parse(text); d = peakFind_(j, function (k, v) { return /^resdesc$|^message$/i.test(k) && typeof v === 'string' && v; }) || ''; } catch (e) {}
  return 'PEAK ตอบกลับไม่สำเร็จ (' + code + ')' + (d ? ': ' + String(d).slice(0, 200) : '');
}

// ---------- Client Token (ใช้ได้ 24 ชม.) ----------
function peakClientToken_(c, force) {
  var p = peakProps_(), saved = peakJsonProp_('PUR_PEAK_CT'), sig = peakTokSig_(c);
  if (!force && saved.t && saved.sig === sig && saved.exp > Date.now()) return saved.t;
  var ts = peakTs_();
  var res = UrlFetchApp.fetch(PEAK_BASE_ + PEAK_TOKEN_PATH_, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'Time-Stamp': ts, 'Time-Signature': peakSig_(ts, c.connectId) },
    payload: JSON.stringify({ peakClientToken: { connectId: c.connectId, password: c.connectKey } })
  });
  var code = res.getResponseCode(), text = res.getContentText();
  if (code !== 200) throw new Error(peakErr_(code, text));
  var j = {}; try { j = JSON.parse(text); } catch (e) {}
  var t = peakFind_(j, function (k, v) { return /token/i.test(k) && typeof v === 'string' && v.length > 10; });
  var rc = String(peakFind_(j, function (k) { return /^rescode$/i.test(k); }) || '200');
  if (!t || rc !== '200') throw new Error('ขอ Client Token จาก PEAK ไม่สำเร็จ' + (rc !== '200' ? ' (' + rc + ')' : '') + ' — ตรวจ ConnectId / ConnectKey');
  p.setProperty('PUR_PEAK_CT', JSON.stringify({ t: t, sig: sig, exp: Date.now() + 20 * 3600 * 1000 }));
  return t;
}
function peakTokSig_(c) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, c.connectId + '|' + c.connectKey, Utilities.Charset.UTF_8));
}
function peakHeaders_(c, ct) {
  var ts = peakTs_();
  return { 'Time-Stamp': ts, 'Time-Signature': peakSig_(ts, c.connectId), 'User-Token': c.userToken, 'Client-Token': ct, accept: 'application/json' };
}
function peakQs_(params) {
  return Object.keys(params || {}).filter(function (k) { return params[k] !== '' && params[k] != null; })
    .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
}
// GET แล้วคืน JSON · Client Token หมดอายุ → ขอใหม่ 1 ครั้ง
function peakGet_(c, path, params) {
  var url = PEAK_BASE_ + path + (params ? '?' + peakQs_(params) : '');
  for (var round = 0; round < 2; round++) {
    var res = UrlFetchApp.fetch(url, { method: 'get', muteHttpExceptions: true, headers: peakHeaders_(c, peakClientToken_(c, round > 0)) });
    var code = res.getResponseCode(), text = res.getContentText();
    if (code === 401 && round === 0) continue;
    if (code !== 200) throw new Error(peakErr_(code, text));
    var j; try { j = JSON.parse(text); } catch (e) { throw new Error('PEAK ส่งข้อมูลกลับมาในรูปแบบที่อ่านไม่ได้'); }
    var rc = String(peakFind_(j, function (k) { return /^rescode$/i.test(k); }) || '200');
    if (rc === '401' && round === 0) continue;
    if (rc !== '200') throw new Error(peakErr_(Number(rc) || rc, text));
    return j;
  }
  throw new Error('PEAK ไม่ยอมรับรหัสเชื่อมต่อ — ตรวจ ConnectId / ConnectKey / User Token');
}
function peakNeed_() {
  var c = peakCfg_();
  if (!peakReady_(c)) throw new Error('ยังไม่ได้ใส่รหัสเชื่อมต่อ PEAK — กด "ตั้งค่าเชื่อมต่อ PEAK" แล้วใส่ ConnectId, ConnectKey และ User Token');
  return c;
}

// ---------- ตั้งค่า ----------
function purPeakInfo(token) {
  requirePur_(token);
  var c = peakCfg_(), last = peakJsonProp_('PUR_PEAK_LAST');
  return { ok: true, set: { connectId: !!c.connectId, connectKey: !!c.connectKey, userToken: !!c.userToken, appCode: !!c.appCode }, ready: peakReady_(c), savedAt: c.at || '', last: last };
}
// ช่องที่เว้นว่าง = ใช้ค่าเดิม · clear = ลบรหัสทั้งหมด
function purPeakSave(token, v) {
  var dept = requirePur_(token);
  v = v || {};
  var p = peakProps_(), c = peakCfg_();
  if (v.clear) {
    p.deleteProperty('PUR_PEAK'); p.deleteProperty('PUR_PEAK_CT');
    purLogWrite_(purBook_(dept), 'ลบรหัสเชื่อมต่อ PEAK', 'PEAK', '', '');
    return { ok: true };
  }
  var clean = function (s) { return String(s == null ? '' : s).replace(/\s+/g, '').slice(0, 500); };
  var changed = [];
  [['connectId', 'ConnectId'], ['connectKey', 'ConnectKey'], ['userToken', 'User Token'], ['appCode', 'ApplicationCode']].forEach(function (k) {
    var s = clean(v[k[0]]); if (s && s !== c[k[0]]) { c[k[0]] = s; changed.push(k[1]); }
  });
  if (!changed.length) return { ok: false, error: 'ยังไม่ได้ใส่รหัสใหม่' };
  c.at = purNow_();
  p.setProperty('PUR_PEAK', JSON.stringify(c));
  p.deleteProperty('PUR_PEAK_CT');
  purLogWrite_(purBook_(dept), 'ตั้งค่าเชื่อมต่อ PEAK', 'PEAK', '', 'เปลี่ยน ' + changed.join(', '));
  return { ok: true, ready: peakReady_(c), changed: changed };
}
function purPeakTest(token) {
  requirePur_(token);
  try {
    var c = peakNeed_(), j = peakGet_(c, 'PurchaseOrders/list', { status: 0, page: 1, limit: 1 });   // ค่าเริ่มต้น = ใบของปีนี้
    var root = peakKey_(j, 'PeakPurchaseOrders') || {}, list = peakKey_(root, 'purchaseOrders') || [];
    var total = peakKey_(root, 'totalPurchaseOrder');
    return { ok: true, total: total == null ? '' : total, sample: list[0] ? list[0].code : '' };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
}

// ---------- รายการ PO ใน PEAK ----------
function peakIso_(s) {
  s = String(s || '');
  var m = s.match(/^(\d{4})(\d{2})(\d{2})/) || s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? m[1] + '-' + m[2] + '-' + m[3] : '';
}
function peakDisc_(d, gross) {
  var s = String(d == null ? '' : d).trim(); if (!s) return 0;
  var n = parseFloat(s.replace(/[,%]/g, '')); if (!isFinite(n)) return 0;
  return /%/.test(s) ? gross * n / 100 : n;
}
// 1 ใบ PO → รูปแบบที่หน้าเว็บใช้ · ราคา/หน่วย = หลังหักส่วนลด ก่อน VAT (ตรงกับระบบ PO ที่มีอยู่)
function peakPoOut_(o) {
  var items = [];
  (peakKey_(o, 'products') || []).forEach(function (x) {
    if (Number(x.isDescription) === 1) return;
    var q = Number(x.quantity) || 0, pr = Number(x.price) || 0, gross = q * pr, amt = gross - peakDisc_(x.discount, gross);
    if (!q && !String(x.description || '').trim()) return;
    items.push({ name: String(x.description || '').split(/\r?\n/)[0].trim(), code: String(x.productCode || ''), qty: q, price: pr, amount: Math.round(amt * 100) / 100, vatType: Number(x.vatType) || 0 });
  });
  var pre = Number(peakKey_(o, 'preTaxAmount')) || 0, sum = items.reduce(function (s, x) { return s + x.amount; }, 0);
  // ราคารวม VAT (vatType 2) → ถอด VAT ออกให้เป็นราคาก่อน VAT เมื่อยอดไม่ตรง
  if (pre && Math.abs(sum - pre) > 0.05 && items.some(function (x) { return x.vatType === 2; })) {
    items.forEach(function (x) { if (x.vatType === 2) x.amount = Math.round(x.amount * 100 / 107 * 100) / 100; });
  }
  items.forEach(function (x) { x.price = x.qty ? Math.round(x.amount / x.qty * 10000) / 10000 : x.price; delete x.vatType; });
  return {
    id: String(o.id || ''), code: String(o.code || ''), issuedDate: peakIso_(o.issuedDate), dueDate: peakIso_(o.dueDate),
    contactId: String(o.contactId || ''), contactCode: String(o.contactCode || ''), reference: String(o.reference || ''),
    status: String(o.status || ''), isVoid: Number(o.isVoid) === 1, remark: String(o.remark || '').slice(0, 300),
    preTax: pre, vat: Number(peakKey_(o, 'vatAmount')) || 0, net: Number(peakKey_(o, 'netAmount')) || 0,
    hasPdf: !!(o.documentLink || o.onlineViewLink), items: items
  };
}
// ผู้ติดต่อ: จำไว้ถาวร (ชื่อ / เลขภาษี / ที่อยู่) · ถามจาก PEAK ได้ไม่เกิน max ราย/ครั้ง (PEAK จำกัด 10 ครั้ง/นาที)
function peakContacts_(c, ids, max) {
  var map = peakJsonProp_('PUR_PEAK_CONTACTS'), asked = 0, changed = false, err = '';
  ids.forEach(function (id) {
    if (!id || map[id] || asked >= max || err) return;
    asked++;
    try {
      var j = peakGet_(c, 'Contacts', { id: id });   // คู่มือ "Get Contact": PeakContacts.contacts[] {id, name, code, taxNumber, branchCode, address, subDistrict, district, province, postCode, contact…}
      var o = peakFind_(j, function (k, v) { return v && typeof v === 'object' && !Array.isArray(v) && String(v.id || '') === id; });
      if (!o) { var arr = peakFind_(j, function (k, v) { return /contacts?$/i.test(k) && Array.isArray(v) && v.length; }); o = arr && arr[0]; }
      if (!o) return;
      var nm = o.name || o.contactName || [o.firstName, o.lastName].filter(String).join(' ') || o.companyName || '';
      var addr = [o.address, o.subDistrict, o.district, o.province, o.postCode].filter(function (s) { return s && typeof s === 'string'; }).join(' ');
      map[id] = { name: String(nm).slice(0, 200), tax: String(o.taxNumber || o.taxId || o.taxID || '').replace(/\D/g, '').slice(0, 13), branch: String(o.branchCode || o.branch || ''), addr: String(addr || '').slice(0, 400), code: String(o.code || o.contactCode || '') };
      changed = true;
    } catch (e) { err = String(e.message || e); }
  });
  if (changed) {
    var keys = Object.keys(map); if (keys.length > 400) keys.slice(0, keys.length - 400).forEach(function (k) { delete map[k]; });
    try { peakProps_().setProperty('PUR_PEAK_CONTACTS', JSON.stringify(map)); } catch (e) {}
  }
  return { map: map, err: err };
}
// รายการ PO ตามช่วงวันที่: GET /PurchaseOrders/list?dateStart=yyyyMMdd&dateEnd=&status=0&limit=100&page=
// (รายการแบบย่อ: เลขที่ วันที่ ผู้ติดต่อ ยอดรวม ลิงก์ไฟล์ — รายการสินค้าดึงตอนนำเข้าทีละใบด้วย purPeakGet)
function peakYmd_(iso) { return String(iso || '').replace(/-/g, ''); }
function peakCache_(list) {
  var raw = {};
  list.forEach(function (o) { var k = o.id || o.code; if (k) raw['PEAKPO_' + k] = JSON.stringify({ code: o.code, doc: o.documentLink || '', view: o.onlineViewLink || '' }); });
  try { if (Object.keys(raw).length) CacheService.getScriptCache().putAll(raw, 3600); } catch (e) {}
}
function purPeakList(token, opt) {
  var dept = requirePur_(token);
  opt = opt && typeof opt === 'object' ? opt : {};
  try {
    var c = peakNeed_(), today = purToday_();
    var to = purDate_(opt.to) || today, from = purDate_(opt.from) || Utilities.formatDate(new Date(Date.now() - 90 * 864e5), PUR_TZ_, 'yyyy-MM-dd');
    if (from > to) return { ok: false, error: 'วันที่เริ่มต้องไม่หลังวันที่สิ้นสุด' };
    var pg = Math.max(1, parseInt(opt.page, 10) || 1);
    var j = peakGet_(c, 'PurchaseOrders/list', { dateStart: peakYmd_(from), dateEnd: peakYmd_(to), status: 0, limit: PEAK_LIMIT_, page: pg });
    var root = peakKey_(j, 'PeakPurchaseOrders') || {}, raw = peakKey_(root, 'purchaseOrders') || [], total = Number(peakKey_(root, 'totalPurchaseOrder')) || 0;
    peakCache_(raw);
    var pos = raw.map(peakPoOut_).filter(function (p) { return p.code; });
    pos.sort(function (a, b) { return b.issuedDate.localeCompare(a.issuedDate) || b.code.localeCompare(a.code); });
    var vmap = peakJsonProp_('PUR_PEAK_VMAP');
    var need = []; pos.forEach(function (p) { if (p.contactId && !vmap[p.contactCode || p.contactId] && need.indexOf(p.contactId) < 0) need.push(p.contactId); });
    var ct = peakContacts_(c, need, 5);
    var ss = purReadBook_(dept), byNo = {}, vendors = {};
    purRead_(ss, 'docs').forEach(function (d) { if (d.type === 'PO') byNo[d.docNo] = d.id; });
    purRead_(ss, 'vendors').forEach(function (v) { vendors[v.id] = v.name; });
    pos.forEach(function (p) {
      var vid = vmap[p.contactCode || p.contactId], ci = ct.map[p.contactId] || {};
      p.vendorId = vid && vendors[vid] ? vid : ''; p.vendorKnown = p.vendorId ? vendors[vid] : '';
      p.vendorName = ci.name || ''; p.vendorTax = ci.tax || ''; p.vendorAddr = ci.addr || '';
      p.inSystem = byNo[p.code] || '';
    });
    peakProps_().setProperty('PUR_PEAK_LAST', JSON.stringify({ at: purNow_(), n: total || pos.length }));
    return { ok: true, list: pos, page: pg, pages: total ? Math.max(1, Math.ceil(total / PEAK_LIMIT_)) : (raw.length >= PEAK_LIMIT_ ? pg + 1 : pg), total: total, from: from, to: to, contactErr: ct.err };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
}
// รายละเอียด 1 ใบ (รายการสินค้า) จากเลขที่ หรือ id · PEAK จำกัด 10 ครั้ง/นาที → busy: true ให้หน้าเว็บรอแล้วลองใหม่
function purPeakGet(token, code, id) {
  requirePur_(token);
  try {
    var c = peakNeed_(), j = peakGet_(c, 'PurchaseOrders', id ? { id: id } : { code: code });
    var root = peakKey_(j, 'PeakPurchaseOrders') || {}, raw = peakKey_(root, 'purchaseOrders') || [];
    var o = raw.filter(function (x) { return !code || String(x.code) === String(code); })[0] || raw[0];
    if (!o) return { ok: false, error: 'ไม่พบใบ ' + (code || id) + ' ใน PEAK' };
    peakCache_([o]);
    if (code && o.code !== code) peakCache_([{ code: code, documentLink: o.documentLink, onlineViewLink: o.onlineViewLink }]);
    var p = peakPoOut_(o);
    if (p.contactId && !p.vendorName) { var ct = peakContacts_(c, [p.contactId], 1), ci = ct.map[p.contactId] || {}; p.vendorName = ci.name || ''; p.vendorTax = ci.tax || ''; p.vendorAddr = ci.addr || ''; }
    return { ok: true, po: p };
  } catch (e) { var m = String(e.message || e); return { ok: false, busy: /10 ครั้งต่อนาที/.test(m), error: m }; }
}
// ไฟล์ PDF ของใบ PO จาก PEAK (ลิงก์ documentLink) → base64 ให้หน้าเว็บแนบเข้าใบ PO (เหมือนอัปโหลดเอง)
function purPeakPdf(token, peakKey) {
  requirePur_(token);
  try {
    var hit = CacheService.getScriptCache().get('PEAKPO_' + peakKey), o = hit ? JSON.parse(hit) : null;
    if (!o) {
      var c = peakNeed_(), j = peakGet_(c, 'PurchaseOrders', /^[0-9a-f-]{30,}$/i.test(peakKey) ? { id: peakKey } : { code: peakKey }), r = peakKey_(j, 'PeakPurchaseOrders') || {}, x = (peakKey_(r, 'purchaseOrders') || [])[0];
      if (!x) return { ok: false, error: 'ไม่พบใบนี้ใน PEAK' };
      o = { code: x.code, doc: x.documentLink || '', view: x.onlineViewLink || '' };
    }
    var links = [o.doc, o.view].filter(String);
    for (var i = 0; i < links.length; i++) {
      try {
        var res = UrlFetchApp.fetch(links[i], { muteHttpExceptions: true, followRedirects: true });
        var b = res.getBlob(), bytes = b.getBytes(), head = bytes.slice(0, 5).map(function (n) { return String.fromCharCode(n & 255); }).join('');
        if (res.getResponseCode() === 200 && head === '%PDF-' && bytes.length < 14 * 1024 * 1024) return { ok: true, name: String(o.code || 'PO').replace(/[\\\/:*?"<>|]/g, '_') + '.pdf', b64: Utilities.base64Encode(bytes) };
      } catch (e) {}
    }
    return { ok: false, error: 'ดาวน์โหลดไฟล์ PDF จาก PEAK ไม่ได้', link: o.view || o.doc || '' };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
}
// จำว่า ผู้ติดต่อใน PEAK = ผู้ขายรายไหนในระบบ (ครั้งหน้าไม่ต้องเลือกซ้ำ)
function purPeakSetVendor(token, contactKey, vendorId) {
  requirePur_(token);
  contactKey = String(contactKey || '').slice(0, 80); vendorId = String(vendorId || '').slice(0, 40);
  if (!contactKey || !vendorId) return { ok: false, error: 'ข้อมูลไม่ครบ' };
  var m = peakJsonProp_('PUR_PEAK_VMAP'); m[contactKey] = vendorId;
  var keys = Object.keys(m); if (keys.length > 600) keys.slice(0, keys.length - 600).forEach(function (k) { delete m[k]; });
  peakProps_().setProperty('PUR_PEAK_VMAP', JSON.stringify(m));
  return { ok: true };
}
