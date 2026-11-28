// ==================== แปลข้อความเป็นภาษาอังกฤษ (โหมด EN) ====================
// ผู้ใช้ขอ 28/11/69: "Dashboard ผู้บริหาร ต้องแปลงเป็นภาษาอังกฤษให้หมด" — ข้อความที่ไม่มีในคำแปลของหน้าเว็บ (i18n.js)
// เช่น ชื่อสินค้า ปัญหาที่พิมพ์ไว้ หน้าเว็บส่งมาแปลด้วย Google Translate ของ Apps Script (LanguageApp ไม่ต้องขอสิทธิ์เพิ่ม)
// · ต้องมีตั๋วเข้าระบบ · ครั้งละไม่เกิน 60 ข้อความ ข้อความละไม่เกิน 300 ตัวอักษร · จำผลไว้ 6 ชม. (CacheService)
function deptTranslate(token, texts) {
  requireDept_(token);
  var list = (Array.isArray(texts) ? texts : []).slice(0, 60).map(function (t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, 300); });
  var cache = CacheService.getScriptCache(), out = {}, keys = {}, need = [];
  list.forEach(function (t) { if (t && /[฀-๿]/.test(t)) keys[t] = 'TR1_' + trMd5_(t); });
  var hit = {}; try { hit = cache.getAll(Object.keys(keys).map(function (t) { return keys[t]; })) || {}; } catch (e) {}
  Object.keys(keys).forEach(function (t) { if (hit[keys[t]] != null) out[t] = hit[keys[t]]; else need.push(t); });
  var put = {};
  for (var i = 0; i < need.length; i += 25) {
    var part = need.slice(i, i + 25), res = null;
    try {   // หลายข้อความในครั้งเดียว (แยกบรรทัด) · ถ้าจำนวนบรรทัดไม่ตรง แปลทีละข้อความ
      var lines = LanguageApp.translate(part.join('\n'), 'th', 'en').split('\n').map(function (s) { return s.trim(); });
      if (lines.length === part.length) res = lines;
    } catch (e) {}
    if (!res) res = part.map(function (t) { try { return LanguageApp.translate(t, 'th', 'en'); } catch (e) { return ''; } });
    part.forEach(function (t, k) { var v = String(res[k] || '').trim(); if (v) { out[t] = v; put[keys[t]] = v; } });
  }
  try { if (Object.keys(put).length) cache.putAll(put, 21600); } catch (e) {}
  return { ok: true, tr: out };
}
function trMd5_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
