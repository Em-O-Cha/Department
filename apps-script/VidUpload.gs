// อัปโหลดวิดีโอเป็นชิ้น ๆ เข้า Google Drive (resumable upload) — ใช้กับเรื่องร้องเรียน ฝ่ายขาย / QA
// หน้าเว็บส่งชิ้นละ 8 MB (base64) → Apps Script ส่งต่อให้ Drive · ไฟล์ใหญ่ได้ถึง VUP_MAX_MB_
var VUP_CHUNK_ = 8 * 1024 * 1024;   // ต้องเป็นทวีคูณของ 256 KB
var VUP_MAX_MB_ = 300;
function vupMimeOk_(m) { return /^video\/(mp4|quicktime|webm|3gpp|3gpp2|x-m4v|mpeg|x-matroska)$/.test(String(m || '')); }
function vupStart_(folderId, name, mime, size, meta) {
  size = Math.round(Number(size) || 0);
  if (!vupMimeOk_(mime)) return { ok: false, error: 'แนบวิดีโอได้เฉพาะไฟล์ MP4 / MOV / WEBM' };
  if (size <= 0) return { ok: false, error: 'ไฟล์วิดีโอว่าง' };
  if (size > VUP_MAX_MB_ * 1048576) return { ok: false, error: 'วิดีโอใหญ่เกิน ' + VUP_MAX_MB_ + ' MB — ตัดให้สั้นลง หรือถ่ายความละเอียดต่ำลง' };
  var r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id', {
    method: 'post', contentType: 'application/json; charset=UTF-8', muteHttpExceptions: true,
    payload: JSON.stringify({ name: name, parents: [folderId], mimeType: mime }),
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': String(size) }
  });
  var h = r.getHeaders() || {}, loc = h.Location || h.location;
  if (r.getResponseCode() !== 200 || !loc) return { ok: false, error: 'เริ่มอัปโหลดวิดีโอไม่ได้ (' + r.getResponseCode() + ') ลองใหม่อีกครั้ง' };
  var up = 'V' + Utilities.getUuid().replace(/-/g, '');
  CacheService.getScriptCache().put('VUP_' + up, JSON.stringify({ url: loc, size: size, mime: mime, meta: meta || {} }), 21600);
  return { ok: true, up: up, chunk: VUP_CHUNK_ };
}
// คืน { ok, done, next, fileId, meta } · ส่งชิ้นเดิมซ้ำได้ (ระบบบอกตำแหน่งที่ถูกต้องกลับไป)
function vupChunk_(up, offset, b64) {
  var cache = CacheService.getScriptCache(), raw = /^V\w{32}$/.test(String(up || '')) ? cache.get('VUP_' + up) : null;
  if (!raw) return { ok: false, error: 'การอัปโหลดนี้หมดเวลาแล้ว เลือกไฟล์แล้วบันทึกใหม่อีกครั้ง' };
  var s = JSON.parse(raw), bytes = Utilities.base64Decode(String(b64 || '').replace(/^data:[^,]+,/, ''));
  offset = Math.round(Number(offset) || 0);
  if (!bytes.length || offset < 0 || offset + bytes.length > s.size) return { ok: false, error: 'ข้อมูลวิดีโอไม่ครบ ลองใหม่อีกครั้ง' };
  if (offset + bytes.length < s.size && bytes.length % (256 * 1024)) return { ok: false, error: 'ขนาดชิ้นไม่ถูกต้อง' };
  var r = UrlFetchApp.fetch(s.url, {
    method: 'put', contentType: s.mime, payload: bytes, muteHttpExceptions: true, followRedirects: false,
    headers: { 'Content-Range': 'bytes ' + offset + '-' + (offset + bytes.length - 1) + '/' + s.size }
  });
  var code = r.getResponseCode();
  if (code === 200 || code === 201) {
    var id = ''; try { id = JSON.parse(r.getContentText()).id; } catch (e) {}
    cache.remove('VUP_' + up);
    if (!id) return { ok: false, error: 'อัปโหลดเสร็จแต่ไม่พบไฟล์ ลองใหม่อีกครั้ง' };
    return { ok: true, done: true, fileId: id, meta: s.meta, size: s.size, mime: s.mime };
  }
  if (code === 308) {
    var h = r.getHeaders() || {}, rg = String(h.Range || h.range || ''), m = rg.match(/-(\d+)$/);
    return { ok: true, done: false, next: m ? Number(m[1]) + 1 : 0, meta: s.meta };
  }
  return { ok: false, error: 'ส่งวิดีโอไม่สำเร็จ (' + code + ') ลองใหม่อีกครั้ง' };
}
function vupShare_(fileId) { try { DriveApp.getFileById(fileId).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); return true; } catch (e) { return false; } }
