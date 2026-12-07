// รูปของฝ่ายความปลอดภัย ส่งผ่านเซิร์ฟเวอร์ (ผู้ใช้แจ้ง 7/12/69: รายงาน FM-SHE-01-05 ไม่ขึ้นรูป —
// ไฟล์ใน Drive ไม่ได้เปิดลิงก์สาธารณะแล้ว ลิงก์ drive.google.com/thumbnail จึงเปิดไม่ได้)
// หน้าเว็บเรียกเมื่อรูปโหลดไม่ขึ้น · ส่งเฉพาะรูปที่อยู่ในข้อมูลของฝ่ายความปลอดภัย · ฝ่ายความปลอดภัย หรือ ผู้บริหาร
var SHE_IMG_MAX_ = 16;
function shePhotos(token, ids, w) {
  var me = requireDept_(token), dept = me;
  if (me.exec) dept = findDept_('SHE');
  else if (DEPT_MODULES_[me.key] !== 'safety') throw new Error('แผนกนี้ไม่มีระบบความปลอดภัย');
  if (!dept) return { ok: false, error: 'ไม่พบฝ่ายความปลอดภัย' };
  w = Math.max(160, Math.min(1000, Math.round(Number(w) || 500)));
  var list = (Array.isArray(ids) ? ids : []).map(String).filter(function (x, i, a) { return /^[\w-]{20,100}$/.test(x) && a.indexOf(x) === i; }).slice(0, SHE_IMG_MAX_);
  var out = {};
  if (!list.length) return { ok: true, photos: out };
  var cache = CacheService.getScriptCache(), ck = function (id) { return 'SHP_' + id + '_' + w; };
  var hit = {}; try { hit = cache.getAll(list.map(ck)) || {}; } catch (e) {}
  var need = list.filter(function (id) { if (hit[ck(id)]) { out[id] = hit[ck(id)]; return false; } return true; });
  if (!need.length) return { ok: true, photos: out };
  var known = sheKnownImgs_(dept);
  need = need.filter(function (id) { if (known.indexOf('"' + id + '"') < 0) { out[id] = ''; return false; } return true; });
  var got = sheThumbs_(need, w);
  need.forEach(function (id) {
    var b = got[id];
    if (!b) { try { var f = DriveApp.getFileById(id); b = f.getSize() <= 700000 ? f.getBlob() : f.getThumbnail(); } catch (e) { b = null; } }
    var d = b ? 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()) : '';
    out[id] = d;
    if (d && d.length < 95000) { try { cache.put(ck(id), d, 21600); } catch (e) {} }
  });
  return { ok: true, photos: out };
}
// ภาพย่อขนาดที่ขอ จาก Drive API (thumbnailLink) — ได้ไม่ครบก็ไม่เป็นไร ส่วนที่เหลือใช้ไฟล์จริง
function sheThumbs_(ids, w) {
  var out = {};
  if (!ids.length) return out;
  try {
    var H = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
    var meta = UrlFetchApp.fetchAll(ids.map(function (id) { return { url: 'https://www.googleapis.com/drive/v3/files/' + id + '?fields=thumbnailLink&supportsAllDrives=true', headers: H, muteHttpExceptions: true }; }));
    var reqs = [];
    ids.forEach(function (id, i) {
      var link = '';
      try { link = meta[i].getResponseCode() === 200 ? String(JSON.parse(meta[i].getContentText()).thumbnailLink || '') : ''; } catch (e) {}
      if (link) reqs.push({ id: id, url: link.replace(/=s\d+[^/=]*$/, '') + '=w' + w });
    });
    if (!reqs.length) return out;
    var res = UrlFetchApp.fetchAll(reqs.map(function (x) { return { url: x.url, headers: H, muteHttpExceptions: true }; }));
    reqs.forEach(function (x, k) {
      var r = res[k], b = r.getResponseCode() === 200 ? r.getBlob() : null;
      if (b && /^image\//.test(String(b.getContentType() || '')) && b.getBytes().length > 200) out[x.id] = b;
    });
  } catch (e) {}
  return out;
}
// รหัสไฟล์รูปทั้งหมดในข้อมูลฝ่ายความปลอดภัย (ข้อบกพร่อง / อุบัติเหตุ / สิ่งผิดปกติ / ผลตรวจ / ตรวจประจำเดือน)
function sheKnownImgs_(dept) {
  var ss = sheReadBook_(dept), s = '';
  [['she_findings', ['beforeFiles', 'afterFiles']], ['she_incidents', ['files']], ['she_abnormal', ['files']], ['she_checks', ['files']], ['she_monthly', ['rows']]].forEach(function (t) {
    try { purRead_(ss, t[0]).forEach(function (r) { t[1].forEach(function (c) { s += String(r[c] || ''); }); }); } catch (e) {}
  });
  return s;
}
