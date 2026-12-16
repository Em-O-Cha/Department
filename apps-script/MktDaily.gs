// ==================== ฝ่ายการตลาด: Trend ยอดขายรายวัน (ผู้ใช้ขอ 16/12/69) ====================
// หน้าเว็บ marketing.js หน้า mk_trend: นำเข้าไฟล์ PEAK "สรุปยอดขายรายวันตามสินค้า/บริการ" (หน้าเว็บอ่านไฟล์เอง)
// → กราฟเส้นรายวัน เลือกช่วงวันที่ + แถบ Campaign พร้อมชื่อ → ดูยอดขายก่อน / ระหว่าง / หลังจบ Campaign
// ตาราง mkt_daily / mkt_tcamps อยู่ใน MKT_TABLES_ (Mkt.gs)

function mktDailyLoad(token) {
  var dept = requireMkt_(token), ss = mktReadBook_(dept), prods = [], pix = {};
  var days = purRead_(ss, 'mkt_daily').map(function (r) {
    var it = {}, v = {};
    try { it = JSON.parse(r.items || '{}') || {}; } catch (e) { it = {}; }
    Object.keys(it).forEach(function (n) {
      if (!(n in pix)) { pix[n] = prods.length; prods.push(n); }
      v[pix[n]] = Number(it[n]) || 0;
    });
    return { date: purDate_(r.date), total: Number(r.total) || 0, v: v, file: String(r.file || '') };
  }).filter(function (x) { return x.date; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  var camps = purRead_(ss, 'mkt_tcamps').map(mktOut_).filter(function (c) { return c.startDate && c.endDate; }).map(mktTcProd_);
  return { ok: true, today: purToday_(), products: prods, days: days, camps: camps };
}

// data = { file, days: [{date, items: {ชื่อสินค้า: ยอดขาย}}] } — วันที่ซ้ำกับที่มีอยู่ = แทนที่
function mktImportDaily(token, data) {
  var dept = requireMkt_(token);
  data = data || {};
  var file = purClean_(data.file, 150), now = purNow_(), clean = [], seen = {};
  (Array.isArray(data.days) ? data.days.slice(0, 3700) : []).forEach(function (d) {
    d = d || {};
    var date = purDate_(d.date); if (!date || seen[date]) return;
    seen[date] = 1;
    var it = {}, tot = 0, n = 0;
    Object.keys(d.items || {}).slice(0, 400).forEach(function (k) {
      var name = purClean_(k, 150), a = mktNum_(d.items[k]);
      if (!name || a === '' || !a) return;
      it[name] = (it[name] || 0) + a; tot += a; n++;
    });
    clean.push({ id: 'MD' + date.replace(/-/g, ''), date: date, total: Math.round(tot * 100) / 100, items: n ? JSON.stringify(it) : '', file: file, importedAt: now });
  });
  if (!clean.length) return { ok: false, error: 'ไม่พบยอดขายรายวันในไฟล์' };
  return purLocked_(function () {
    var ss = mktBook_(dept), old = purRead_(ss, 'mkt_daily'), rep = 0;
    var keep = old.filter(function (x) { if (seen[purDate_(x.date)]) { rep++; return false; } return true; });
    var all = keep.concat(clean).sort(function (a, b) { return String(a.date) < String(b.date) ? -1 : 1; });
    mktRewrite_(ss, 'mkt_daily', all);
    purLogWrite_(ss, 'นำเข้ายอดขายรายวัน', 'mkt_daily', file, clean.length + ' วัน (แทนที่ ' + rep + ')');
    return { ok: true, added: clean.length - rep, replaced: rep };
  });
}
function mktDeleteDaily(token, file) {
  var dept = requireMkt_(token);
  file = purClean_(file, 150);
  return purLocked_(function () {
    var ss = mktBook_(dept), old = purRead_(ss, 'mkt_daily'), keep = old.filter(function (x) { return String(x.file || '') !== file; });
    if (keep.length === old.length) return { ok: false, error: 'ไม่พบยอดขายรายวันของไฟล์นี้' };
    mktRewrite_(ss, 'mkt_daily', keep);
    purLogWrite_(ss, 'ลบยอดขายรายวัน', 'mkt_daily', file, (old.length - keep.length) + ' วัน');
    return { ok: true, removed: old.length - keep.length };
  });
}

var MKT_TCOLORS_ = ['#7C3AED', '#EA580C', '#0D9488', '#DB2777', '#CA8A04', '#2563EB'];
function mktSaveTCamp(token, c) {
  var dept = requireMkt_(token);
  c = c || {};
  var name = purClean_(c.name, 200), st = purDate_(c.startDate), en = purDate_(c.endDate);
  var color = /^#[0-9A-Fa-f]{6}$/.test(String(c.color || '')) ? String(c.color) : '';
  if (!name) return { ok: false, error: 'ใส่ชื่อ Campaign' };
  if (!st || !en) return { ok: false, error: 'ใส่วันที่เริ่ม และวันที่สิ้นสุด' };
  if (en < st) return { ok: false, error: 'วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม' };
  return purLocked_(function () {
    var ss = mktBook_(dept), list = purRead_(ss, 'mkt_tcamps'), now = purNow_();
    var old = c.id ? list.filter(function (x) { return x.id === c.id; })[0] : null;
    if (c.id && !old) return { ok: false, error: 'ไม่พบ Campaign นี้ (อาจถูกลบไปแล้ว)' };
    var o = old || { id: purId_('MT'), createdAt: now };
    o.name = name; o.startDate = st; o.endDate = en; o.note = mktText_(c.note, 500);
    // สินค้าที่ร่วม Campaign (ผู้ใช้ขอ 16/12/69) — รายชื่อสินค้าตามไฟล์ PEAK · ว่าง = ทุกสินค้า
    var pr = Array.isArray(c.products) ? c.products.map(function (x) { return purClean_(x, 200); }).filter(String) : [];
    var seen = {}; pr = pr.filter(function (x) { if (seen[x]) return false; seen[x] = 1; return true; }).slice(0, 100);
    o.products = pr.length ? JSON.stringify(pr) : '';
    o.color = color || o.color || MKT_TCOLORS_[list.length % MKT_TCOLORS_.length];
    o.updatedAt = now;
    purWrite_(ss, 'mkt_tcamps', o);
    purLogWrite_(ss, old ? 'แก้ Campaign บนกราฟ' : 'เพิ่ม Campaign บนกราฟ', 'mkt_tcamps', o.id, name + ' · ' + st + ' – ' + en);
    var row = purRead_(ss, 'mkt_tcamps').filter(function (x) { return x.id === o.id; })[0];
    return { ok: true, camp: mktTcProd_(mktOut_(row)) };
  });
}
function mktDeleteTCamp(token, id) {
  var dept = requireMkt_(token);
  return purLocked_(function () {
    var ss = mktBook_(dept), row = purRead_(ss, 'mkt_tcamps').filter(function (x) { return x.id === id; })[0];
    if (!row) return { ok: false, error: 'ไม่พบ Campaign นี้' };
    purSheet_(ss, 'mkt_tcamps').deleteRow(row._row);
    purLogWrite_(ss, 'ลบ Campaign บนกราฟ', 'mkt_tcamps', id, row.name);
    return { ok: true };
  });
}

function mktTcProd_(c) {
  var p = [];
  try { p = c.products ? JSON.parse(c.products) : []; } catch (e) { p = []; }
  c.products = Array.isArray(p) ? p : [];
  return c;
}
