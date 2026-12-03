// ==================== ฝ่ายบัญชี — งบประมาณประจำปี (ผู้ใช้ขอ 3/12/69) ====================
// ฝ่ายบัญชีอัปโหลดไฟล์ Excel / PDF "งบประมาณ 2570" (งบกำไรขาดทุนประมาณการ รายเดือน ม.ค.–ธ.ค. + รวม)
// หน้าเว็บ (budget.js) อ่านไฟล์เอง แล้วส่งเป็นแถว → accBudgetSave เก็บแท็บ "งบประมาณ" ของชีตหลักฝ่ายบัญชี (1 แถว = 1 บรรทัดในไฟล์)
// อัปโหลดปีเดิมซ้ำ = แทนที่ทั้งปี (ประวัติการนำเข้าอยู่ในแท็บประวัติ) · Dashboard ฝ่ายบัญชี + ผู้บริหาร วาดจากข้อมูลชุดเดียวกัน
var ACCBUD_TABLE_ = { tab: 'งบประมาณ', cols: [
  ['id', 'รหัส'], ['year', 'ปี (พ.ศ.)'], ['seq', 'ลำดับ'], ['sec', 'หมวด'], ['kind', 'ชนิดแถว'], ['code', 'รหัสบัญชี'], ['name', 'รายการ'],
  ['pct', '% ของยอดขาย (ในไฟล์)'],
  ['m1', 'ม.ค.'], ['m2', 'ก.พ.'], ['m3', 'มี.ค.'], ['m4', 'เม.ย.'], ['m5', 'พ.ค.'], ['m6', 'มิ.ย.'],
  ['m7', 'ก.ค.'], ['m8', 'ส.ค.'], ['m9', 'ก.ย.'], ['m10', 'ต.ค.'], ['m11', 'พ.ย.'], ['m12', 'ธ.ค.'],
  ['total', 'รวมทั้งปี'], ['fixed', 'Fixed Cost'], ['file', 'ไฟล์ที่นำเข้า'], ['at', 'นำเข้าเมื่อ'], ['by', 'นำเข้าโดย']] };
var ACCBUD_SECS_ = { income: 1, cogs: 1, sell: 1, staff: 1, office: 1, admin: 1, tax: 1, other: 1 };
var ACCBUD_KINDS_ = { head: 1, item: 1, sum: 1, profit: 1, tax: 1 };
function accBudReg_() {
  PUR_TABLES_.acc_budget = ACCBUD_TABLE_;
  ['seq', 'pct', 'total'].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (i) { return 'm' + i; })).forEach(function (k) { PUR_NUM_KEYS_[k] = 1; });
}
function accBudOut_(r) {
  var o = { year: Number(r.year) || 0, seq: Number(r.seq) || 0, sec: r.sec || '', kind: r.kind || 'item', code: String(r.code || ''), name: r.name || '',
    pct: r.pct === '' || r.pct == null ? '' : Number(r.pct), m: [], total: Number(r.total) || 0, fixed: String(r.fixed || '') === '1' };
  for (var i = 1; i <= 12; i++) o.m.push(Number(r['m' + i]) || 0);
  return o;
}
function accBudData_(ss) {
  accBudReg_();
  var rows = purRead_(ss, 'acc_budget').map(function (r) { return { raw: r, o: accBudOut_(r) }; });
  var years = {};
  rows.forEach(function (x) {
    var y = x.o.year; if (!y) return;
    var t = years[y] = years[y] || { year: y, file: x.raw.file || '', at: String(x.raw.at || ''), by: x.raw.by || '', rows: [] };
    t.rows.push(x.o);
  });
  var list = Object.keys(years).map(function (k) { var t = years[k]; t.rows.sort(function (a, b) { return a.seq - b.seq; }); return t; }).sort(function (a, b) { return b.year - a.year; });
  return { ok: true, today: purToday_(), years: list };
}
function accBudgetLoad(token) { var dept = requireAcc_(token); accBudReg_(); return accBudData_(accReadBook_(dept)); }
// ผู้บริหาร (ดูอย่างเดียว)
function accBudgetData_(dept) { accBudReg_(); return accBudData_(accReadBook_(dept)); }

// data = { year: 2570, file: 'งบประมาณ 2570.xlsx', by, rows: [{ sec, kind, code, name, pct, m: [12], total, fixed }] }
function accBudgetSave(token, data) {
  var dept = requireAcc_(token); accBudReg_();
  data = data || {};
  var year = Math.round(Number(data.year) || 0);
  if (year < 2500 || year > 2700) throw new Error('ปีงบประมาณไม่ถูกต้อง (ใส่เป็น พ.ศ. เช่น 2570)');
  var inRows = Array.isArray(data.rows) ? data.rows.slice(0, 300) : [];
  if (!inRows.some(function (r) { return r && r.kind === 'item'; })) throw new Error('ไม่พบรายการงบประมาณในไฟล์');
  var at = purNow_(), file = purClean_(data.file, 200), by = purClean_(data.by, 80);
  var rows = inRows.map(function (r, i) {
    var o = { id: 'B' + year + '_' + ('00' + (i + 1)).slice(-3), year: year, seq: i + 1,
      sec: ACCBUD_SECS_[r.sec] ? r.sec : 'other', kind: ACCBUD_KINDS_[r.kind] ? r.kind : 'item',
      code: purClean_(r.code, 20), name: purClean_(r.name, 200) || '-', pct: r.pct === '' || r.pct == null || !isFinite(Number(r.pct)) ? '' : Number(r.pct),
      total: 0, fixed: r.fixed ? '1' : '', file: file, at: at, by: by };
    var m = Array.isArray(r.m) ? r.m : [], s = 0;
    for (var k = 0; k < 12; k++) { var v = Number(m[k]); v = isFinite(v) ? Math.round(v * 100) / 100 : 0; o['m' + (k + 1)] = v; s += v; }
    o.total = isFinite(Number(r.total)) && r.total !== '' && r.total != null ? Math.round(Number(r.total) * 100) / 100 : Math.round(s * 100) / 100;
    return o;
  });
  return purLocked_(function () {
    var ss = accBook_(dept), sh = purSheet_(ss, 'acc_budget');
    var keep = purRead_(ss, 'acc_budget').filter(function (r) { return Number(r.year) !== year; });
    var replaced = Number(purRead_(ss, 'acc_budget').length - keep.length);
    var all = keep.map(function (x) { var o = {}; Object.keys(x).forEach(function (k) { if (k !== '_row') o[k] = x[k]; }); return o; }).concat(rows);
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, head.length).clearContent();
    var vals = all.map(function (o) { return purRowValues_(sh, 'acc_budget', o, head); });
    if (vals.length) sh.getRange(2, 1, vals.length, head.length).setValues(vals);
    if (sh.getLastRow() > vals.length + 1) { try { sh.deleteRows(vals.length + 2, sh.getLastRow() - vals.length - 1); } catch (e) {} }
    purLogWrite_(ss, replaced ? 'นำเข้างบประมาณ (แทนที่ของเดิม)' : 'นำเข้างบประมาณ', 'acc_budget', 'B' + year, 'ปี ' + year + ' · ' + rows.length + ' บรรทัด · ' + file + (by ? ' · ' + by : ''));
    return accBudData_(ss);
  });
}
function accBudgetDelete(token, year) {
  var dept = requireAcc_(token); accBudReg_();
  year = Math.round(Number(year) || 0);
  return purLocked_(function () {
    var ss = accBook_(dept), sh = purSheet_(ss, 'acc_budget');
    var rows = purRead_(ss, 'acc_budget'), del = rows.filter(function (r) { return Number(r.year) === year; });
    if (!del.length) return accBudData_(ss);
    del.sort(function (a, b) { return b._row - a._row; }).forEach(function (r) { sh.deleteRow(r._row); });
    purLogWrite_(ss, 'ลบงบประมาณ', 'acc_budget', 'B' + year, 'ปี ' + year + ' · ' + del.length + ' บรรทัด');
    return accBudData_(ss);
  });
}
