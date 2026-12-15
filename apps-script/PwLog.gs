// ==================== ประวัติการเปลี่ยนรหัสผ่าน (ผู้ใช้ขอ 15/12/69: เก็บว่าใครเปลี่ยน เวลาไหน) ====================
// เก็บใน Script Property PW_LOG = [{t, k, h, b, d}] ใหม่สุดก่อน (ไม่มีรหัสผ่าน / ค่าแฮช)
//   t = เวลา (ms) · k = การ์ด (key หรือ __ADMIN__) · h = วิธี · b = ชื่อที่ผู้เปลี่ยนกรอก · d = เครื่อง (จากหน้าเว็บ)
// วิธี: change = เปลี่ยนเอง (ใส่รหัสเดิม) · code = ตั้งด้วยรหัสตั้งค่า · email = ผู้ดูแลตั้งด้วยรหัสทางอีเมล
//       issue = ผู้ดูแลออกรหัสตั้งค่า · cancel = ผู้ดูแลยกเลิกรหัสตั้งค่า · lock = ใส่รหัสผิดจนถูกล็อก · unlock = ผู้ดูแลปลดล็อก
var PW_LOG_KEY_ = 'PW_LOG';

function pwClean_(s, n) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
}
function pwLogRead_() {
  try { var v = JSON.parse(props_().getProperty(PW_LOG_KEY_) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
}
function pwLog_(key, how, by, dev) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(5000); } catch (e) {}
  try {
    var list = pwLogRead_();
    var e = { t: Date.now(), k: String(key || ''), h: how };
    var b = pwClean_(by, 40), d = pwClean_(dev, 50);
    if (b) e.b = b;
    if (d) e.d = d;
    list.unshift(e);
    var s = JSON.stringify(list);
    while (s.length > 8600 && list.length > 1) { list.pop(); s = JSON.stringify(list); }   // ค่าเดียวใน Script Properties ≤ 9 KB
    props_().setProperty(PW_LOG_KEY_, s);
    if (!props_().getProperty('PW_LOG_SINCE')) props_().setProperty('PW_LOG_SINCE', String(e.t));
  } catch (err) {
  } finally { try { lock.releaseLock(); } catch (e2) {} }
}
// ล่าสุดของการ์ดนี้ที่เป็นการตั้งรหัสจริง (change / code / email)
function pwLastSet_(list, key) {
  for (var i = 0; i < list.length; i++) if (list[i].k === key && /^(change|code|email)$/.test(list[i].h)) return list[i];
  return null;
}

// หน้าแอดมิน: ประวัติทั้งหมด + เวลาตั้งรหัสล่าสุดของทุกการ์ด (รวมครั้งก่อนเริ่มเก็บประวัติ ซึ่งไม่มีชื่อ)
function adminPwLog(token) {
  requireAdmin_(token);
  var p = props_(), cards = activeDepartments_().map(function (d) {
    return { key: d.key, name: d.name, color: d.color, setAt: Number(p.getProperty('PWV_' + d.key) || 0) || 0 };
  });
  cards.push({ key: ADMIN_KEY_, name: 'ผู้ดูแลระบบ', color: '#475569', setAt: Number(p.getProperty('PWV_' + ADMIN_KEY_) || 0) || 0 });
  return { ok: true, log: pwLogRead_(), cards: cards, since: Number(p.getProperty('PW_LOG_SINCE') || 0) || 0 };
}
