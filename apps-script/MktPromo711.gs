// ==================== ฝ่ายการตลาด: Dashboard แคมเปญจากแท็บ "Promotion 7-11" (ผู้ใช้ขอ 18/12/69) ====================
// อ่านสด ๆ จากชีต "Data base mkt." (ไอดีเดียวกับชีต KOL · MktPrivate.gs) แท็บ Promotion 7-11 — ทีมการตลาดกรอกในชีต ระบบอ่านอย่างเดียว
// 1 แถว = 1 SKU ในแคมเปญ (กลุ่ม · ชื่อรายการ · วันที่เริ่ม / สิ้นสุด · ชื่อ SKU · Redemption · KOL · Ads …)
// KOL / Ads ที่ผสานเซลล์หลายแถว หรือเป็นตัวเลขเดียวกันหลายแถว = ยอดเดียวที่ใช้ร่วมกัน → หารตามจำนวนชื่อ SKU ที่ไม่ซ้ำ
//   แล้ว SKU ที่มีหลายแถวในกลุ่มนั้นแบ่งเท่า ๆ กันในแถวของตัวเอง (ผู้ใช้เลือก 18/12/69)
// ยอดขาย = ไฟล์ยอดขายรายวัน PEAK ในหน้าเว็บ (marketing.js) ตามชื่อ SKU × ช่วงวันที่โปร
var MKP_TAB_ = /^promotion\s*7\s*-?\s*11$/i;
var MKP_COLS_ = {
  reply: /วันที่ตอบกลับ/, group: /^กลุ่ม$|^pma$/i, name: /^ชื่อรายการ|^ชื่อแคมเปญ|^campaign/i, start: /วันที่เริ่ม/, end: /วันสิ้นสุด|วันที่สิ้นสุด/,
  channel: /^ช่องทาง/, sku: /sku/i, items: /รายการสินค้า/, type: /^ประเภท/, red: /จำนวนเงิน\s*redem|^redemption$/i, normal: /ราคาปกติ/, promo: /ราคาโปร/,
  redPct: /rede?m?p?tion\s*%|redem.*%/i, perPcs: /baht\s*\/\s*pcs|บาท\s*\/\s*ชิ้น/i, kol: /^kol$/i, ads: /^ads?$|ค่าแอด|ค่าโฆษณา/i,
  media: /^สื่อ$/, mech: /mechanic|เงื่อนไข/i, note: /^หมายเหตุ/, fb: /feedback/i, sales: /^ยอดขาย/
};
function mkpDate_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v) ? '' : Utilities.formatDate(v, PUR_TZ_, 'yyyy-MM-dd');
  var s = String(v == null ? '' : v).trim(), m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (!m) return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : '';
  var y = +m[3]; if (y < 100) y += y >= 50 ? 1957 : 2000; if (y > 2400) y -= 543;
  return y + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
}
function mkpSkuKey_(s) { return String(s || '').toLowerCase().replace(/[\s.\-_()]/g, '').replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, ''); }

function mkpRead_() {
  var id = mktKolId_(); if (!id) throw new Error('ยังไม่ได้ตั้งชีต Data base mkt.');
  var ss = SpreadsheetApp.openById(id), sh = ss.getSheets().filter(function (s) { return MKP_TAB_.test(s.getName().trim()); })[0];
  if (!sh) throw new Error('ไม่พบแท็บ "Promotion 7-11" ในชีต Data base mkt.');
  var lr = sh.getLastRow(), lc = Math.min(sh.getLastColumn(), 60);
  if (lr < 2 || lc < 2) return { rows: [], sheet: sh.getName() };
  var rg = sh.getRange(1, 1, lr, lc), vals = rg.getValues();
  var merges = rg.getMergedRanges().map(function (m) { return { r1: m.getRow() - 1, r2: m.getLastRow() - 1, c1: m.getColumn() - 1, c2: m.getLastColumn() - 1 }; });
  return mkpRows_(vals, merges, sh.getName());
}

// vals = ค่าทั้งแท็บ (แถว 1 = หัวตาราง) · merges = [{r1, r2, c1, c2}] (index เริ่ม 0)
function mkpRows_(vals, merges, sheetName) {
  var head = vals[0].map(function (x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim(); }), ix = {};
  Object.keys(MKP_COLS_).forEach(function (k) { var i = head.findIndex(function (c) { return c && MKP_COLS_[k].test(c); }); if (i >= 0) ix[k] = i; });
  if (ix.sku == null || ix.start == null) throw new Error('ไม่พบหัวคอลัมน์ "ชื่อ SKU" / "วันที่เริ่มโปร" ในแท็บ Promotion 7-11');
  var cell = function (r, k) { return ix[k] == null ? '' : vals[r][ix[k]]; };
  var txt = function (v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 200); };
  var num = function (v) { var n = mktNum_(v); return n === '' ? '' : n; };
  // ค่าของเซลล์ผสาน = เซลล์บนซ้าย
  var mergedAt = {};
  (merges || []).forEach(function (m) { for (var r = m.r1; r <= m.r2; r++) for (var c = m.c1; c <= m.c2; c++) mergedAt[r + ':' + c] = m; });
  var rows = [], rowOf = {};
  for (var r = 1; r < vals.length; r++) {
    var sku = txt(cell(r, 'sku'), 120), name = txt(cell(r, 'name'), 120), start = mkpDate_(cell(r, 'start'));
    if (!sku && !name) continue;
    var o = { row: r + 1, group: txt(cell(r, 'group'), 20).replace(/\s+/g, '').toUpperCase(), name: name || '(ไม่มีชื่อรายการ)', start: start,
      end: mkpDate_(cell(r, 'end')) || start, channel: txt(cell(r, 'channel'), 40), sku: sku || txt(cell(r, 'items'), 120), items: txt(cell(r, 'items'), 300),
      type: txt(cell(r, 'type'), 40), red: num(cell(r, 'red')), normal: num(cell(r, 'normal')), promo: num(cell(r, 'promo')),
      redPct: num(cell(r, 'redPct')), perPcs: num(cell(r, 'perPcs')), media: txt(cell(r, 'media'), 60), mech: txt(cell(r, 'mech'), 500),
      note: txt(cell(r, 'note'), 300), fb: txt(cell(r, 'fb'), 300), sales: num(cell(r, 'sales')), kol: 0, ads: 0, kolRaw: '', adsRaw: '', kolNote: '', adsNote: '' };
    if (o.end < o.start) o.end = o.start;
    rowOf[r] = rows.length; rows.push(o);
  }
  ['kol', 'ads'].forEach(function (k) {
    var c = ix[k]; if (c == null) return;
    var groups = [], byVal = {}, done = {};
    // ① เซลล์ผสานหลายแถว
    (merges || []).forEach(function (m) {
      if (c < m.c1 || c > m.c2 || m.r2 <= m.r1) return;
      var v = num(vals[m.r1][m.c1]); if (v === '' || !(v > 0)) return;
      var rs = []; for (var r2 = Math.max(1, m.r1); r2 <= m.r2; r2++) if (rowOf[r2] != null) { rs.push(rowOf[r2]); done[rowOf[r2]] = 1; }
      if (rs.length) groups.push({ v: v, rs: rs, how: 'ผสานเซลล์' });
    });
    // ② ตัวเลขเดียวกันหลายแถว (ไม่ได้ผสาน)
    rows.forEach(function (o, i) {
      if (done[i]) return;
      var r0 = o.row - 1, v = mergedAt[r0 + ':' + c] ? '' : num(vals[r0][c]);
      if (v === '' || !(v > 0)) return;
      (byVal[v] = byVal[v] || []).push(i);
    });
    Object.keys(byVal).forEach(function (v) { groups.push({ v: +v, rs: byVal[v], how: byVal[v].length > 1 ? 'ตัวเลขเดียวกัน ' + byVal[v].length + ' แถว' : '' }); });
    groups.forEach(function (g) {
      var bySku = {}; g.rs.forEach(function (i) { var s = mkpSkuKey_(rows[i].sku); (bySku[s] = bySku[s] || []).push(i); });
      var nSku = Object.keys(bySku).length;
      Object.keys(bySku).forEach(function (s) {
        var list = bySku[s], each = g.v / nSku / list.length;
        list.forEach(function (i) {
          var o = rows[i];
          o[k] = Math.round(each * 100) / 100; o[k + 'Raw'] = g.v;
          if (g.rs.length > 1) o[k + 'Note'] = mkpN_(g.v) + ' (' + g.how + ') ÷ ' + nSku + ' SKU' + (list.length > 1 ? ' ÷ ' + list.length + ' แถวของ SKU นี้' : '');
        });
      });
    });
  });
  return { rows: rows, sheet: sheetName, cols: Object.keys(ix) };
}
function mkpN_(v) { var p = String(Math.round(Number(v) * 100) / 100).split('.'); return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (p[1] ? '.' + p[1] : ''); }

function mktPromo711(token) {
  requireMkt_(token);
  var ed = mktKolEd_(), c = CacheService.getScriptCache(), key = 'MKP711_' + ed, hit = ed && ed !== 'x' ? c.get(key) : null;
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  var out;
  try {
    var r = mkpRead_();
    out = { ok: true, rows: r.rows, sheet: r.sheet, at: purNow_(), today: purToday_(), url: 'https://docs.google.com/spreadsheets/d/' + mktKolId_() + '/edit' };
  } catch (e) {
    return { ok: false, error: /permission|access|denied|สิทธิ์/i.test(String(e.message)) ? 'เปิดชีต Data base mkt. ไม่ได้ (ไม่มีสิทธิ์) — ให้เจ้าของชีตแชร์ให้บัญชีระบบ' : String(e.message || e).slice(0, 200) };
  }
  try { var s = JSON.stringify(out); if (s.length < 90000) c.put(key, s, 21600); } catch (e2) {}
  return out;
}
