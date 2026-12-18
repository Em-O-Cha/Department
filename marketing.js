// ==================== ฝ่ายการตลาด (MKT) — Campaign Promotion (ผู้ใช้ขอ 14/12/69) ====================
// หน้าเว็บของโมดูล "marketing" — index.html เรียก MKTM.menus() / MKTM.render(page) · API ใน Mkt.gs (repo apps-script/departments)
// ข้อมูล: ① ยอดขายช่วงโปร + Redemption จากไฟล์ Report Stamp ของ 7-Eleven (.xls / .xlsx / .csv)
//        ② ค่าใช้จ่ายการตลาด KOL / Ad Facebook / Ad TikTok / ป้ายสื่อ จากไฟล์ Excel / CSV (หรือเพิ่มเอง)
//        ③ กล่องรายละเอียดโปรโมชั่น (ชื่อ Campaign · เงื่อนไข · % Redemption · ค่าใช้จ่าย KOL) ขึ้นเมื่อเลือกกลุ่ม PMA
// กราฟทั้งหมดคิดในหน้าเว็บจากข้อมูลที่โหลดมา
(function () {
  var H = window.MKTM = { data: null, loading: null, q: {} };
  Object.assign(ICONS, {
    mkchart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    mkup: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
    mkcoin: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .9 3 2.1-1.3 1.9-3 1.9c-1.5 0-2.6-.6-3-1.6M12 6v2M12 16v2"/>',
    mktag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><path d="M7 7h.01"/>',
    mkclock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    mkgift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v9H5v-9M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    mkbowl: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 7c0-1.5 1-1.5 1-3M12 7c0-1.5 1-1.5 1-3M16 7c0-1.5 1-1.5 1-3"/>',
    mkchili: '<path d="M7 20c6 0 13-6 13-14"/><path d="M20 6c-1-2-3-2-4-1M7 20c-3 0-4-2-3-4 2-4 7-3 9-7"/>'
  });
  var MENUS = [
    { id: 'mk_dash', label: 'Dashboard แคมเปญ 7-11', ic: 'mkchart' },
    // Marketing Command Center ชุดเดียวกับแท็บฝ่ายการตลาดในการ์ดผู้บริหาร · เข้าด้วยตั๋วการ์ดฝ่ายการตลาด (ผู้ใช้ขอ 15/12/69)
    { id: 'mk_cc', label: 'Dashboard การตลาด (ภาพรวม)', ic: 'mkchart' },
    { section: 'งานฝ่ายการตลาด', tone: 'main' },
    { group: '🎯 Campaign Promotion', color: '#2563EB' },
    { id: 'mk_imp', label: 'นำเข้าไฟล์ ยอดขาย / ค่าใช้จ่าย', ic: 'mkup' },
    { id: 'mk_camp', label: 'รายละเอียดแคมเปญ', ic: 'mktag' },
    { id: 'mk_cost', label: 'ค่าใช้จ่ายการตลาด', ic: 'mkcoin' },
    { group: '📈 ยอดขายรายวัน', color: '#16A34A' },
    { id: 'mk_trend', label: 'Trend ยอดขายรายวัน', ic: 'mkchart' },
    { section: 'รายงาน & ตั้งค่า', tone: 'sys' },
    { id: 'mk_log', label: 'ประวัติการแก้ไข', ic: 'mkclock' }
  ];
  var PMA = { '32': 'PMA 32 : กลุ่มน้ำพริก', '33': 'PMA 33 : กลุ่มก๋วยเตี๋ยว' }, PMAS = { '32': 'น้ำพริก', '33': 'ก๋วยเตี๋ยว', '': 'อื่น ๆ' };
  var PMAC = { '32': '#DC2626', '33': '#2563EB', '': '#94A3B8' };
  var CH = { kol: 'KOL', fb: 'Ad Facebook', tiktok: 'Ad TikTok', sign: 'ป้ายสื่อ', star: 'แสตมป์ / ดาว 7-Eleven', other: 'อื่น ๆ' }, CHK = ['kol', 'fb', 'tiktok', 'sign', 'star', 'other'];
  var CHC = { kol: '#7C3AED', fb: '#1877F2', tiktok: '#0F172A', sign: '#EA580C', star: '#0F766E', other: '#64748B' };
  var NOODLE = [['เรือ', 'ก๋วยเตี๋ยวเรือ', '#2563EB'], ['แห้ง', 'ก๋วยเตี๋ยวแห้ง', '#0EA5E9'], ['คลุก', 'หมี่คลุก', '#8B5CF6'], ['ชมพู', 'หมี่ชมพู', '#EC4899']];
  var RED = '#16A34A';

  // ---------- ตัวช่วย ----------
  function pad(n) { return ('0' + n).slice(-2); }
  function dd(iso) { return iso ? (window.thDay ? window.thDay(iso) : esc(iso)) : '-'; }
  function on(sel, ev, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), function (el) { el.addEventListener(ev, function (e) { fn(el, e); }); }); }
  function n2(v) { var n = Number(v) || 0; return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }
  function baht(v) { var n = Math.round(Number(v) || 0); return n.toLocaleString('en-US'); }
  function bshort(v) { var n = Number(v) || 0, a = Math.abs(n); return a >= 1e6 ? (Math.round(n / 1e4) / 100).toLocaleString('en-US') + ' ล้าน' : baht(n); }
  function num(v) { if (typeof v === 'number') return isFinite(v) ? v : ''; var s = String(v == null ? '' : v).replace(/[,\s฿]|THB|บาท/gi, ''); if (!s || s === '-') return ''; var n = parseFloat(s); return isFinite(n) ? n : ''; }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\s.\-_()]/g, '').replace(/[ัิ-ฺ็-๎]/g, ''); }
  function addD(iso, n) { var p = iso.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2] + n); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); }
  function dayN(a, b) { var x = a.split('-'), y = b.split('-'); return Math.round((Date.UTC(+y[0], +y[1] - 1, +y[2]) - Date.UTC(+x[0], +x[1] - 1, +x[2])) / 864e5); }
  function rng(a, b) { return a && b ? (a === b ? dd(a) : dd(a) + ' – ' + dd(b)) : a ? dd(a) : '-'; }
  function pmaOf(code, name) {
    var c = String(code || '');
    if (/^33/.test(c)) return '33';
    if (/^32/.test(c)) return '32';
    if (/ก๋วยเต|หมี่คลุก|หมี่ชมพู/.test(name || '')) return '33';
    if (/พริก/.test(name || '')) return '32';
    return '';
  }
  // ชื่อแท็บบอกกลุ่ม PMA: "32" / "PMA 32" / "น้ำพริก" → 32 · "33" / "ก๋วยเตี๋ยว" / "หมี่" → 33
  function tabPma(name) {
    var s = String(name || '');
    if (/(^|\D)32(\D|$)/.test(s)) return '32';
    if (/(^|\D)33(\D|$)/.test(s)) return '33';
    if (/น้ำพริก|พริก/.test(s)) return '32';
    if (/ก๋วยเตี๋ยว|ก๋วย|เตี๋ยว|หมี่|เส้น/.test(s)) return '33';
    return '';
  }
  function noodleOf(name) { var s = String(name || ''); return /หมี่ชมพู/.test(s) ? 3 : /หมี่คลุก/.test(s) ? 2 : /เต[ีิ]?[๋่]?ยวเรือ/.test(s) ? 0 : /เต[ีิ]?[๋่]?ยวแห้ง/.test(s) ? 1 : -1; }
  function reload(msg) { H.data = null; return H.load().then(function () { renderNav(); if (msg) toast(msg); H.render(state.page); }); }
  function css() {
    if (document.getElementById('mkCss')) return;
    var st = document.createElement('style'); st.id = 'mkCss';
    st.textContent = [
      '.mkbar{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:0 0 14px}.mkbar .pchips{margin:0}.mkbar select{min-height:44px;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;background:#fff;max-width:100%}',
      '.chip.pmall.on{background:#854D0E;border-color:#854D0E;color:#fff}.chip.pm32.on{background:#DC2626;border-color:#DC2626;color:#fff}.chip.pm33.on{background:#2563EB;border-color:#2563EB;color:#fff}',
      '.mkbr{display:grid;grid-template-columns:minmax(110px,34%) 1fr auto;gap:10px;align-items:center;padding:7px 0;border-bottom:1px dashed #eef2f7;font-size:14px}.mkbr:last-child{border-bottom:0}',
      '.mkbr>span{line-height:1.3}.mkbr>span small{display:block;color:var(--muted);font-size:12.5px}.mkbr>b{font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}.mkbr>b small{display:block;color:var(--muted);font-weight:500;font-size:12px}',
      '.mkbr i{display:flex;height:16px;border-radius:8px;background:#f1f5f9;overflow:hidden}.mkbr i em{display:block;height:100%}.mkbr i em+em{border-left:2px solid #fff}',
      '.mkleg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px;color:var(--muted);margin:2px 0 8px}.mkleg span{display:inline-flex;align-items:center;gap:6px}.mkleg i{width:12px;height:12px;border-radius:4px;display:inline-block}',
      '.mkkolg{margin-top:10px;display:grid;gap:6px}.mkkolg details{background:#fff;border:1px solid #ddd6fe;border-radius:10px}.mkkolg summary{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;justify-content:space-between;padding:10px 12px;cursor:pointer;min-height:44px;box-sizing:border-box}.mkkolg summary::-webkit-details-marker{display:none}.mkkolg summary::after{content:"▾";color:#7c3aed;font-size:14px;margin-left:auto;transition:transform .2s}.mkkolg details[open] summary::after{transform:rotate(180deg)}.mkkolg summary b{font-size:14.5px;color:#1f2937;flex:1 1 60%}.mkkolg summary small{color:#5b21b6;font-size:13px}.mkkolr{display:flex;width:100%;gap:10px;justify-content:space-between;align-items:center;text-align:left;background:none;border:0;border-top:1px solid #f1f5f9;padding:9px 12px;font:inherit;font-size:14px;cursor:pointer;min-height:44px}.mkkolr:hover{background:#faf5ff}.mkkolr span{display:flex;flex-direction:column}.mkkolr small{color:var(--muted);font-size:12.5px}.mkkolr b{white-space:nowrap;font-weight:600}'
      + '.mkest{background:#fffbeb;border:1px solid #fcd34d;color:#92400e;border-radius:10px;padding:8px 12px;font-size:13.5px;margin:8px 0 0;line-height:1.5}.mkpr{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:flex-end;margin:8px 0 2px}.mkpr label{display:flex;flex-direction:column;gap:4px;font-size:14px;font-weight:600;color:#334155}.mkpr input{width:170px;min-height:44px;font-size:16px;padding:8px 10px;border:1.5px solid var(--line);border-radius:10px;text-align:right}.mkpr.need input{border-color:#f59e0b;background:#fffbeb}.mkpr small{flex:1 1 220px;color:var(--muted);font-size:13px;line-height:1.5;padding-bottom:4px}.mkkol{border:1.5px solid #c4b5fd;background:#f5f3ff;border-radius:12px;padding:12px 14px;margin:0 0 14px}.mkkol.bad{border-color:#fca5a5;background:#fef2f2}.mkkolh{display:flex;gap:8px;align-items:center;color:#5b21b6;font-size:15px}.mkkole{color:#b91c1c;font-size:14px;margin:6px 0 0}.mkkoln{margin-top:6px}.mkkoln b{display:block;font-size:17px;color:#1f2937}.mkkoln small{color:#475569;font-size:13px;line-height:1.5}.mkkol a.btn{text-decoration:none}.mkkoli .mkkr{display:flex;gap:12px;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eef2f7;font-size:14px}.mkkoli .mkkr span{color:var(--muted);flex:none}.mkkoli .mkkr b{text-align:right;font-weight:500;word-break:break-word}'
      + '.mknote{font-size:13px;color:var(--muted);margin:6px 0 0;line-height:1.5}.mkhint{background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 14px;font-size:14px;color:#334155;margin:0 0 14px;line-height:1.5}'
      + '.mkwarn{background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;border-radius:12px;padding:10px 12px;font-size:14px;margin:0 0 12px}',
      '.mkbox{border:2px solid var(--p);border-radius:16px;background:color-mix(in srgb,var(--p) 5%,white);padding:14px;margin:0 0 16px}.mkbox>h4{margin:0 0 10px;display:flex;align-items:center;gap:8px;color:var(--p)}',
      '.mkcards{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}.mkcard{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px}',
      '.mkcard .mkper{font-size:13px;color:var(--muted)}.mkcard label{font-size:13.5px;font-weight:600;display:flex;flex-direction:column;gap:4px}.mkcard input,.mkcard textarea{font:inherit;font-size:16px;border:1.5px solid var(--line);border-radius:10px;padding:9px 10px;min-height:44px;background:#fff;width:100%;box-sizing:border-box}',
      '.mkcard textarea{min-height:64px;resize:vertical}.mkcard .need{border-color:#f59e0b;background:#fffbeb}.mkcard .mk2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mkcard .mkfrom{font-weight:500;color:var(--muted);font-size:12px}',
      '.mktag{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 9px;font-size:12.5px;font-weight:700;color:#fff;background:var(--t)}.mktag.ol{background:#fff;color:var(--t);border:1.5px solid var(--t)}',
      '.mkst{font-size:12.5px;font-weight:700}.mkst.ok{color:#15803d}.mkst.no{color:#b45309}',
      '.mkdrop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:150px;border:2.5px dashed #c9b400;border-radius:18px;background:#fffde6;cursor:pointer;text-align:center;padding:20px;color:var(--ink)}',
      '.mkdrop:hover,.mkdrop.over,.mkdrop:focus{background:#fff9b8;outline:none}.mkdrop b{font-size:17px}.mkdrop span{color:#6b5f00}',
      '.mktbl{width:100%;border-collapse:collapse;font-size:13.5px}.mktbl th,.mktbl td{padding:7px 8px;border-bottom:1px solid #eef2f7;text-align:left;vertical-align:top}.mktbl th{background:#f8fafc;font-size:12.5px;color:#475569;position:sticky;top:0}',
      '.mktbl td.r,.mktbl th.r{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.mktbl tfoot td{font-weight:700;background:#fefce8}.mkscroll{overflow:auto;max-height:70vh;border:1px solid var(--line);border-radius:12px;background:#fff}',
      '.mkrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.mkrow .btn{width:auto}.mkfile{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid #eef2f7}.mkfile:last-child{border-bottom:0}',
      '.mkfile b{display:block}.mkfile small{color:var(--muted)}.mkmap{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;margin:8px 0}.mkmap label{font-size:13px;font-weight:600;display:flex;flex-direction:column;gap:4px}',
      '.mkmap select{min-height:44px;border:1.5px solid var(--line);border-radius:10px;font:inherit;padding:0 8px}.mkok{color:#15803d;font-weight:700}.mkbad{color:#b91c1c;font-weight:700}',
      '.mkpv{margin:0 0 10px}.mkpv.off{opacity:.6}.mkpv.need{border:2px solid #f59e0b}.mkon{display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer}.mkon input{width:22px;height:22px}'+'.mktbl .mktag{white-space:nowrap}.mkstsh{border-left:5px solid var(--p);background:#fafafa;border-radius:10px;padding:8px 10px;margin:10px 0}.mkpmsel select{min-height:44px;border:1.5px solid var(--line);border-radius:10px;font:inherit;padding:0 8px;margin-left:6px}.mkst2 td,.mkst2 th{font-size:13.5px}'+'.chip.mkcm.on{background:#4C1D95;border-color:#4C1D95;color:#fff}.mkhd{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;margin-bottom:6px}.mkhd h4{margin:0}'
      + '.mkcmp{display:flex;gap:14px;overflow-x:auto;padding:6px 2px 4px}.mkg{flex:1 0 190px;max-width:320px;display:flex;flex-direction:column;gap:4px;border:1px solid #eef2f7;border-radius:14px;padding:10px}'
      + '.mkbars{display:flex;align-items:flex-end;justify-content:center;gap:10px;height:230px;border-bottom:2px solid #e2e8f0;padding-top:4px}.mkb{flex:1;max-width:58px;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;position:relative}'
      + '.mkb i{display:flex;flex-direction:column-reverse;width:100%;border-radius:8px 8px 0 0;overflow:hidden;min-height:0}.mkb i em{display:block;width:100%}.mkb small{font-size:12px;font-weight:700;color:#334155;white-space:nowrap;margin-bottom:3px}.mkb span{position:absolute;bottom:-20px;font-size:11.5px;color:var(--muted);white-space:nowrap}'
      + '.mkg>b,.mkgn>b{font-size:13.5px;line-height:1.35}.mkgn{margin-top:22px;display:flex;gap:6px;align-items:flex-start;justify-content:space-between}.mkren{flex:none;min-height:32px;padding:4px 10px;border:1.5px solid var(--line);border-radius:999px;background:#fff;font:inherit;font-size:12.5px;color:#334155;cursor:pointer}.mkren:hover{border-color:#B45309;color:#B45309}.mkgtot{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;border-radius:10px;padding:6px 10px;margin-top:4px;border:1.5px solid}.mkgtot span{font-size:13px;font-weight:600;width:100%}.mkgtot b{font-size:22px;line-height:1.1}.mkgtot small{font-size:12.5px}.mkgtot.ok{background:#f0fdf4;border-color:#86efac;color:#166534}.mkgtot.warn{background:#fffbeb;border-color:#fcd34d;color:#92400e}.mkgtot.na{background:#f8fafc;border-color:#e2e8f0;color:#475569}.mkgtot.bad{background:#fef2f2;border-color:#fca5a5;color:#991b1b}.mkg>small{color:var(--muted);font-size:12.5px}.mkgsum{font-size:13px;line-height:1.6;color:#334155;background:#f8fafc;border-radius:10px;padding:6px 8px;margin-top:4px}'
      + '.mkgbt{display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end}.mkmg{margin-top:4px;font-size:12.5px;background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:4px 8px}.mkmg summary{cursor:pointer;font-weight:600;color:#9a3412;min-height:28px;display:flex;align-items:center}.mkmgr{display:flex;gap:6px;align-items:center;justify-content:space-between;padding:4px 0;border-top:1px dashed #fed7aa}.mkmgr span{min-width:0}.mkmgr small{display:block;color:#475569}.mkmain{background:#B45309;color:#fff;border-radius:6px;padding:0 6px;font-size:11.5px}.mkmgt{display:inline-block;margin-top:3px;font-size:12px;color:#9a3412;background:#fff7ed;border-radius:6px;padding:1px 6px}'
      + '.mkmgl{display:flex;flex-direction:column;gap:6px;max-height:52vh;overflow:auto}.mkmgi{display:flex;gap:8px;align-items:center;border:1.5px solid var(--line);border-radius:12px;padding:8px 10px}.mkmgi.on{border-color:#B45309;background:#fffbeb}.mkmgc{flex:1;display:flex;gap:10px;align-items:flex-start;min-width:0;margin:0;cursor:pointer}.mkmgc input{width:22px;height:22px;flex:none;margin-top:2px}.mkmgc small{display:block;color:#475569;font-size:12.5px}.mkmgc i{color:#B45309;font-style:normal;font-weight:600}.mkmgm{flex:none;display:flex;gap:4px;align-items:center;font-size:13px;margin:0;min-height:44px;cursor:pointer}.mkmgm input{width:20px;height:20px}.mkmgi:not(.on) .mkmgm{opacity:.35}.mksi{background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:8px 12px}.mksi b{display:block;font-size:14.5px;word-break:break-all}.mksi small{color:#475569;font-size:13px}.mksx{overflow:auto;max-height:58vh;border:1px solid var(--line);border-radius:10px;background:#fff}.mksx table{border-collapse:collapse;font-size:13px;min-width:100%}.mksx th,.mksx td{border:1px solid #e2e8f0;padding:4px 8px;white-space:nowrap;max-width:280px;overflow:hidden;text-overflow:ellipsis;text-align:left}.mksx thead th{position:sticky;top:0;background:#f1f5f9;color:#334155;z-index:2;text-align:center}.mksx tbody th{position:sticky;left:0;background:#f8fafc;color:#64748b;font-weight:500;text-align:right;z-index:1}.mksx td.n{text-align:right;font-variant-numeric:tabular-nums}.mksd td.w{white-space:normal;min-width:180px}.mksd tfoot td{background:#fffbeb;position:sticky;bottom:0}.mkempty{padding:18px;text-align:center;color:#475569;line-height:1.6;background:#f8fafc;border-radius:10px}.mkrr{font-size:12.5px;line-height:1.45;border-radius:8px;padding:3px 8px;margin-top:4px}.mkrr.ok{background:#f0fdf4;color:#166534}.mkrr.diff{background:#fef2f2;color:#991b1b}.mkdup{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;background:#fff7ed;border:1.5px solid #fdba74;border-radius:14px;padding:12px 14px;margin:0 0 14px}.mkdup b{color:#9a3412;font-size:15px}.mkdup small{display:block;color:#475569;font-size:13px;margin-top:2px}.mkmgs{margin-top:10px;background:#f8fafc;border-radius:10px;padding:8px 10px;font-size:13.5px;line-height:1.6}'
      + '.mkminis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.mkmini{background:#f8fafc;border-radius:12px;padding:10px}.mkmini b{display:block;font-size:20px}.mkmini span{font-size:12.5px;color:var(--muted)}'
      + '@media(max-width:640px){.mkminis{grid-template-columns:1fr 1fr}.mkg{flex-basis:170px}}'
      + '.mkroas b{font-size:20px}.mksec{display:flex;align-items:center;gap:8px;margin:22px 0 10px;padding:8px 14px;border-radius:12px;color:#fff;font-weight:700;font-size:16px;background:var(--p)}',
      '.mkpg{border:1px solid var(--line);border-radius:12px;padding:2px 10px;margin:0 0 8px;background:#fff}.mkpg.on{border-color:#7C3AED;background:#faf5ff}.mkpgh{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;min-height:44px;cursor:pointer;padding:4px 0}.mkpgh small{color:var(--muted);font-size:12.5px;width:100%;padding-left:30px}'
      + '.mkpgh input,.mkpk input{width:22px;height:22px;flex:none;accent-color:#7C3AED}.mkpk{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;min-height:44px;padding:4px 0 4px 22px;border-top:1px dashed #eef2f7;cursor:pointer;font-size:14px}.mkpk small{display:block;color:var(--muted);font-size:12.5px}.mkpk b{font-variant-numeric:tabular-nums}'
      + '.mkpg details summary{cursor:pointer;font-size:13px;color:#6D28D9;font-weight:600;min-height:36px;display:flex;align-items:center}'
      + '.mkcpk{border:1px solid #ddd6fe;border-left:5px solid #7C3AED;border-radius:12px;padding:0 10px 8px;margin:0 0 10px;background:#fff}.mkcpk>summary{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;min-height:52px;cursor:pointer;list-style:none;padding:6px 0}.mkcpk>summary::-webkit-details-marker{display:none}.mkcpk[open]>summary{border-bottom:1px solid #ede9fe;margin-bottom:8px}.mkcpn{flex:none;width:28px;height:28px;border-radius:50%;background:#7C3AED;color:#fff;display:grid;place-items:center;font-weight:700;font-size:14px}.mkcpt{flex:1 1 200px;min-width:0}.mkcpt b{display:block;font-size:14px}.mkcpt small{display:block;color:var(--muted);font-size:12.5px}.mkcps{flex:none;font-size:12.5px;font-weight:600;color:#92400e;background:#fef3c7;border-radius:999px;padding:3px 10px}.mkcps.on{color:#166534;background:#dcfce7}'
      + '.mksum{position:sticky;bottom:-1px;margin-top:10px;background:#fefce8;border:1px solid #fde68a;border-radius:12px;padding:8px 12px;display:flex;flex-direction:column;gap:2px;z-index:2}.mksum small{color:#713f12;font-size:12.5px}'
      + '.mkit{display:grid;grid-template-columns:1fr 130px 44px;gap:6px;margin:0 0 6px}.mkit input{font:inherit;font-size:16px;min-height:44px;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;min-width:0}.mkit input.need{border-color:#f59e0b;background:#fffbeb}.mkit .btn{min-height:44px;width:44px;padding:0}'
      + '.mkstep{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--p,#7C3AED);color:#fff;font-size:14px}',
      '.mkp7f{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin:0 0 14px}.mkp7f>*{min-width:0;max-width:100%}.mkp7f .pchips{margin:0}.mkp7l{font-size:13px;font-weight:700;color:#475569}.mkp7s{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:#475569}.mkp7s select{min-height:44px;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;font-weight:400;background:#fff;max-width:260px}.mkp7n{display:block;color:var(--muted);font-size:12px;font-weight:400;white-space:normal;max-width:240px}.mkp7t{min-width:1180px}.mkp7t td{vertical-align:top}.mkp7t td:nth-child(3),.mkp7t td:nth-child(5),.mkp7t td:nth-child(6){min-width:160px}.mkp7t td:nth-child(8),.mkp7t td:nth-child(9){min-width:130px}.mkp7t td:nth-child(4){white-space:nowrap}',
      '@media(max-width:640px){.mkp7f{display:block}.mkp7f>*{margin:0 0 8px}.mkp7f .pchips{width:100%}.mkp7s{width:100%}.mkp7s select{flex:1;max-width:none}.mkit{grid-template-columns:1fr 100px 44px}.mkbr{grid-template-columns:1fr auto}.mkbr i{grid-column:1/-1;order:3}.mkcard .mk2{grid-template-columns:1fr}.mktbl{font-size:13px}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  // ---------- โหลด ----------
  H.load = function () {
    if (H.loading) return H.loading;
    H.loading = call('mktLoad', state.token).then(function (d) { H.data = d; H.loading = null; return d; }, function (e) { H.loading = null; throw e; });
    return H.loading;
  };
  H.reset = function () { H.data = null; H.q = {}; if (H.trend) H.trend.data = null; if (H.p711) H.p711.data = null; };
  H.menus = function () {
    var d = H.data, miss = d ? d.promos.filter(needInfo).length : 0;
    return MENUS.map(function (m) { return m.id === 'mk_camp' && miss ? Object.assign({}, m, { label: m.label + ' ⚠ ' + miss }) : m; });
  };
  H.render = function (page) {
    css();
    if (page === 'mk_cc') {   // ไม่ต้องรอ mktLoad · ปุ่ม Excel / PDF ด้านบนใช้กับหน้าในกรอบไม่ได้ (หน้านั้นมีปุ่มของตัวเอง)
      $('main').innerHTML = '<h3>Marketing Command Center</h3><div id="mkCC"></div>'; embedDash($('mkCC'), 'mkt');
      ['xlsBtn', 'pdfBtn'].forEach(function (id) { var b = $(id); if (b) b.classList.add('hidden'); });
      return;
    }
    if (!H.data) {
      $('main').innerHTML = '<h3>' + esc(state.dept.name) + '</h3><div class="panel"><span class="spinner dark"></span> กำลังโหลด</div>';
      H.load().then(function () { renderNav(); if (state.page === page) H.render(page); }).catch(function (e) {
        if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
        $('main').innerHTML = '<h3>' + esc(state.dept.name) + '</h3><div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>' + esc(e.message) + '</b><span>ให้ผู้ดูแลระบบตั้งลิงก์ Google Sheet / โฟลเดอร์ของฝ่ายการตลาด แล้วลองใหม่</span></div></div>';
      });
      return;
    }
    ({ mk_dash: dash, mk_imp: impPage, mk_camp: campPage, mk_cost: costPage, mk_trend: trendPage, mk_log: logPage }[page] || dash)();
  };
  H.autoRefresh = function (done) {
    if (document.querySelector('#main [data-mkdirty]')) return done(false);
    if (state.page === 'mk_dash') {   // Dashboard ใหม่อ่านแท็บ Promotion 7-11 → เช็กเฉพาะชีตนั้น (ผลเก็บไว้ฝั่งเซิร์ฟเวอร์จนชีตเปลี่ยน)
      var old = P7.sig;
      return p7Load(true).then(function () { if (P7.sig !== old && state.page === 'mk_dash') { dash(); done(true); } else done(false); }, function () { done(false); });
    }
    call.quiet = true; var p = call('mktLoad', state.token); call.quiet = false;
    p.then(function (d) {
      var changed = JSON.stringify([d.promos, d.sales, d.costs, d.posts]) !== JSON.stringify([H.data.promos, H.data.sales, H.data.costs, H.data.posts]);
      if (changed && !document.querySelector('#main [data-mkdirty]')) { H.data = d; renderNav(); if (state.page === 'mk_dash') dash(); done(true); } else done(false);
    }).catch(function () { done(false); });
  };
  function linksOf(c) { return String(c.links || '').split(',').filter(String); }
  // ค่าใช้จ่าย KOL ที่ดึงจากชีตของทีมการตลาด (Mkt.gs mktKolSync_) — แก้ / ลบในชีตเท่านั้น
  function isKol(c) { var k = H.data && H.data.kol; return !!(k && c.file === k.file); }
  function kolBox(d) {
    var k = d.kol; if (!k) return '';
    var last = k.last ? 'อัปเดตจากชีตล่าสุด ' + thAt(k.last.at) + ' · ' + [k.last.add ? 'ใหม่ ' + k.last.add : '', k.last.chg ? 'แก้ ' + k.last.chg : '', k.last.del ? 'ลบ ' + k.last.del : ''].filter(String).join(' · ') : '';
    return '<div class="mkkol' + (k.err ? ' bad' : '') + '"><div class="mkkolh">' + icon('mkcoin', 18) + '<b>ค่าใช้จ่าย KOL — ดึงจากชีต KOL อัตโนมัติ</b></div>'
      + (k.err ? '<div class="mkkole">⚠ ' + esc(k.err) + '</div>' : '')
      + '<div class="mkkoln"><b>' + k.n + ' รายการ · ' + n2(k.sum) + ' บาท</b><small>' + (k.at ? 'ตรวจล่าสุด ' + esc(thAt(k.at)) : '') + (last ? '<br>' + esc(last) : '') + (k.skipped ? '<br>แถวที่ยังไม่มีค่าใช้จ่าย ' + k.skipped + ' แถว ยังไม่นับ' : '') + '</small></div>'
      + '<div class="mknote" style="margin:4px 0 8px">ทีมการตลาดกรอกในแท็บ KOL แล้วระบบดึงเข้ามาเองภายใน 1–2 นาที · จะแก้หรือลบ ให้แก้ในชีต</div>'
      + kolList(d)
      + '<div class="mkrow" style="margin-top:10px"><a class="btn btn-line btn-sm" href="' + esc(k.url) + '" target="_blank" rel="noopener">เปิดชีต KOL ↗</a><button type="button" class="btn btn-line btn-sm" id="mkKolNow">↻ ดึงข้อมูลตอนนี้</button></div></div>';
  }
  // รายการ KOL ที่ดึงมาแล้ว แยกตามแคมเปญในชีต (ผู้ใช้ถาม 15/12/69: ดึงแล้วไม่เห็นรายการ)
  function kolList(d) {
    var names = campNames(), G = {}, gl = [];
    d.costs.filter(isKol).forEach(function (c) { var k = c.title || 'ไม่ระบุแคมเปญ', g = G[k]; if (!g) { g = G[k] = { t: k, items: [], sum: 0, to: '' }; gl.push(g); } g.items.push(c); g.sum += Number(c.cost) || 0; var e = c.endDate || c.date; if (e > g.to) g.to = e; });
    if (!gl.length) return '';
    gl.sort(function (a, b) { return String(b.to).localeCompare(String(a.to)); });
    return '<div class="mkkolg">' + gl.map(function (g) {
      g.items.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || (Number(b.cost) || 0) - (Number(a.cost) || 0); });
      return '<details><summary><b>' + esc(g.t) + '</b><small>' + g.items.length + ' รายการ · ' + n2(g.sum) + ' บาท</small></summary>'
        + g.items.map(function (c) {
          var ln = linksOf(c);
          return '<button type="button" class="mkkolr" data-kol="' + esc(c.id) + '"><span>' + esc(c.campaign || '-') + '<small>' + esc(rng(c.date, c.endDate || c.date)) + (ln.length ? ' · 🔗 ' + esc(ln.map(function (x) { return names[x] || x; }).join(' / ')) : '') + '</small></span><b>' + n2(c.cost) + '</b></button>';
        }).join('') + '</details>';
    }).join('') + '</div>';
  }
  function thAt(v) { v = String(v || ''); return (window.thDay ? window.thDay(v.slice(0, 10)) : v.slice(0, 10)) + ' ' + v.slice(11, 16) + ' น.'; }
  function bindKol() {
    on('[data-kol]', 'click', function (el) { var c = H.data.costs.filter(function (x) { return x.id === el.getAttribute('data-kol'); })[0]; if (c) kolDlg(c); }, $('main'));
    var b = $('mkKolNow'); if (!b) return;
    b.addEventListener('click', function () {
      b.disabled = true; b.textContent = 'กำลังดึงข้อมูลจากชีต…';
      call('mktKolSync', state.token).then(function (r) {
        if (!r.ok) { b.disabled = false; b.textContent = '↻ ดึงข้อมูลตอนนี้'; return toast(r.error || 'ดึงข้อมูลไม่สำเร็จ'); }
        reload('ดึงค่าใช้จ่าย KOL แล้ว ' + r.kol.n + ' รายการ');
      }).catch(function (e) { b.disabled = false; b.textContent = '↻ ดึงข้อมูลตอนนี้'; onServerError(e); });
    });
  }
  function needInfo(p) { return !p.name || !p.condition || p.redeemPct === '' || p.redeemPct == null || p.kolCost === '' || p.kolCost == null; }

  // ==================== คำนวณ ====================
  // ช่วงโปร = สัญญาเดียวกัน (ไฟล์) หรือแคมเปญที่กรอกเอง · ค่าใช้จ่ายที่ลงวันที่ไว้ → แบ่งเข้าช่วงโปรตามจำนวนวันที่ทับกัน
  // ช่วงโปรที่ทับกันในวันเดียวกัน = แบ่งค่าใช้จ่ายวันนั้นเท่า ๆ กัน (ไม่นับซ้ำ) · ค่าใช้จ่ายที่ไม่ระบุ PMA = แบ่งตามสัดส่วนยอดขายของกลุ่ม
  function model(d) {
    var per = {}, list = [];
    var get = function (k) { if (!per[k]) { per[k] = { key: k, start: '', end: '', contract: '', promos: {}, vol: { '32': 0, '33': 0, '': 0 }, red: { '32': 0, '33': 0, '': 0 }, rate: {}, items: [], cost: { '32': {}, '33': {}, '': {} }, files: {} }; list.push(per[k]); } return per[k]; };
    var span = function (P, a, b) { if (a && (!P.start || a < P.start)) P.start = a; if (b && (!P.end || b > P.end)) P.end = b; };
    d.promos.forEach(function (p) { var P = get(p.contract ? 'C' + p.contract : 'M' + p.id); P.contract = p.contract; P.promos[p.pma || ''] = p; span(P, p.startDate, p.endDate); });
    d.sales.forEach(function (s) {
      var P = get('C' + s.contract), g = s.pma || '';
      P.contract = s.contract; span(P, s.startDate, s.endDate);
      P.vol[g] += Number(s.volume) || 0; P.red[g] += Number(s.amount) || 0;
      if (s.unit === '%' && s.rate !== '') P.rate[g] = s.rate;
      P.items.push(s); if (s.file) P.files[s.file] = 1;
      if (!P.detail) P.detail = s.detail;
    });
    list.forEach(function (P) { if (!P.end) P.end = P.start; });
    // ค่าใช้จ่าย
    var outside = {};
    d.costs.forEach(function (c) {
      // ผูกกับแคมเปญไว้ (ผู้ใช้ขอ 14/12/69) → นับเข้าแคมเปญที่ผูกเท่านั้น (หลายแคมเปญ = แบ่งตามยอดขาย)
      var ks = linksOf(c).filter(function (k) { return per[k]; });
      if (ks.length) {
        var cv = Number(c.cost) || 0, w = ks.map(function (k) { var P = per[k]; return P.vol['32'] + P.vol['33'] + P.vol['']; }), tw = w.reduce(function (s2, x) { return s2 + x; }, 0);
        ks.forEach(function (k, i) { var P = per[k], g = c.pma || '', part = tw ? cv * w[i] / tw : cv / ks.length; P.cost[g][c.channel] = (P.cost[g][c.channel] || 0) + part; P.linked = (P.linked || 0) + part; });
        return;
      }
      var a = c.date, b = c.endDate || c.date, n = Math.max(1, dayN(a, b) + 1), perDay = (Number(c.cost) || 0) / n;
      for (var i = 0; i < n && i < 400; i++) {
        var day = addD(a, i), hit = list.filter(function (P) { return P.start && day >= P.start && day <= P.end; });
        if (!hit.length) { outside[c.channel] = (outside[c.channel] || 0) + perDay; continue; }
        hit.forEach(function (P) { var g = c.pma || ''; P.cost[g][c.channel] = (P.cost[g][c.channel] || 0) + perDay / hit.length; });
      }
    });
    // รวมแคมเปญ (ผู้ใช้ขอ 16/12/69): ค่าใช้จ่ายคิดรายแคมเปญย่อยก่อน แล้วรวมตัวเลขทั้งหมดเข้าแคมเปญหลัก (ไม่นับวันที่ว่างระหว่างช่วง)
    var sub = {};
    list.forEach(function (P) { sub[P.key] = P; P.own = { vol: Object.assign({}, P.vol), red: Object.assign({}, P.red), promos: Object.assign({}, P.promos), rate: Object.assign({}, P.rate), start: P.start, end: P.end, key: P.key, contract: P.contract, detail: P.detail, files: Object.assign({}, P.files) }; });
    var alias = {};
    d.promos.forEach(function (p) { var own = p.contract ? 'C' + p.contract : 'M' + p.id, to = String(p.mergeTo || ''); if (to && to !== own && per[to]) alias[own] = to; });
    var root = function (k) { for (var i = 0; i < 8 && alias[k] && alias[k] !== k; i++) k = alias[k]; return k; };
    list = list.filter(function (P) {
      var r = root(P.key); if (r === P.key || !per[r]) return true;
      var T = per[r]; if (!T.subs) T.subs = [T];
      T.subs.push(P);
      ['32', '33', ''].forEach(function (g) {
        T.vol[g] += P.vol[g]; T.red[g] += P.red[g];
        if (T.rate[g] == null && P.rate[g] != null) T.rate[g] = P.rate[g];
        if (!T.promos[g] && P.promos[g]) T.promos[g] = P.promos[g];
        Object.keys(P.cost[g]).forEach(function (c) { T.cost[g][c] = (T.cost[g][c] || 0) + P.cost[g][c]; });
      });
      T.items = T.items.concat(P.items); Object.keys(P.files).forEach(function (f) { T.files[f] = 1; });
      T.linked = (T.linked || 0) + (P.linked || 0);
      span(T, P.start, P.end);
      P.into = r;
      return false;
    });
    list.forEach(function (P) { (P.subs || []).sort(function (x, y) { return String(x.own.start).localeCompare(String(y.own.start)); }); });
    list.sort(function (x, y) { return String(x.start || '9').localeCompare(String(y.start || '9')); });
    // โพสต์ (สถิติจากเพจ) ที่เผยแพร่ในช่วงโปร
    list.forEach(function (P) { P.posts = []; });
    (d.posts || []).forEach(function (o) { list.forEach(function (P) { if ((P.subs || [P]).some(function (S) { var a = S.own.start, b = S.own.end || a; return a && o.date >= a && o.date <= b; })) P.posts.push(o); }); });
    list.forEach(function (P) {
      P.name = function (g) {
        var p = g ? P.promos[g] : (P.promos['32'] || P.promos['33'] || P.promos['']);
        return (p && p.name) || P.detail || (P.contract ? 'สัญญา ' + P.contract : 'แคมเปญ');
      };
    });
    // ชื่อของแคมเปญย่อยแต่ละอัน (หน้าแคมเปญ / หน้าต่างรวม)
    Object.keys(sub).forEach(function (k) {
      var S = sub[k];
      S.ownName = function (g) { var p = g ? S.own.promos[g] : (S.own.promos['32'] || S.own.promos['33'] || S.own.promos['']); return (p && p.name) || S.own.detail || (S.own.contract ? 'สัญญา ' + S.own.contract : 'แคมเปญ'); };
    });
    return { list: list, outside: outside, sub: sub, root: root };
  }
  // ตัวเลขของช่วงโปร 1 ช่วง สำหรับมุมมอง PMA (g = '' = ทั้งหมด)
  function figs(P, g) {
    var groups = g ? [g] : ['32', '33', ''], tv = P.vol['32'] + P.vol['33'] + P.vol[''];
    var vol = 0, red = 0, ch = {}, kolBox = 0, subs = (P.subs || [P]).map(function (S) { return S.own || S; });
    groups.forEach(function (k) {
      // แคมเปญที่รวมไว้: ยอดขาย / Redemption / KOL ในกล่อง คิดทีละแคมเปญย่อยแล้วบวกกัน
      subs.forEach(function (S) {
        vol += S.vol[k];
        var p = S.promos[k], r = S.red[k];
        if (!r && p && p.redeemPct !== '' && p.redeemPct != null) r = S.vol[k] * Number(p.redeemPct) / 100;
        red += r;
        if (p && Number(p.kolCost)) kolBox += Number(p.kolCost);
      });
      CHK.forEach(function (c) { ch[c] = (ch[c] || 0) + (P.cost[k][c] || 0); });
    });
    // ไม่ระบุ PMA → แบ่งตามสัดส่วนยอดขาย (มุมมองทั้งหมดนับเต็ม)
    var share = !g ? 1 : tv ? P.vol[g] / tv : (P.promos[g] ? 1 / Object.keys(P.promos).length : 0);
    if (g) CHK.forEach(function (c) { ch[c] += (P.cost[''][c] || 0) * share; });
    ch.kol = (ch.kol || 0) + kolBox;
    var mkt = CHK.reduce(function (s, c) { return s + (ch[c] || 0); }, 0);
    return { vol: vol, red: red, ch: ch, mkt: mkt, cost: mkt + red, kolBox: kolBox };
  }
  function pctOf(P, g) {
    var p = P.promos[g];
    if (p && p.redeemPct !== '' && p.redeemPct != null) return Number(p.redeemPct);
    return P.rate[g] != null ? Number(P.rate[g]) : null;
  }

  // ==================== Dashboard แคมเปญ (Promotion 7-11) — ผู้ใช้ขอ 18/12/69 แทน Dashboard แคมเปญเดิม ====================
  // ข้อมูลแคมเปญ = แท็บ "Promotion 7-11" ในชีต Data base mkt. (MktPromo711.gs อ่านสด · KOL / Ads ที่ผสานเซลล์ / ตัวเลขซ้ำ หารตาม SKU แล้ว)
  // ยอดขาย = ยอดรวมทุกสินค้าในไฟล์ยอดขายรายวัน PEAK ของทุกวันในช่วงโปร (ผู้ใช้ขอ 18/12/69 ไม่จับคู่ชื่อสินค้า · วันเดียวกันนับครั้งเดียวเมื่อรวมหลายแถว)
  var P7 = H.p711 = { data: null, loading: null };
  var P7C = { sales: '#2563EB', kol: '#7C3AED', ads: '#EA580C', red: '#16A34A' };
  var P7BY = [['camp', 'แคมเปญ'], ['name', 'ชื่อรายการ'], ['group', 'กลุ่ม'], ['sku', 'SKU']];
  function p7Load(quiet) {
    if (P7.loading) return P7.loading;
    if (quiet) call.quiet = true;
    P7.loading = call('mktPromo711', state.token);
    call.quiet = false;
    P7.loading = P7.loading.then(function (d) {
      P7.loading = null;
      // หมี่คลุก / หมี่ชมพู / ก๋วยเตี๋ยว = กลุ่มก๋วยเตี๋ยว (PMA33) เสมอ แม้ในชีตกรอกกลุ่มอื่น (ผู้ใช้ขอ 18/12/69)
      (d.rows || []).forEach(function (o) { if (/ก๋วยเต|หมี่คลุก|หมี่ชมพู/.test(o.sku + ' ' + o.items) && o.group !== 'PMA33') { o.groupSheet = o.group; o.group = 'PMA33'; } });
      P7.data = d; P7.sig = JSON.stringify(d.rows || null); return d;
    }, function (e) { P7.loading = null; throw e; });
    return P7.loading;
  }
  function p7Tone(s) { return String(s || '').replace(/[\u0E48-\u0E4C\u0E47]/g, ''); }
  function p7Key(n) { var k = tKey(String(n || '').replace(/^\s*\d{5,}\s*/, '')); return { core: p7Tone(k.core), w: k.w }; }
  function p7Pack(n) { return /แพ[็๊]?[กค]/.test(String(n || '')); }
  // สินค้าใน PEAK ที่ตรงกับแถวนี้: รายการสินค้าก่อน (มีน้ำหนัก) แล้วชื่อ SKU · ชื่อมีคำว่าแพ็ก = เลือกสินค้าแพ็ก ไม่มี = ไม่เอาสินค้าแพ็ก (ถ้ายังเหลือ)
  function p7Match(d, o) {
    if (!d.p7k) d.p7k = d.pkey.map(function (k) { return { core: p7Tone(k.core), w: k.w }; });
    var hit = function (txt) { var k = p7Key(txt), out = []; if (!k.core) return out; d.p7k.forEach(function (pk, i) { if (tKeyHit(pk, k)) out.push(i); }); return out; };
    // ใช้ชื่อที่เจาะจงกว่า (ตรงกับสินค้าน้อยกว่า) ระหว่าง "รายการสินค้า" กับ "ชื่อ SKU" (18/12/69: ก๋วยเตี๊ยวแพค ตรงทั้งเรือและแห้ง แต่ SKU บอกว่าเรือ)
    var a = hit(o.items), b = hit(o.sku), idx = !a.length ? b : !b.length ? a : b.length < a.length ? b : a;
    var pk = p7Pack(o.sku + ' ' + o.items), f = idx.filter(function (i) { return p7Pack(d.products[i]) === pk; });
    return f.length ? f : idx;
  }
  function p7Calc(o) {
    var d = T.data; o.cost = (o.kol || 0) + (o.ads || 0);
    o.m = null; o.pairs = null;
    if (!d || !d.days || !d.days.length || !o.start) return;
    // ยอดขาย = ยอดรวมทั้งวันในไฟล์ PEAK ทุกวันในช่วงโปร (ผู้ใช้ขอ 18/12/69: ไม่ต้องจับคู่ชื่อสินค้า)
    var pairs = {}, a = o.start, b = o.end || a, nIn = 0, nAll = 0;
    for (var i = 0, n = dayN(a, b) + 1; i < n && i < 400; i++) {
      var iso = addD(a, i), x = d.map[iso]; nAll++;
      if (iso < d.first || iso > d.last) continue;
      nIn++;
      if (x && x.total) pairs[iso] = x.total;
    }
    o.pairs = pairs; o.nIn = nIn; o.nAll = nAll;
  }
  function p7Sum(list) {
    var seen = {}, s = { sales: 0, kol: 0, ads: 0, red: 0, cost: 0, rows: list.length, noMatch: 0, part: 0, hasSales: false };
    list.forEach(function (o) {
      s.kol += o.kol || 0; s.ads += o.ads || 0; s.red += Number(o.red) || 0;
      if (o.pairs) { s.hasSales = true; Object.keys(o.pairs).forEach(function (k) { if (!seen[k]) { seen[k] = 1; s.sales += o.pairs[k]; } }); }
      if (o.m && !o.m.length) s.noMatch++;
      if (o.pairs && o.nIn < o.nAll) s.part++;
    });
    s.cost = s.kol + s.ads; s.all = s.cost + s.red;
    return s;
  }
  function p7Opts(rows, k) { var m = {}; rows.forEach(function (o) { var v = o[k]; if (v) m[v] = (m[v] || 0) + 1; }); return Object.keys(m).sort(function (a, b) { return a.localeCompare(b, 'th'); }); }
  function dash() {
    var q = H.q, head = '<h3>Dashboard แคมเปญ (Promotion 7-11)</h3>';
    if (!P7.data) {
      $('main').innerHTML = head + '<div class="panel"><span class="spinner dark"></span> กำลังอ่านแท็บ Promotion 7-11 จากชีต Data base mkt.</div>';
      p7Load().then(function () { if (state.page === 'mk_dash') dash(); }, function (e) { if (state.page === 'mk_dash') $('main').innerHTML = head + '<div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>' + esc(e.message) + '</b></div></div>'; });
      return;
    }
    var R = P7.data;
    if (!R.ok) { $('main').innerHTML = head + '<div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>อ่านชีตไม่ได้</b><span>' + esc(R.error || '') + '</span></div></div>'; return; }
    if (!T.data && !T.loading) tLoad(true).then(function () { if (state.page === 'mk_dash') { var y = window.scrollY; dash(); window.scrollTo(0, y); } }, function () {});
    var all = R.rows || [];
    all.forEach(p7Calc);
    if (q.p7g == null) q.p7g = ''; if (q.p7n == null) q.p7n = ''; if (q.p7s == null) q.p7s = ''; if (!q.p7by) q.p7by = 'camp';
    var gs = p7Opts(all, 'group');
    if (q.p7g && gs.indexOf(q.p7g) < 0) q.p7g = '';
    var r1 = all.filter(function (o) { return !q.p7g || o.group === q.p7g; }), ns = p7Opts(r1, 'name');
    if (q.p7n && ns.indexOf(q.p7n) < 0) q.p7n = '';
    var r2 = r1.filter(function (o) { return !q.p7n || o.name === q.p7n; }), ss = p7Opts(r2, 'sku');
    if (q.p7s && ss.indexOf(q.p7s) < 0) q.p7s = '';
    var rows = r2.filter(function (o) { return !q.p7s || o.sku === q.p7s; });
    var h = head
      + '<div class="mkp7f noprint">'
      + '<div class="mkp7l">กลุ่ม</div><div class="pchips">' + [''].concat(gs).map(function (g) { return '<button type="button" class="chip' + (q.p7g === g ? ' on' : '') + '" data-p7g="' + esc(g) + '"' + (q.p7g === g ? ' aria-pressed="true"' : '') + '>' + (g ? esc(g) : 'ทุกกลุ่ม') + '</button>'; }).join('') + '</div>'
      + '<label class="mkp7s">ชื่อรายการ<select id="p7n"><option value="">ทุกชื่อรายการ (' + ns.length + ')</option>' + ns.map(function (n) { return '<option' + (q.p7n === n ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label>'
      + '<label class="mkp7s">SKU<select id="p7s"><option value="">ทุก SKU (' + ss.length + ')</option>' + ss.map(function (n) { return '<option' + (q.p7s === n ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label>'
      + '<div class="mkp7l">แสดงกราฟแยกตาม</div><div class="pchips">' + P7BY.map(function (b) { return '<button type="button" class="chip mkcm' + (q.p7by === b[0] ? ' on' : '') + '" data-p7by="' + b[0] + '"' + (q.p7by === b[0] ? ' aria-pressed="true"' : '') + '>' + b[1] + '</button>'; }).join('') + '</div>'
      + ((q.p7g || q.p7n || q.p7s) ? '<button type="button" class="btn btn-line btn-sm" id="p7clr" style="width:auto">✕ ล้างตัวเลือก</button>' : '')
      + '</div>';
    var src = '<div class="mknote noprint">ข้อมูลแคมเปญจากแท็บ <b>' + esc(R.sheet || 'Promotion 7-11') + '</b> ของชีต Data base mkt. (แก้ในชีต ระบบตามเอง) · อ่านล่าสุด ' + esc(dd(R.at)) + ' · <a href="' + esc(R.url) + '" target="_blank" rel="noopener">เปิดชีต ↗</a>'
      + ' · ยอดขาย = ยอดรวมทุกสินค้าในไฟล์ยอดขายรายวัน PEAK ตามช่วงวันโปร' + (T.data && T.data.last ? ' (มีข้อมูล ' + esc(thS(T.data.first)) + ' – ' + esc(thS(T.data.last)) + ')' : T.loading ? ' (กำลังโหลด…)' : ' (ยังไม่ได้นำเข้า — นำเข้าที่หน้า Trend ยอดขายรายวัน)') + '</div>';
    if (!all.length) { $('main').innerHTML = h + '<div class="panel empty"><div><b>แท็บ Promotion 7-11 ยังไม่มีแคมเปญ</b></div><div style="margin-top:6px">ให้ทีมการตลาดกรอกในชีต Data base mkt. แล้วกดเปิดหน้านี้ใหม่</div></div>' + src; p7Bind(); return; }
    var S = p7Sum(rows), pc = function (v, b) { return b ? (Math.round(v / b * 1000) / 10) + '%' : '-'; };
    var tile = function (v, label, color, sub) { return '<div class="kpi" style="--k:' + color + '"><b>' + v + '</b><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; };
    h += '<div class="kpis">'
      + tile(S.hasSales ? bshort(S.sales) : '-', 'ยอดขาย (บาท)', P7C.sales, S.hasSales ? 'ยอดรวมทุกสินค้าใน PEAK ช่วงวันโปร' : 'ยังไม่มียอดรายวัน PEAK')
      + tile(bshort(S.cost), 'ค่าใช้จ่าย KOL + Ads (บาท)', P7C.kol, 'KOL ' + baht(S.kol) + ' · Ads ' + baht(S.ads))
      + tile(bshort(S.red), 'Redemption (บาท)', P7C.red, S.hasSales ? pc(S.red, S.sales) + ' ของยอดขาย' : '')
      + tile(S.hasSales && S.all ? n2(Math.round(S.sales / S.all * 100) / 100) + ' เท่า' : '-', 'ยอดขาย ÷ ค่าใช้จ่ายทั้งหมด', '#B45309', 'ค่าใช้จ่ายทั้งหมด ' + baht(S.all) + ' บาท (' + pc(S.all, S.sales) + ')')
      + '</div>';
    if (S.part) h += '<div class="mkwarn">⚠ ' + S.part + ' แถว ไฟล์ยอดขายรายวัน PEAK มีข้อมูลไม่ครบทุกวันในช่วงโปร — ยอดขายนับเฉพาะวันที่มีในไฟล์ (ดูคอลัมน์ "วันที่มียอด" ในตาราง)</div>';
    // กลุ่มของกราฟ
    var keyOf = { camp: function (o) { return o.name + '|' + o.start + '|' + o.end; }, name: function (o) { return o.name; }, group: function (o) { return o.group || '-'; }, sku: function (o) { return p7Tone(norm(o.sku)); } }[q.p7by];
    var G = {}, order = [];
    rows.forEach(function (o) { var k = keyOf(o); if (!G[k]) { G[k] = { k: k, rows: [] }; order.push(G[k]); } G[k].rows.push(o); });
    order.forEach(function (g) {
      var o = g.rows[0]; g.s = p7Sum(g.rows);
      g.start = g.rows.reduce(function (a, x) { return !a || (x.start && x.start < a) ? x.start : a; }, '');
      g.end = g.rows.reduce(function (a, x) { return x.end > a ? x.end : a; }, '');
      g.title = q.p7by === 'camp' ? o.name : q.p7by === 'name' ? o.name : q.p7by === 'group' ? (o.group || 'ไม่ระบุกลุ่ม') : o.sku;
      g.sub = q.p7by === 'camp' ? rng(o.start, o.end) + (o.group ? ' · ' + o.group : '') + ' · ' + g.rows.length + ' SKU'
        : g.rows.length + ' แถว · ' + rng(g.start, g.end);
    });
    order.sort(q.p7by === 'camp' ? function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; } : function (a, b) { return b.s.sales - a.s.sales || b.s.all - a.s.all; });
    var mx = 1; order.forEach(function (g) { mx = Math.max(mx, g.s.sales, g.s.cost, g.s.red); });
    var bar = function (v, label, segs, color) {
      var hpc = v > 0 ? Math.max(1.5, v / mx * 100) : 0;
      var inner = segs ? segs.filter(function (x) { return x.v > 0; }).map(function (x) { return '<em style="height:' + (x.v / v * 100) + '%;background:' + x.c + '" title="' + esc(x.n + ': ' + baht(x.v) + ' บาท') + '"></em>'; }).join('') : '<em style="height:100%;background:' + color + '"></em>';
      return '<div class="mkb" title="' + esc(label + ': ' + baht(v) + ' บาท') + '"><small>' + (v ? bshort(v) : '0') + '</small><i style="height:' + hpc + '%">' + inner + '</i><span>' + esc(label) + '</span></div>';
    };
    h += '<div class="panel pbox mkcmpbox"><div class="mkhd"><h4>' + icon('mkchart', 18) + ' ยอดขาย · ค่าใช้จ่าย · Redemption แยกตาม' + esc(P7BY.filter(function (b) { return b[0] === q.p7by; })[0][1].replace(/ \(.*\)/, '')) + '</h4></div>'
      + '<div class="mkleg"><span><i style="background:' + P7C.sales + '"></i>ยอดขาย</span><span><i style="background:' + P7C.kol + '"></i>ค่าใช้จ่าย · KOL</span><span><i style="background:' + P7C.ads + '"></i>ค่าใช้จ่าย · Ads</span><span><i style="background:' + P7C.red + '"></i>Redemption</span></div>'
      + '<div class="mkcmp">' + order.map(function (g) {
        var s = g.s, tr = s.sales ? s.all / s.sales * 100 : null, tl = tr == null ? ' na' : tr > 25 ? ' bad' : tr > 15 ? ' warn' : ' ok';
        return '<div class="mkg"><div class="mkbars">' + bar(s.sales, 'ยอดขาย', null, P7C.sales) + bar(s.cost, 'ค่าใช้จ่าย', [{ n: 'KOL', v: s.kol, c: P7C.kol }, { n: 'Ads', v: s.ads, c: P7C.ads }]) + bar(s.red, 'Redemption', null, P7C.red) + '</div>'
          + '<div class="mkgn"><b>' + esc(g.title) + '</b></div><small>' + esc(g.sub) + '</small>'
          + '<div class="mkgtot' + tl + '"><span>ค่าใช้จ่ายทั้งหมด (KOL + Ads + Redemption)</span><b>' + (tr == null ? '-' : (Math.round(tr * 10) / 10) + '%') + '</b><small>' + (tr == null ? 'ไม่มียอดขาย คิด % ไม่ได้' : 'ของยอดขาย') + ' · ' + baht(s.all) + ' บาท</small></div>'
          + '<div class="mkgsum">ยอดขาย <b>' + (s.hasSales ? baht(s.sales) : '-') + '</b><br>KOL ' + baht(s.kol) + ' · Ads ' + baht(s.ads) + '<br>Redemption ' + baht(s.red) + (s.part ? '<br><small>ยอดรายวันมีไม่ครบช่วงโปร ' + s.part + ' แถว</small>' : '') + '</div></div>';
      }).join('') + '</div>'
      + '<div class="mknote">แท่งทุกแท่งใช้สเกลเดียวกัน · เลื่อนซ้าย-ขวาเพื่อดูทั้งหมด · แตะแท่งเพื่อดูตัวเลข</div></div>';
    // ตารางรายแถว
    var cell = function (v, note) { return '<td class="r">' + (v ? baht(v) : '-') + (note ? '<small class="mkp7n">' + esc(note) + '</small>' : '') + '</td>'; };
    h += '<div class="panel pbox"><div class="mkhd"><h4>' + icon('mktag', 18) + ' รายละเอียดแต่ละ SKU (' + rows.length + ' แถว)</h4></div><div class="mkscroll"><table class="mktbl mkp7t"><thead><tr><th>แถวในชีต</th><th>กลุ่ม</th><th>ชื่อรายการ</th><th>ช่วงโปร</th><th>SKU</th><th>วันที่มียอด (PEAK)</th><th class="r">ยอดขาย</th><th class="r">KOL</th><th class="r">Ads</th><th class="r">Redemption</th><th class="r">% ของยอดขาย</th></tr></thead><tbody>'
      + rows.map(function (o) {
        var s = o.pairs ? Object.keys(o.pairs).reduce(function (a, k) { return a + o.pairs[k]; }, 0) : null, all = o.cost + (Number(o.red) || 0);
        var mt = !o.pairs ? '<small>รอยอดรายวัน</small>' : '<span' + (o.nIn < o.nAll ? ' class="mkbad"' : '') + '>' + Object.keys(o.pairs).length + ' / ' + o.nAll + ' วัน</span>';
        return '<tr><td>' + o.row + '</td><td>' + esc(o.group || '-') + '</td><td>' + esc(o.name) + (o.channel ? '<small class="mkp7n">' + esc(o.channel) + '</small>' : '') + '</td><td style="white-space:nowrap">' + rng(o.start, o.end) + '</td><td>' + esc(o.sku) + (o.items && o.items !== o.sku ? '<small class="mkp7n">' + esc(o.items) + '</small>' : '') + '</td><td>' + mt + '</td>'
          + '<td class="r">' + (s == null ? '-' : baht(s)) + '</td>'
          + cell(o.kol, o.kolNote) + cell(o.ads, o.adsNote) + cell(Number(o.red) || 0, '') + '<td class="r">' + (s ? pc(all, s) : '-') + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td colspan="6">รวม ' + rows.length + ' แถว' + (S.hasSales ? ' (วันเดียวกันนับยอดขายครั้งเดียว)' : '') + '</td><td class="r">' + (S.hasSales ? baht(S.sales) : '-') + '</td><td class="r">' + baht(S.kol) + '</td><td class="r">' + baht(S.ads) + '</td><td class="r">' + baht(S.red) + '</td><td class="r">' + (S.hasSales ? pc(S.all, S.sales) : '-') + '</td></tr></tfoot></table></div>'
      + '<div class="mknote">KOL / Ads ที่ผสานเซลล์หลายแถว หรือเป็นตัวเลขเดียวกันหลายแถว = ยอดเดียว หารตามจำนวนชื่อ SKU ที่ไม่ซ้ำ (SKU ที่มีหลายแถวแบ่งเท่ากันในแถวของตัวเอง)</div></div>';
    $('main').innerHTML = h + src + trendSec();
    p7Bind(); trendPage();
  }
  function p7Bind() {
    var q = H.q, m = $('main');
    on('[data-p7g]', 'click', function (el) { q.p7g = el.getAttribute('data-p7g'); dash(); }, m);
    on('[data-p7by]', 'click', function (el) { q.p7by = el.getAttribute('data-p7by'); dash(); }, m);
    on('[data-go]', 'click', function (el) { go(el.getAttribute('data-go')); }, m);
    var n = $('p7n'); if (n) n.addEventListener('change', function () { q.p7n = n.value; q.p7s = ''; dash(); });
    var s = $('p7s'); if (s) s.addEventListener('change', function () { q.p7s = s.value; dash(); });
    var c = $('p7clr'); if (c) c.addEventListener('click', function () { q.p7g = ''; q.p7n = ''; q.p7s = ''; dash(); });
  }
  // กราฟยอดขายรายวัน (Trend) ท้าย Dashboard แคมเปญ (ผู้ใช้ขอ 16/12/69) — ใช้ตัวเดียวกับหน้า Trend
  // ยอดรายวันยังไม่โหลด → โหลดเงียบ ๆ แล้ววาด Dashboard ใหม่ (คงตำแหน่งเลื่อน · ไม่ทับช่องที่กำลังแก้)
  function tDashReload() {
    if (T.data) return;
    tLoad(true).then(function () {
      if (!/^mk_dash/.test(state.page || '') || document.querySelector('#main [data-mkdirty]')) return;
      if (!T.data || !T.data.days || !T.data.days.length) return;
      var y = window.scrollY; dash(); window.scrollTo(0, y);
    }, function () {});
  }
  function trendSec() { tCss(); return '<div class="tdsec"><h3>' + icon('mkchart', 20) + ' Trend ยอดขายรายวัน</h3><button type="button" class="btn btn-line btn-sm noprint" data-go="mk_trend" style="width:auto">เปิดหน้า Trend / นำเข้าไฟล์ ›</button></div><div id="mkTrend"></div>'; }
  // ยอดขายจากไฟล์ยอดขายรายวัน (PEAK) ของแคมเปญ: สินค้าที่ตรงกับรายการในไฟล์โปร (ไม่พบ = ทั้งกลุ่ม PMA) × วันที่ในช่วงโปร (แคมเปญที่รวมไว้ = ทุกช่วงย่อย ไม่นับวันซ้ำ)
  function tCampVol(P, g) {
    var d = T.data; if (!d || !d.days || !d.days.length || !d.first) return null;
    var idx = [], how = '';
    (P.items || []).forEach(function (s) {
      if (g && (s.pma || '') !== g) return;
      var k = tKey(s.product);
      d.products.forEach(function (n, i) { if (idx.indexOf(i) < 0 && tKeyHit(d.pkey[i], k)) idx.push(i); });
    });
    if (idx.length) how = idx.length + ' สินค้าในแคมเปญ';
    else {
      (g ? [g] : ['32', '33'].filter(function (k) { return P.vol[k] || P.promos[k]; })).forEach(function (k) { tSelIdx(d, 'p' + k).forEach(function (i) { if (idx.indexOf(i) < 0) idx.push(i); }); });
      if (!idx.length) return null;
      how = 'ทั้งกลุ่ม ' + (g ? 'PMA ' + g : 'PMA ที่ร่วม') + ' (' + idx.length + ' สินค้า)';
    }
    var sel = 'm' + idx.sort(function (a, b) { return a - b; }).join(','), seen = {}, v = 0, nIn = 0, nAll = 0;
    (P.subs || [P]).forEach(function (S) {
      var o = S.own || S, a = o.start, b = o.end || a; if (!a) return;
      for (var i = 0, n = dayN(a, b) + 1; i < n && i < 400; i++) {
        var iso = addD(a, i); if (seen[iso]) continue; seen[iso] = 1; nAll++;
        if (iso < d.first || iso > d.last) continue;
        nIn++; v += tVal(d, iso, sel) || 0;
      }
    });
    if (!nIn) return null;
    return { v: v, how: how, part: nIn < nAll, last: d.last, idx: idx, days: Object.keys(seen) };
  }
  function dupGroups(M) {
    var nk = function (t) { return String(t || '').replace(/[\s\u0E47-\u0E4C.]/g, '').toLowerCase(); }, G = {}, out = [];
    M.list.forEach(function (P) {
      var pm = Object.keys(P.promos).filter(function (k) { return P.promos[k]; }).sort().join(','), k = nk(P.name('')) + '|' + pm + '|' + P.start + '|' + P.end;
      (G[k] = G[k] || []).push(P);
    });
    Object.keys(G).forEach(function (k) { if (G[k].length > 1) out.push(G[k].sort(function (a, b) { return figs(b, '').vol - figs(a, '').vol; })); });
    return out;
  }
  function mergeDups() {
    var dups = dupGroups(model(H.data)), b = $('mkDupAll');
    if (!dups.length) return;
    ask({ title: 'รวมแคมเปญที่ชื่อและวันที่ตรงกัน ' + dups.length + ' ชุด?', text: dups.map(function (x) { return '• ' + x[0].name('') + ' — ' + x.length + ' ไฟล์ · ' + rngTxt(x[0]); }).join('\n') + '\n\nยอดขาย Redemption ค่าใช้จ่าย จะรวมกันและคำนวณใหม่ · แยกออกได้ที่หน้า "รายละเอียดแคมเปญ"', ok: 'รวมให้ทั้งหมด', cancel: 'ยกเลิก' }).then(function (yes) {
      if (!yes) return;
      if (b) { b.disabled = true; b.textContent = 'กำลังรวม…'; }
      var seq = Promise.resolve(), last = null;
      dups.forEach(function (x, i) {
        seq = seq.then(function () {
          if (b) b.textContent = 'กำลังรวม ' + (i + 1) + ' / ' + dups.length + '…';
          return call('mktMergeCamps', state.token, x.map(function (P) { return P.key; }), x[0].key).then(function (r) { if (!r.ok) throw new Error(r.error || 'รวมไม่สำเร็จ'); last = r; });
        });
      });
      seq.then(function () { H.data.promos = last.promos; H.q.per = ''; toast('รวมแล้ว ' + dups.length + ' ชุด — คำนวณยอดใหม่ทั้งหมด'); dash(); }, function (e) { toast(e.message); reload(); });
    });
  }
  function rngTxt(P) { return P.start ? (window.thDay ? window.thDay(P.start) : P.start) + (P.end && P.end !== P.start ? ' – ' + (window.thDay ? window.thDay(P.end) : P.end) : '') : 'ไม่มีวันที่'; }
  function bindDash() {
    on('[data-pma]', 'click', function (el) { if (dirtyGuard()) return; H.q.pma = el.getAttribute('data-pma'); dash(); }, $('main'));
    on('[data-go]', 'click', function (el) { go(el.getAttribute('data-go')); }, $('main'));
    on('[data-cmode]', 'click', function (el) { if (dirtyGuard()) return; H.q.cmode = el.getAttribute('data-cmode'); dash(); }, $('main'));
    on('[data-ren]', 'click', function (el) { if (dirtyGuard()) return; renDlg(el.getAttribute('data-ren')); }, $('main'));
    on('[data-mrg]', 'click', function (el) { if (dirtyGuard()) return; mergeDlg(el.getAttribute('data-mrg')); }, $('main'));
    on('[data-src]', 'click', function (el) {
      var k = el.getAttribute('data-src'), P = model(H.data).list.filter(function (x) { return x.key === k; })[0];
      if (P) srcDlg(srcContracts(P), P.name(H.q.pma || ''));
    }, $('main'));
    var dpb = $('mkDupAll'); if (dpb) dpb.addEventListener('click', function () { if (dirtyGuard()) return; mergeDups(); });
    on('[data-umrg]', 'click', function (el) { if (dirtyGuard()) return; unmerge(el.getAttribute('data-umrg'), el.hasAttribute('data-all')); }, $('main'));
    var ps = $('mkPer'); if (ps) ps.addEventListener('change', function () { if (dirtyGuard()) { ps.value = H.q.per || ''; return; } H.q.per = ps.value; dash(); });
    bindInfo($('main'));
  }
  // ตั้งชื่อ Campaign จากกล่องเทียบแคมเปญ (ผู้ใช้ขอ 15/12/69) — ช่วงโปรเดียวอาจมีทั้ง PMA 32 / 33
  function renDlg(key) {
    var g = H.q.pma || '', P = model(H.data).list.filter(function (x) { return x.key === key; })[0];
    if (!P) return toast('ไม่พบแคมเปญนี้ — ลองโหลดหน้าใหม่');
    var ps = ['32', '33', ''].filter(function (k) { return (!g || k === g) && P.promos[k] && P.promos[k].id; }).map(function (k) { return P.promos[k]; });
    if (!ps.length) return toast('แคมเปญนี้ยังไม่มีรายละเอียด — เลือก PMA ด้านบนแล้วกรอกในกล่องรายละเอียด');
    openModal({
      title: 'ตั้งชื่อ Campaign', sub: rngTxt(P) + (P.contract ? ' · สัญญา ' + P.contract : ''), icon: 'mktag', color: '#B45309', ok: 'บันทึกชื่อ',
      body: '<div class="mkcard" style="border:0;padding:0">' + ps.map(function (p, i) {
        return '<label>' + (p.pma ? '<span class="mktag" style="--t:' + PMAC[p.pma] + ';margin-right:6px">' + esc(PMA[p.pma]) + '</span>' : '') + 'ชื่อ Campaign *<input id="rnN' + i + '" maxlength="300" value="' + esc(p.name || '') + '" placeholder="เช่น แสตมป์น้ำพริก ส.ค. 69"></label>';
      }).join('') + (P.detail ? '<div class="mknote">ชื่อจากไฟล์: ' + esc(P.detail) + '</div>' : '') + '<div class="mknote">ชื่อนี้ใช้ทุกที่ในระบบ (กราฟ · ตาราง · หน้าแคมเปญ)</div></div>',
      check: function () { for (var i = 0; i < ps.length; i++) if (!$('rnN' + i).value.trim()) { $('rnN' + i).focus(); return 'ใส่ชื่อ Campaign'; } return ''; },
      submit: function () {
        var todo = ps.filter(function (p, i) { return $('rnN' + i).value.trim() !== (p.name || ''); });
        if (!todo.length) { closeModal(); return; }
        var seq = Promise.resolve();
        todo.forEach(function (p) {
          var nm = $('rnN' + ps.indexOf(p)).value.trim();
          seq = seq.then(function () {
            return call('mktSavePromo', state.token, { id: p.id, pma: p.pma, name: nm, condition: p.condition || '', redeemPct: p.redeemPct == null ? '' : p.redeemPct, kolCost: p.kolCost == null ? '' : p.kolCost, note: p.note || '' }).then(function (r) {
              if (!r.ok) throw new Error(r.error || 'บันทึกไม่ได้'); upsert(H.data.promos, r.promo);
            });
          });
        });
        return seq.then(function () { closeModal(); toast('บันทึกชื่อ Campaign แล้ว'); H.render(state.page); }, function (e) { return e.message; });
      },
      onOpen: function () { var e = $('rnN0'); if (e) { e.focus(); e.select(); } }
    });
  }
  function dirtyGuard() {
    var dirty = document.querySelector('#main [data-mkdirty]');
    if (!dirty) return false;
    toast('มีรายละเอียดแคมเปญที่ยังไม่ได้บันทึก — กด "บันทึก" ในกล่องนั้นก่อน');
    dirty.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return true;
  }

  // ---------- กล่องรายละเอียดโปรโมชั่น ----------
  function infoBox(sel, g) {
    var cards = [];
    sel.forEach(function (P) {
      var p = P.promos[g];
      if (!p && !P.vol[g]) return;
      cards.push(infoCard(P, g, p));
    });
    return '<div class="mkbox" style="--p:' + PMAC[g] + '"><h4>' + icon(g === '33' ? 'mkbowl' : 'mkchili', 20) + ' รายละเอียดโปรโมชั่น — ' + esc(PMA[g]) + '</h4>'
      + '<div class="mknote" style="margin:0 0 10px">ช่องสีส้ม = ยังไม่ได้กรอก (ไฟล์ Excel ไม่มีข้อมูลนี้) · % Redemption ใส่ให้จากอัตราในไฟล์แล้ว แก้ได้</div>'
      + (cards.length ? '<div class="mkcards">' + cards.join('') + '</div>' : '<div class="muted">ยังไม่มีแคมเปญของกลุ่มนี้</div>')
      + '<div style="margin-top:10px"><button type="button" class="btn btn-line btn-sm" data-newp="' + g + '" style="width:auto">＋ เพิ่มแคมเปญ ' + esc(PMAS[g]) + ' (ไม่มีไฟล์)</button></div></div>';
  }
  function infoCard(P, g, p) {
    p = p || {};
    var id = p.id || '', fileRate = P.rate[g];
    var v = function (k) { return p[k] == null ? '' : p[k]; };
    var need = function (k) { var x = v(k); return x === '' ? ' need' : ''; };
    return '<form class="mkcard" data-pid="' + esc(id) + '" data-pkey="' + esc(P.key) + '" data-g="' + g + '" novalidate>'
      + '<div class="mkrow"><span class="mktag" style="--t:' + PMAC[g] + '">PMA ' + g + '</span><span class="mkper">' + esc(rngTxt(P)) + (P.contract ? ' · สัญญา ' + esc(P.contract) : ' · กรอกเอง') + '</span></div>'
      + '<label>ชื่อ Campaign<input name="name" maxlength="300" class="' + need('name') + '" value="' + esc(v('name') || P.name(g)) + '"></label>'
      + '<label>เงื่อนไข<textarea name="condition" maxlength="1000" class="' + need('condition') + '" placeholder="เช่น ซื้อครบ 59 บาท รับ 1 แสตมป์">' + esc(v('condition')) + '</textarea></label>'
      + '<div class="mk2"><label>% Redemption' + (fileRate != null ? ' <span class="mkfrom">ในไฟล์ ' + n2(fileRate) + '%</span>' : '') + '<input name="redeemPct" inputmode="decimal" class="' + need('redeemPct') + '" value="' + esc(v('redeemPct')) + '" placeholder="เช่น 1"></label>'
      + '<label>ค่าใช้จ่าย KOL (บาท)<input name="kolCost" inputmode="decimal" class="' + need('kolCost') + '" value="' + esc(v('kolCost') === '' ? '' : n2(v('kolCost'))) + '" placeholder="ไม่มี = 0"></label></div>'
      + '<div class="mkrow" style="justify-content:space-between"><span class="mkst ' + (needInfo(Object.assign({ name: P.name(g) }, p)) ? 'no">⚠ ยังกรอกไม่ครบ' : 'ok">✓ ครบแล้ว') + '</span><button type="submit" class="btn btn-primary btn-sm" style="width:auto">บันทึก</button></div>'
      + '</form>';
  }
  function bindInfo(root) {
    on('form.mkcard', 'input', function (f, e) { f.setAttribute('data-mkdirty', '1'); if (e.target && e.target.value !== '') e.target.classList.remove('need'); }, root);
    on('form.mkcard', 'submit', function (f, e) { e.preventDefault(); savePromo(f); }, root);
    on('[data-newp]', 'click', function (el) { if (dirtyGuard()) return; promoDlg(null, el.getAttribute('data-newp')); }, root);
  }
  function savePromo(f) {
    var g = f.getAttribute('data-g'), id = f.getAttribute('data-pid'), key = f.getAttribute('data-pkey');
    var P = model(H.data).list.filter(function (x) { return x.key === key; })[0];
    var val = function (n) { return f.querySelector('[name="' + n + '"]').value.trim(); };
    var pct = num(val('redeemPct')), kol = num(val('kolCost'));
    if (!val('name')) return toast('ใส่ชื่อ Campaign');
    if (val('redeemPct') && (pct === '' || pct < 0 || pct > 100)) return toast('% Redemption ต้องเป็นตัวเลข 0 – 100');
    if (val('kolCost') && (kol === '' || kol < 0)) return toast('ค่าใช้จ่าย KOL ต้องเป็นตัวเลข');
    var rec = { id: id, pma: g, name: val('name'), condition: val('condition'), redeemPct: pct, kolCost: kol };
    if (!id && P) { rec.startDate = P.start; rec.endDate = P.end; }
    var btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>กำลังบันทึก';
    var go2 = id ? call('mktSavePromo', state.token, rec) : (P && P.contract ? Promise.resolve({ ok: false, error: 'ไม่พบแคมเปญของสัญญานี้ — นำเข้าไฟล์ใหม่' }) : call('mktSavePromo', state.token, rec));
    go2.then(function (r) {
      btn.disabled = false; btn.textContent = 'บันทึก';
      if (!r.ok) return toast(r.error || 'บันทึกไม่ได้');
      f.removeAttribute('data-mkdirty');
      upsert(H.data.promos, r.promo);
      renderNav(); toast('บันทึกรายละเอียดแคมเปญแล้ว');
      if (state.page === 'mk_dash') dash(); else campPage();
    }).catch(function (e) { btn.disabled = false; btn.textContent = 'บันทึก'; onServerError(e); });
  }
  function upsert(a, o) { var i = a.map(function (x) { return x.id; }).indexOf(o.id); if (i >= 0) a[i] = o; else a.push(o); }
  // แคมเปญใหม่ (ไม่มีไฟล์) / แก้แคมเปญจากหน้ารายละเอียดแคมเปญ
  function promoDlg(p, g) {
    p = p || {}; g = p.pma || g || '32';
    var t = H.data.today, manual = !p.id || p.source !== 'ไฟล์';
    openModal({
      title: p.id ? 'แก้รายละเอียดแคมเปญ' : 'เพิ่มแคมเปญ (ไม่มีไฟล์)', sub: p.contract ? 'สัญญา ' + p.contract + ' · ข้อมูลจากไฟล์' : 'กรอกเอง', icon: 'mktag', color: PMAC[g], wide: true,
      ok: 'บันทึก',
      body: '<div class="mkcard" style="border:0;padding:0">'
        + (manual ? '<label>กลุ่ม PMA<select id="pdG" style="min-height:44px;border:1.5px solid var(--line);border-radius:10px;font:inherit;padding:0 8px"><option value="32"' + (g === '32' ? ' selected' : '') + '>' + PMA['32'] + '</option><option value="33"' + (g === '33' ? ' selected' : '') + '>' + PMA['33'] + '</option></select></label>' : '<div><span class="mktag" style="--t:' + PMAC[g] + '">' + esc(PMA[g] || 'ไม่ระบุกลุ่ม') + '</span></div>')
        + '<label>ชื่อ Campaign *<input id="pdN" maxlength="300" value="' + esc(p.name || '') + '"></label>'
        + '<div class="mk2"><label>เริ่มโปร *<input type="date" id="pdS" value="' + esc(p.startDate || t) + '"></label><label>สิ้นสุดโปร *<input type="date" id="pdE" value="' + esc(p.endDate || t) + '"></label></div>'
        + '<label>เงื่อนไข<textarea id="pdC" maxlength="1000">' + esc(p.condition || '') + '</textarea></label>'
        + '<div class="mk2"><label>% Redemption<input id="pdR" inputmode="decimal" value="' + esc(p.redeemPct == null ? '' : p.redeemPct) + '"></label><label>ค่าใช้จ่าย KOL (บาท)<input id="pdK" inputmode="decimal" value="' + esc(p.kolCost == null ? '' : p.kolCost) + '"></label></div>'
        + '<label>หมายเหตุ<textarea id="pdNo" maxlength="1000">' + esc(p.note || '') + '</textarea></label></div>'
        + (p.id && manual ? '<div style="margin-top:12px"><button type="button" class="btn btn-line btn-sm" id="pdDel" style="width:auto;color:#b91c1c;border-color:#fecaca">ลบแคมเปญนี้</button></div>' : ''),
      check: function () {
        if (!$('pdN').value.trim()) return 'ใส่ชื่อ Campaign';
        if (!$('pdS').value || !$('pdE').value) return 'ใส่วันที่เริ่ม และวันที่สิ้นสุดโปร';
        if ($('pdE').value < $('pdS').value) return 'วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม';
        var r = $('pdR').value.trim(); if (r && (num(r) === '' || num(r) < 0 || num(r) > 100)) return '% Redemption ต้องเป็นตัวเลข 0 – 100';
        var k = $('pdK').value.trim(); if (k && (num(k) === '' || num(k) < 0)) return 'ค่าใช้จ่าย KOL ต้องเป็นตัวเลข';
        return '';
      },
      submit: function () {
        return call('mktSavePromo', state.token, { id: p.id || '', pma: $('pdG') ? $('pdG').value : g, name: $('pdN').value, startDate: $('pdS').value, endDate: $('pdE').value,
          condition: $('pdC').value, redeemPct: num($('pdR').value), kolCost: num($('pdK').value), note: $('pdNo').value }).then(function (r) {
          if (!r.ok) return r.error;
          closeModal(); upsert(H.data.promos, r.promo); renderNav(); toast('บันทึกแคมเปญแล้ว'); H.render(state.page);
        });
      },
      onOpen: function () {
        var del = $('pdDel');
        if (del) del.addEventListener('click', function () {
          ask({ title: 'ลบแคมเปญ "' + (p.name || '') + '"?', text: 'ลบรายละเอียดแคมเปญนี้ออกจากระบบ (ค่าใช้จ่ายที่นำเข้าไว้ไม่ถูกลบ)', ok: 'ลบแคมเปญ', tone: 'danger' }).then(function (yes) {
            if (!yes) return;
            call('mktDeletePromo', state.token, p.id).then(function (r) {
              if (!r.ok) return toast(r.error);
              closeModal(); H.data.promos = H.data.promos.filter(function (x) { return x.id !== p.id; }); renderNav(); toast('ลบแคมเปญแล้ว'); H.render(state.page);
            }).catch(onServerError);
          });
        });
      }
    });
  }

  // ---------- ตัววาด Dashboard ----------
  // opt = { pma ('' | '32' | '33'), per (key ช่วงโปร หรือ ''), M }
  H.dashHtml = function (d, opt) {
    opt = opt || {};
    var M = opt.M || model(d), g = opt.pma || '', sel = M.list.filter(function (P) { return (!opt.per || P.key === opt.per) && (!g || P.vol[g] || P.promos[g]); });
    var F = sel.map(function (P) { return { P: P, f: figs(P, g) }; });
    // ยอดขายช่วงโปร = ยอดขายจากไฟล์ยอดขายรายวัน (PEAK) ในช่วงวันที่โปร (ผู้ใช้ขอ 16/12/69) · ไม่มีข้อมูลรายวันช่วงนั้น = ใช้ยอดจากไฟล์โปรเหมือนเดิม
    var nTv = 0;
    F.forEach(function (x) { var r = tCampVol(x.P, g); if (r) { x.f.fileVol = x.f.vol; x.f.vol = r.v; x.f.cost = x.f.mkt + x.f.red; x.f.tv = r; nTv++; } });
    var tot = { vol: 0, red: 0, mkt: 0, cost: 0, ch: {} };
    var dup = 0;
    if (nTv) {
      // ยอดรวม: วัน × สินค้าเดียวกันนับครั้งเดียว (แคมเปญที่ช่วงวันซ้อนกันใช้ยอดรายวันชุดเดียวกัน)
      var U = {}, td = T.data, uv = 0;
      F.forEach(function (x) { if (!x.f.tv) return; x.f.tv.days.forEach(function (iso) { var o = U[iso] || (U[iso] = {}); x.f.tv.idx.forEach(function (i) { if (o[i]) dup = 1; o[i] = 1; }); }); });
      Object.keys(U).forEach(function (iso) { var r0 = td.map[iso]; if (r0) Object.keys(U[iso]).forEach(function (i) { uv += r0.v[i] || 0; }); });
    }
    F.forEach(function (x) { tot.vol += x.f.tv ? 0 : x.f.vol; tot.red += x.f.red; tot.mkt += x.f.mkt; tot.cost += x.f.cost; CHK.forEach(function (c) { tot.ch[c] = (tot.ch[c] || 0) + (x.f.ch[c] || 0); }); });
    if (nTv) tot.vol += uv;
    var roas = tot.cost ? tot.vol / tot.cost : 0;
    var tile = function (v, label, color, sub) { return '<div class="kpi" style="--k:' + color + '"><b>' + v + '</b><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; };
    var mx = function (arr) { return Math.max.apply(null, arr.concat([1])); };
    var leg = function (items) { return '<div class="mkleg">' + items.map(function (x) { return '<span><i style="background:' + x[1] + '"></i>' + esc(x[0]) + '</span>'; }).join('') + '</div>'; };
    var gl = g ? [g] : ['32', '33'];
    if (!g && F.some(function (x) { return x.P.vol['']; })) gl.push('');
    var outTot = CHK.reduce(function (s, c) { return s + (M.outside[c] || 0); }, 0);
    var h = '<div class="kpis">'
      + tile(bshort(tot.vol), 'ยอดขายช่วงโปร (บาท)', g ? PMAC[g] : '#B45309', sel.length + ' ช่วงโปรโมชั่น' + (g ? ' · ' + PMAS[g] : '') + (nTv ? ' · จากยอดขายรายวัน' : ''))
      + tile(bshort(tot.mkt), 'ค่าใช้จ่ายการตลาด (บาท)', '#7C3AED', CHK.filter(function (c) { return tot.ch[c] > 0; }).map(function (c) { return CH[c] + ' ' + bshort(tot.ch[c]); }).join(' · ') || 'ยังไม่มีค่าใช้จ่าย')
      + tile(bshort(tot.red), 'Redemption (บาท)', RED, tot.vol ? (Math.round(tot.red / tot.vol * 10000) / 100) + '% ของยอดขาย' : '')
      + tile(roas ? n2(Math.round(roas * 100) / 100) : '-', 'ยอดขาย ต่อค่าใช้จ่าย 1 บาท', roas >= 5 ? '#16A34A' : roas >= 2 ? '#D97706' : '#DC2626', 'ค่าใช้จ่ายรวม Redemption ' + bshort(tot.cost) + ' บาท')
      + '</div>';
    if (nTv) h += '<div class="mkhint">📈 ยอดขายช่วงโปร (การ์ดด้านบน · กราฟเทียบแต่ละแคมเปญ · วิเคราะห์) ใช้<b>ยอดขายจากไฟล์ยอดขายรายวัน (PEAK)</b> ของสินค้าในแคมเปญ ตามวันที่เริ่ม–จบโปร' + (dup ? ' · แคมเปญที่ช่วงวันซ้อนกันและมีสินค้าเดียวกัน จะเห็นยอดขายเท่ากัน (ยอดรายวันแยกตามแคมเปญไม่ได้) — การ์ดยอดรวมนับแต่ละวันครั้งเดียว' : '') + (nTv < F.length ? ' · ' + (F.length - nTv) + ' แคมเปญไม่มียอดรายวันในช่วงนั้น จึงใช้ยอดจากไฟล์โปร' : '') + '</div>';
    var estN = F.filter(function (x) { return !x.f.tv && x.P.items.some(function (s) { return /ประมาณการ/.test(s.kindText || '') && (!g || (s.pma || '') === g); }); }).length;
    if (estN) h += '<div class="mkhint">≈ ยอดขาย ' + estN + ' ช่วงโปรมาจากไฟล์ค่า REDEMPTION / แสตมป์ ซึ่งไม่มียอดขายเป็นบาท — ระบบประมาณจาก จำนวนที่ขาย × ราคาโปร</div>';
    if (outTot > 0 && !opt.per) h += '<div class="mkhint">ℹ️ ค่าใช้จ่ายที่อยู่นอกช่วงโปรโมชั่น ' + baht(outTot) + ' บาท ไม่ได้นับในตัวเลขด้านบน</div>';
    // เทียบแต่ละแคมเปญ: ยอดขาย · Redemption · ค่าใช้จ่ายการตลาด + วิเคราะห์ (ผู้ใช้ขอ 14/12/69)
    h += cmpBox(F, g, !!opt.click) + insightBox(F, g, tot);

    // ① ยอดขายแต่ละช่วงโปร
    var vmax = mx(F.map(function (x) { return x.f.vol; }));
    h += '<div class="pgrid"><div class="panel pbox"><h4>' + icon('mkchart', 18) + ' ① ยอดขายสินค้าในแต่ละช่วงโปรโมชั่น</h4>'
      + leg(gl.map(function (k) { return [k ? 'PMA ' + k + ' ' + PMAS[k] : PMAS[k], PMAC[k]]; }))
      + (F.length ? F.map(function (x, i) {
        var P = x.P, prev = F[i - 1];
        var seg = gl.map(function (k) { return P.vol[k] ? '<em style="width:' + (P.vol[k] / vmax * 100) + '%;background:' + PMAC[k] + '" title="' + esc((k ? 'PMA ' + k : 'อื่น ๆ') + ': ' + baht(P.vol[k]) + ' บาท') + '"></em>' : ''; }).join('');
        var dl = prev && prev.f.vol && window.DCH ? ' ' + window.DCH.delta(x.f.vol, prev.f.vol, { label: '' }) : '';
        return '<div class="mkbr"><span>' + esc(P.name(g)) + '<small>' + esc(rngTxt(P)) + '</small></span><i>' + seg + '</i><b>' + baht(x.f.vol) + '<small>บาท' + dl + '</small></b></div>';
      }).join('') : '<div class="muted">ยังไม่มีข้อมูล</div>')
      + '<div class="mknote">ยอดซื้อ (Purchase Volume) จากไฟล์ Report Stamp ของ 7-Eleven</div></div>';

    // ② ค่าใช้จ่ายการตลาด
    var cmax = mx(F.map(function (x) { return x.f.mkt; }));
    var donut = window.DCH ? window.DCH.donut(CHK.map(function (c) { return { name: CH[c], n: Math.round(tot.ch[c] || 0), color: CHC[c] }; }), { sub: 'บาท', unit: ' บาท', title: 'ค่าใช้จ่ายแยกช่องทาง', max: 6, center: bshort(tot.mkt), empty: 'ยังไม่มีค่าใช้จ่าย' }) : '';
    h += '<div class="panel pbox"><h4>' + icon('mkcoin', 18) + ' ② ค่าใช้จ่ายการตลาด KOL · Ad Facebook · ป้ายสื่อ</h4>' + donut
      + '<div class="xsub2" style="margin-top:12px">แยกตามช่วงโปรโมชั่น</div>' + leg(CHK.filter(function (c) { return tot.ch[c] > 0; }).map(function (c) { return [CH[c], CHC[c]]; }))
      + (F.length && tot.mkt ? F.map(function (x) {
        var seg = CHK.map(function (c) { var v = x.f.ch[c] || 0; return v ? '<em style="width:' + (v / cmax * 100) + '%;background:' + CHC[c] + '" title="' + esc(CH[c] + ': ' + baht(v) + ' บาท') + '"></em>' : ''; }).join('');
        return '<div class="mkbr"><span>' + esc(x.P.name(g)) + '<small>' + esc(rngTxt(x.P)) + '</small></span><i>' + seg + '</i><b>' + baht(x.f.mkt) + '<small>บาท</small></b></div>';
      }).join('') : '<div class="muted">ยังไม่มีค่าใช้จ่ายในช่วงโปร — นำเข้าไฟล์ค่าโฆษณา หรือกรอกค่าใช้จ่าย KOL ในกล่องรายละเอียด</div>')
      + (g ? '<div class="mknote">ค่าใช้จ่ายที่ไม่ได้ระบุกลุ่ม PMA แบ่งตามสัดส่วนยอดขายของกลุ่มในช่วงโปรนั้น</div>' : '') + '</div>';

    // ③ Redemption
    var rmax = mx(F.map(function (x) { return x.f.red; }));
    h += '<div class="panel pbox"><h4>' + icon('mkgift', 18) + ' ③ Redemption</h4>'
      + (F.length && tot.red ? F.map(function (x) {
        var P = x.P, pc = gl.map(function (k) { var v = pctOf(P, k); return v != null && (P.vol[k] || P.promos[k]) ? (g ? '' : 'PMA ' + k + ' ') + n2(v) + '%' : ''; }).filter(String).join(' · ');
        return '<div class="mkbr"><span>' + esc(P.name(g)) + '<small>' + esc(rngTxt(P)) + (pc ? ' · ' + esc(pc) : '') + '</small></span><i><em style="width:' + (x.f.red / rmax * 100) + '%;background:' + RED + '"></em></i><b>' + baht(x.f.red) + '<small>' + (x.f.vol ? (Math.round(x.f.red / x.f.vol * 10000) / 100) + '% ของยอดขาย' : 'บาท') + '</small></b></div>';
      }).join('') : '<div class="muted">ยังไม่มี Redemption</div>')
      + '<div class="mknote">ค่าสนับสนุนแสตมป์ (Amount per Product) จากไฟล์ · แคมเปญที่ไม่มีไฟล์ คิดจากยอดขาย × % Redemption</div></div>';

    // ④ / ⑤ กลุ่มสินค้า
    if (!g || g === '32') h += prodBox(sel, '32');
    if (!g || g === '33') h += prodBox(sel, '33');
    h += '</div>';

    // ค่าโฆษณารายวัน (ข้อมูลรายวันจากไฟล์)
    h += dailyBox(d, sel, g);
    h += postBox(d, sel, !!opt.per);

    // ตารางสรุปทุกแคมเปญ
    h += '<div class="panel pbox" style="margin-top:16px"><h4>' + icon('mktag', 18) + ' สรุปแต่ละช่วงโปรโมชั่น' + (g ? ' — ' + esc(PMA[g]) : '') + '</h4><div class="mkscroll"><table class="mktbl"><thead><tr><th>ช่วงโปรโมชั่น</th><th>ชื่อ Campaign</th><th class="r">ยอดขาย</th>'
      + CHK.map(function (c) { return '<th class="r">' + CH[c] + '</th>'; }).join('') + '<th class="r">Redemption</th><th class="r">ค่าใช้จ่ายรวม</th><th class="r">% ของยอดขาย</th><th class="r">ยอดขาย ÷ ค่าใช้จ่าย</th></tr></thead><tbody>'
      + F.map(function (x) {
        return '<tr><td>' + esc(rngTxt(x.P)) + '</td><td>' + esc(x.P.name(g)) + '</td><td class="r">' + baht(x.f.vol) + '</td>' + CHK.map(function (c) { return '<td class="r">' + (x.f.ch[c] ? baht(x.f.ch[c]) : '-') + '</td>'; }).join('')
          + '<td class="r">' + baht(x.f.red) + '</td><td class="r">' + baht(x.f.cost) + '</td><td class="r">' + pctOf(x.f.cost, x.f.vol) + '</td><td class="r">' + (x.f.cost ? n2(Math.round(x.f.vol / x.f.cost * 100) / 100) : '-') + '</td></tr>';
      }).join('')
      + '</tbody><tfoot><tr><td colspan="2">รวม</td><td class="r">' + baht(tot.vol) + '</td>' + CHK.map(function (c) { return '<td class="r">' + (tot.ch[c] ? baht(tot.ch[c]) : '-') + '</td>'; }).join('')
      + '<td class="r">' + baht(tot.red) + '</td><td class="r">' + baht(tot.cost) + '</td><td class="r">' + pctOf(tot.cost, tot.vol) + '</td><td class="r">' + (tot.cost ? n2(Math.round(roas * 100) / 100) : '-') + '</td></tr></tfoot></table></div>'
      + '<div class="mknote">ค่าใช้จ่ายรวม = ค่าใช้จ่ายการตลาดทุกช่องทาง + Redemption · ค่า KOL = ช่องในกล่องรายละเอียด + KOL ที่นำเข้าจากไฟล์ (กรอกที่เดียวพอ)</div></div>';
    return h;
  };
  // ---------- กราฟแท่งเทียบแต่ละแคมเปญ ----------
  // แต่ละแคมเปญ = 3 แท่ง ยอดขาย / Redemption / ค่าใช้จ่ายการตลาด (สเกลเดียวกัน) · "เฉพาะค่าใช้จ่าย" = ขยายสเกลดูค่าใช้จ่ายชัด ๆ (ค่าการตลาดแยกสีตามช่องทาง)
  function pctOf(a, b) { return b ? (Math.round(a / b * 1000) / 10) + '%' : '-'; }
  // แคมเปญที่รวมไว้ (ผู้ใช้ขอ 16/12/69) — แสดงรายการย่อย + ปุ่มแยกออก
  function mergedList(P, g, ck) {
    // ผู้ใช้ขอ 16/12/69: Dashboard แสดงเฉพาะยอดที่รวมแล้ว ไม่แสดงแคมเปญเดิม — แยกออกได้ที่หน้า "รายละเอียดแคมเปญ"
    if (!P.subs) return '';
    // ผู้ใช้ขอ 16/12/69: เอาหมายเหตุ Redemption เท่ากัน / ต่างกันออกจาก Dashboard (ยังมีในหน้ารายละเอียดแคมเปญ + หน้าต่างรวม)
    return '<div class="mkmgt">🔗 ยอดรวมจาก ' + P.subs.length + ' ไฟล์</div>';
  }
  // ---------- ดูไฟล์ยอดขายที่นำเข้า (ผู้ใช้ขอ 16/12/69) ----------
  // ไฟล์ต้นฉบับเก็บใน Drive ของฝ่าย (ไม่แชร์ลิงก์) ตอนนำเข้า → เปิดผ่าน mktSrcFile แล้วแสดงทุกแท็บเป็นตารางในหน้าเว็บ
  // ไฟล์ที่นำเข้าก่อน 16/12/69 ไม่มีต้นฉบับ → แสดงข้อมูลที่ระบบอ่านได้ + บอกให้นำเข้าไฟล์เดิมอีกครั้ง
  var SRC = {};
  function srcContracts(P) {
    var out = [];
    (P.subs || [P]).forEach(function (S) { var c = (S.own || S).contract; if (c && out.indexOf(c) < 0) out.push(String(c)); });
    return out.filter(function (c) { return H.data.sales.some(function (x) { return String(x.contract) === c; }); });
  }
  function b64Of(f) {
    return new Promise(function (ok, fail) {
      var fr = new FileReader();
      fr.onerror = function () { fail(new Error('อ่านไฟล์ไม่ได้')); };
      fr.onload = function () { ok(String(fr.result).replace(/^data:[^,]*,/, '')); };
      fr.readAsDataURL(f);
    });
  }
  // เก็บไฟล์ต้นฉบับก่อนบันทึกยอดขาย · เก็บไม่ได้ = นำเข้าข้อมูลต่อ (แค่ไม่มีไฟล์ให้เปิด)
  function keepSrc(x) {
    if (!x.f) return Promise.resolve('');
    if (x.srcId) return Promise.resolve(x.srcId);
    if (x.f.size > 15 * 1048576) { toast('ไฟล์ ' + x.name + ' ใหญ่เกิน 15 MB — นำเข้าข้อมูลได้ แต่ไม่ได้เก็บไฟล์ต้นฉบับ'); return Promise.resolve(''); }
    return b64Of(x.f).then(function (b) { return call('mktUploadSrc', state.token, x.name, b); })
      .then(function (r) { if (r && r.ok) { x.srcId = r.id; return r.id; } toast((r && r.error) || 'เก็บไฟล์ต้นฉบับไม่ได้'); return ''; })
      .catch(function () { toast('เก็บไฟล์ต้นฉบับไม่ได้ — นำเข้าข้อมูลต่อ'); return ''; });
  }
  function srcLoad(id) {
    if (SRC[id]) return SRC[id];
    SRC[id] = call('mktSrcFile', state.token, id).then(function (r) {
      if (!r.ok) throw new Error(r.error || 'เปิดไฟล์ไม่ได้');
      var bin = atob(r.b64), u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return readBytes(u8, r.name).then(function (sheets) { return { name: r.name, u8: u8, sheets: sheets }; });
    });
    SRC[id].catch(function () { delete SRC[id]; });
    return SRC[id];
  }
  function colName(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function cellTxt(v) {
    if (v == null || v === '') return '';
    if (v instanceof Date && !isNaN(v)) return dd(toIso(v));
    if (typeof v === 'number') return Math.abs(v) >= 1000 || v % 1 ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(v);
    return String(v);
  }
  function sheetHtml(aoa) {
    var MAXR = 600, MAXC = 40, nc = 0;
    aoa.slice(0, MAXR).forEach(function (r) { var k = r.length; while (k > 0 && (r[k - 1] === '' || r[k - 1] == null)) k--; nc = Math.max(nc, k); });
    nc = Math.min(nc, MAXC);
    if (!nc) return '<div class="muted">แท็บนี้ไม่มีข้อมูล</div>';
    var h = '<div class="mksx"><table><thead><tr><th></th>';
    for (var c = 0; c < nc; c++) h += '<th>' + colName(c) + '</th>';
    h += '</tr></thead><tbody>';
    aoa.slice(0, MAXR).forEach(function (r, i) {
      h += '<tr><th>' + (i + 1) + '</th>';
      for (var c2 = 0; c2 < nc; c2++) { var v = r[c2], t = cellTxt(v); h += '<td' + (typeof v === 'number' ? ' class="n"' : '') + (t.length > 40 ? ' title="' + esc(t) + '"' : '') + '>' + esc(t) + '</td>'; }
      h += '</tr>';
    });
    return h + '</tbody></table></div>' + (aoa.length > MAXR ? '<div class="mknote">แสดง ' + MAXR + ' แถวแรกจาก ' + aoa.length + ' แถว — ดาวน์โหลดไฟล์เพื่อดูทั้งหมด</div>' : '');
  }
  function dataHtml(rows) {
    var rd = rows.some(function (x) { return x.qty !== '' && x.qty != null; });
    var tv = 0, ta = 0, tq = 0;
    var h = '<div class="mksx mksd"><table><thead><tr><th>รหัสสินค้า</th><th>ชื่อสินค้า</th><th>PMA</th>' + (rd ? '<th>จำนวน</th>' : '') + '<th>ยอดขาย (บาท)</th><th>อัตรา</th><th>Redemption (บาท)</th></tr></thead><tbody>';
    rows.forEach(function (x) {
      tv += Number(x.volume) || 0; ta += Number(x.amount) || 0; tq += Number(x.qty) || 0;
      h += '<tr><td>' + esc(x.code) + '</td><td class="w">' + esc(x.product) + '</td><td>' + esc(x.pma || '-') + '</td>' + (rd ? '<td class="n">' + (x.qty === '' ? '-' : n2(x.qty)) + '</td>' : '')
        + '<td class="n">' + (x.volume === '' ? '-' : baht(x.volume)) + '</td><td class="n">' + (x.rate === '' ? '-' : n2(x.rate) + ' ' + esc(x.unit || '')) + '</td><td class="n">' + baht(x.amount) + '</td></tr>';
    });
    return h + '</tbody><tfoot><tr><td colspan="3"><b>รวม ' + rows.length + ' สินค้า</b></td>' + (rd ? '<td class="n"><b>' + n2(tq) + '</b></td>' : '') + '<td class="n"><b>' + baht(tv) + '</b></td><td></td><td class="n"><b>' + baht(ta) + '</b></td></tr></tfoot></table></div>';
  }
  function srcDlg(contracts, title) {
    var st = { ci: 0, view: '', si: 0 };
    var info = function () {
      var c = contracts[st.ci], rows = H.data.sales.filter(function (x) { return String(x.contract) === c; });
      var ids = []; rows.forEach(function (x) { if (x.srcId && ids.indexOf(x.srcId) < 0) ids.push(x.srcId); });
      var files = []; rows.forEach(function (x) { if (x.file && files.indexOf(x.file) < 0) files.push(x.file); });
      return { c: c, rows: rows, id: ids[0] || '', files: files, at: rows.reduce(function (a, x) { return x.importedAt > a ? x.importedAt : a; }, ''), r0: rows[0] || {} };
    };
    var draw = function () {
      var I = info(), box = $('mkSrcBox'); if (!box) return;
      if (!st.view) st.view = I.id ? 'src' : 'data';
      var h = contracts.length > 1 ? '<div class="pchips" style="margin:0 0 10px">' + contracts.map(function (c, i) { return '<button type="button" class="chip' + (i === st.ci ? ' on' : '') + '" data-sci="' + i + '"' + (i === st.ci ? ' aria-pressed="true"' : '') + '>สัญญา ' + esc(c) + '</button>'; }).join('') + '</div>' : '';
      h += '<div class="mksi"><b>📄 ' + esc(I.files.join(', ') || 'ไม่ทราบชื่อไฟล์') + '</b><small>สัญญา ' + esc(I.c) + ' · ' + esc(rng(I.r0.startDate, I.r0.endDate)) + ' · ' + I.rows.length + ' สินค้า' + (I.at ? ' · นำเข้าเมื่อ ' + dd(I.at) : '') + '</small></div>';
      h += '<div class="pchips" style="margin:8px 0">' + [['src', 'ไฟล์ต้นฉบับ'], ['data', 'ข้อมูลที่ระบบอ่านได้']].map(function (v) { return '<button type="button" class="chip' + (st.view === v[0] ? ' on' : '') + '" data-sview="' + v[0] + '"' + (st.view === v[0] ? ' aria-pressed="true"' : '') + '>' + v[1] + '</button>'; }).join('') + '</div><div id="mkSrcIn"></div>';
      box.innerHTML = h;
      on('[data-sci]', 'click', function (el) { st.ci = +el.getAttribute('data-sci'); st.view = ''; st.si = 0; draw(); }, box);
      on('[data-sview]', 'click', function (el) { st.view = el.getAttribute('data-sview'); draw(); }, box);
      var inn = $('mkSrcIn');
      if (st.view === 'data') { inn.innerHTML = dataHtml(I.rows); return; }
      if (!I.id) { inn.innerHTML = '<div class="mkempty">ไฟล์นี้นำเข้าก่อน 16 ธ.ค. 69 ระบบยังไม่ได้เก็บไฟล์ต้นฉบับไว้<br><small>ถ้าต้องการเปิดไฟล์ ให้นำเข้าไฟล์เดิมอีกครั้งที่หน้า "นำเข้าไฟล์" — ข้อมูลจะแทนที่ของเดิม ไม่นับซ้ำ · ดูตัวเลขที่ระบบอ่านได้ที่ "ข้อมูลที่ระบบอ่านได้"</small></div>'; return; }
      inn.innerHTML = '<div class="mkempty"><span class="spinner"></span> กำลังเปิดไฟล์…</div>';
      var id = I.id;
      srcLoad(id).then(function (F) {
        if (!$('mkSrcIn') || info().id !== id || st.view !== 'src') return;
        if (st.si >= F.sheets.length) st.si = 0;
        var sh = F.sheets[st.si] || { aoa: [] };
        $('mkSrcIn').innerHTML = '<div class="mkrow" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">'
          + (F.sheets.length > 1 ? '<div class="pchips" style="margin:0">' + F.sheets.map(function (x, i) { return '<button type="button" class="chip' + (i === st.si ? ' on' : '') + '" data-ssi="' + i + '">' + esc(x.name || 'แท็บ ' + (i + 1)) + '</button>'; }).join('') + '</div>' : '<span class="muted">' + esc(sh.name || '') + '</span>')
          + '<button type="button" class="btn btn-line btn-sm" id="mkSrcDl" style="width:auto">⬇ ดาวน์โหลดไฟล์</button></div>' + sheetHtml(sh.aoa);
        on('[data-ssi]', 'click', function (el) { st.si = +el.getAttribute('data-ssi'); draw(); }, $('mkSrcIn'));
        $('mkSrcDl').addEventListener('click', function () {
          var a = document.createElement('a'), u = URL.createObjectURL(new Blob([F.u8], { type: 'application/octet-stream' }));
          a.href = u; a.download = F.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
        });
      }).catch(function (e) {
        if ($('mkSrcIn') && st.view === 'src') $('mkSrcIn').innerHTML = '<div class="mkempty">' + esc(e.message || 'เปิดไฟล์ไม่ได้') + '<br><button type="button" class="btn btn-line btn-sm" id="mkSrcRe" style="width:auto;margin-top:8px">ลองอีกครั้ง</button></div>';
        var b = $('mkSrcRe'); if (b) b.addEventListener('click', draw);
      });
    };
    openModal({ title: 'ไฟล์ยอดขายที่นำเข้า', sub: title || '', icon: 'mkup', color: '#B45309', ok: 'ปิด', noCancel: true, wide: true,
      body: '<div id="mkSrcBox"></div>', onOpen: draw });
  }
  // % Redemption ของแต่ละไฟล์ที่รวมกัน เท่ากันหรือต่างกัน (ผู้ใช้ขอ 16/12/69)
  // ใช้ % ที่กรอก / ในไฟล์ · ถ้าไม่มี ใช้ Redemption ÷ ยอดขายจริงของไฟล์นั้น
  function subPct(S, g) {
    var o = S.own || S, gs = g ? [g] : ['32', '33', ''], out = [];
    gs.forEach(function (k) {
      if (!o.vol[k] && !o.promos[k]) return;
      var p = o.promos[k], v = p && p.redeemPct !== '' && p.redeemPct != null ? Number(p.redeemPct) : o.rate && o.rate[k] != null ? Number(o.rate[k]) : o.vol[k] ? Math.round(o.red[k] / o.vol[k] * 10000) / 100 : null;
      if (v != null) out.push([k, n2(v) + '%']);
    });
    return out.map(function (x) { return (out.length > 1 ? 'PMA ' + (x[0] || '-') + ' ' : '') + x[1]; }).join(' · ') || 'ไม่มีข้อมูล';
  }
  function redRemark(subs, g) {
    if (!subs || subs.length < 2) return '';
    var L = subs.map(function (S) { return { n: S.ownName ? S.ownName(g) : S.name(g), c: (S.own || S).contract, v: subPct(S, g) }; });
    var same = L.every(function (x) { return x.v === L[0].v; });
    if (same) return '<div class="mkrr ok">✓ Redemption เท่ากันทุกไฟล์: ' + esc(L[0].v) + '</div>';
    return '<div class="mkrr diff">⚠ Redemption ต่างกัน: ' + L.map(function (x) { return esc((x.c ? 'สัญญา ' + x.c : x.n) + ' ' + x.v); }).join(' · ') + '</div>';
  }
  function mergedListOld(P, g, ck) {
    if (!P.subs) return '';
    return '<details class="mkmg"><summary>🔗 รวม ' + P.subs.length + ' แคมเปญ (ไฟล์แยกกัน)</summary>' + P.subs.map(function (S, i) {
      var v = (g ? S.own.vol[g] : S.own.vol['32'] + S.own.vol['33'] + S.own.vol['']);
      return '<div class="mkmgr"><span>' + (i === 0 ? '<b class="mkmain">หลัก</b> ' : '') + esc(S.ownName(g)) + '<small>' + esc(rngTxt(S.own)) + (S.own.contract ? ' · สัญญา ' + esc(S.own.contract) : '') + ' · ยอดขาย ' + baht(v) + '</small></span>'
        + (ck && i > 0 ? '<button type="button" class="mkren noprint" data-umrg="' + esc(S.key) + '">แยกออก</button>' : '') + '</div>';
    }).join('') + (ck ? '<button type="button" class="mkren noprint" data-umrg="' + esc(P.key) + '" data-all="1" style="margin-top:6px">แยกออกทั้งหมด</button>' : '') + '</details>';
  }
  // หน้าต่างรวมแคมเปญ: ติ๊กแคมเปญที่เป็นอันเดียวกัน (2 อันขึ้นไป) + เลือกแคมเปญหลัก (ใช้ชื่อ / % / เงื่อนไข) → ระบบคำนวณยอดใหม่ทั้งหมด
  function mergeDlg(key) {
    var M = model(H.data), g = H.q.pma || '', all = M.list.slice().sort(function (a, b) { return String(b.start).localeCompare(String(a.start)); });
    var F = {}; all.forEach(function (P) { F[P.key] = figs(P, ''); });
    var base = key ? M.list.filter(function (P) { return P.key === key; })[0] : null;
    var near = function (P) { if (!base || P === base || !P.start || !base.start) return false; return dayN(P.end || P.start, base.start) <= 7 && dayN(base.end || base.start, P.start) <= 7; };
    if (base) all.sort(function (a, b) { return (b === base) - (a === base) || near(b) - near(a) || String(b.start).localeCompare(String(a.start)); });
    var sel = {}; if (base) sel[base.key] = 1;
    var main = base ? base.key : '';
    if (all.length < 2) return toast('มีแคมเปญเดียว — ยังไม่มีอะไรให้รวม');
    openModal({
      title: 'รวมยอดแคมเปญ', sub: 'แคมเปญเดียวกันแต่มาจากไฟล์ / สัญญาแยกกัน', icon: 'mktag', color: '#B45309', ok: 'รวมเป็นแคมเปญเดียว', wide: true,
      body: '<div class="mknote" style="margin:0 0 8px">1) ติ๊กแคมเปญที่เป็นอันเดียวกัน (2 อันขึ้นไป) · 2) เลือก <b>แคมเปญหลัก</b> — ใช้ชื่อ เงื่อนไข และ % ของอันนี้ · ยอดขาย Redemption ค่าใช้จ่าย จะรวมและคำนวณใหม่ทุกหน้า · แยกออกได้ภายหลัง</div>'
        + (all.length > 6 ? '<input id="mgQ" type="search" placeholder="ค้นหาชื่อแคมเปญ / เลขที่สัญญา" style="margin-bottom:8px">' : '')
        + '<div id="mgList" class="mkmgl">' + all.map(function (P) {
          var f = F[P.key];
          return '<div class="mkmgi" data-k="' + esc(P.key) + '" data-s="' + esc((P.name('') + ' ' + (P.contract || '') + ' ' + (P.subs || []).map(function (S) { return S.own.contract; }).join(' ')).toLowerCase()) + '">'
            + '<label class="mkmgc"><input type="checkbox" data-mk="' + esc(P.key) + '"' + (sel[P.key] ? ' checked' : '') + '><span><b>' + esc(P.name(g)) + '</b><small>' + esc(rngTxt(P)) + (P.contract ? ' · สัญญา ' + esc(P.contract) : '') + (P.subs ? ' · รวมไว้แล้ว ' + P.subs.length + ' แคมเปญ' : '') + (near(P) ? ' · <i>ช่วงวันที่ใกล้กัน</i>' : '') + '</small><small>ยอดขาย ' + baht(f.vol) + ' · Redemption ' + baht(f.red) + ' · การตลาด ' + baht(f.mkt) + '</small></span></label>'
            + '<label class="mkmgm"><input type="radio" name="mgMain" value="' + esc(P.key) + '"' + (main === P.key ? ' checked' : '') + '>หลัก</label></div>';
        }).join('') + '</div><div id="mgSum" class="mkmgs"></div>',
      check: function () {
        var ks = Object.keys(sel);
        if (ks.length < 2) return 'ติ๊กแคมเปญอย่างน้อย 2 แคมเปญ';
        if (!sel[main]) return 'เลือกแคมเปญหลัก (กด "หลัก" ที่แคมเปญที่ติ๊กไว้)';
        return '';
      },
      submit: function () {
        return call('mktMergeCamps', state.token, Object.keys(sel), main).then(function (r) {
          if (!r.ok) return r.error || 'รวมไม่สำเร็จ';
          H.data.promos = r.promos; H.q.per = ''; closeModal(); toast('รวมแคมเปญแล้ว — คำนวณยอดใหม่ทั้งหมด'); H.render(state.page);
        });
      },
      onOpen: function () {
        var box = $('mgList');
        var draw = function () {
          Array.prototype.forEach.call(box.querySelectorAll('.mkmgi'), function (el) {
            var k = el.getAttribute('data-k'), on2 = !!sel[k], rd = el.querySelector('[name=mgMain]');
            el.classList.toggle('on', on2); rd.disabled = !on2; rd.checked = main === k;
          });
          var ks = Object.keys(sel), t = { vol: 0, red: 0, mkt: 0 };
          ks.forEach(function (k) { t.vol += F[k].vol; t.red += F[k].red; t.mkt += F[k].mkt; });
          var c = t.red + t.mkt;
          $('mgSum').innerHTML = ks.length < 2 ? 'ติ๊กอีก ' + (2 - ks.length) + ' แคมเปญ เพื่อดูยอดหลังรวม'
            : '<b>หลังรวม ' + ks.length + ' แคมเปญ</b>' + redRemark(ks.map(function (k) { return all.filter(function (P) { return P.key === k; })[0]; }).reduce(function (a, P) { return a.concat(P.subs || [P]); }, []), g) + 'ยอดขาย ' + baht(t.vol) + ' · Redemption ' + baht(t.red) + ' · การตลาด ' + baht(t.mkt) + '<br>ค่าใช้จ่ายรวม ' + baht(c) + ' บาท = <b>' + pctOf(c, t.vol) + '</b> ของยอดขาย' + (main ? '' : '<br><span class="mkbad">เลือกแคมเปญหลัก</span>');
        };
        box.addEventListener('change', function (e) {
          var t = e.target;
          if (t.hasAttribute('data-mk')) { var k = t.getAttribute('data-mk'); if (t.checked) { sel[k] = 1; if (!main) main = k; } else { delete sel[k]; if (main === k) main = Object.keys(sel)[0] || ''; } }
          if (t.name === 'mgMain') main = t.value;
          draw();
        });
        var q = $('mgQ'); if (q) q.addEventListener('input', function () { var v = q.value.trim().toLowerCase(); Array.prototype.forEach.call(box.querySelectorAll('.mkmgi'), function (el) { el.style.display = !v || el.getAttribute('data-s').indexOf(v) >= 0 || sel[el.getAttribute('data-k')] ? '' : 'none'; }); });
        draw();
      }
    });
  }
  function unmerge(key, allOf) {
    var M = model(H.data), P = M.list.filter(function (x) { return x.key === key; })[0], S = M.sub[key];
    var nm = allOf ? (P ? P.name('') : key) : (S ? S.ownName('') : key);
    ask({ title: allOf ? 'แยกแคมเปญที่รวมไว้ทั้งหมด?' : 'แยกแคมเปญนี้ออก?', text: allOf ? '"' + nm + '" จะกลับเป็นแคมเปญแยกตามไฟล์เหมือนเดิม และคำนวณยอดใหม่' : '"' + nm + '" จะกลับเป็นแคมเปญแยก ยอดของแคมเปญหลักจะลดลงตามนี้', ok: 'แยกออก', cancel: 'ยกเลิก' }).then(function (yes) {
      if (!yes) return;
      call('mktUnmergeCamp', state.token, key).then(function (r) {
        if (!r.ok) return toast(r.error || 'แยกไม่สำเร็จ');
        H.data.promos = r.promos; H.q.per = ''; toast('แยกแคมเปญแล้ว — คำนวณยอดใหม่'); H.render(state.page);
      }).catch(onServerError);
    });
  }
  function cmpBox(F, g, ck) {
    var mode = H.q.cmode === 'cost' ? 'cost' : 'all', SC = g ? PMAC[g] : '#B45309', MK = '#7C3AED';
    if (!F.length) return '';
    var mx = 1;
    F.forEach(function (x) { mx = Math.max(mx, mode === 'cost' ? Math.max(x.f.red, x.f.mkt) : Math.max(x.f.vol, x.f.red, x.f.mkt)); });
    var bar = function (v, color, label, segs) {
      var hpc = v > 0 ? Math.max(1.5, v / mx * 100) : 0;
      var inner = segs ? segs.map(function (s2) { return '<em style="height:' + (s2.v / v * 100) + '%;background:' + s2.c + '" title="' + esc(s2.n + ': ' + baht(s2.v) + ' บาท') + '"></em>'; }).join('') : '<em style="height:100%;background:' + color + '"></em>';
      return '<div class="mkb" title="' + esc(label + ': ' + baht(v) + ' บาท') + '"><small>' + (v ? bshort(v) : '0') + '</small><i style="height:' + hpc + '%">' + inner + '</i><span>' + esc(label) + '</span></div>';
    };
    var legend = mode === 'cost' ? [['Redemption', RED]].concat(CHK.filter(function (c) { return F.some(function (x) { return x.f.ch[c] > 0; }); }).map(function (c) { return ['การตลาด · ' + CH[c], CHC[c]]; }))
      : [['ยอดขาย', SC], ['Redemption', RED], ['ค่าใช้จ่ายการตลาด', MK]];
    return '<div class="panel pbox mkcmpbox"><div class="mkhd"><h4>' + icon('mkchart', 18) + ' เทียบแต่ละแคมเปญ: ยอดขาย · Redemption · ค่าใช้จ่ายการตลาด</h4>'
      + (ck ? '<div class="pchips noprint" style="margin:0">' + [['all', 'ยอดขาย + ค่าใช้จ่าย'], ['cost', 'เฉพาะค่าใช้จ่าย']].map(function (c) { return '<button type="button" class="chip mkcm' + (mode === c[0] ? ' on' : '') + '" data-cmode="' + c[0] + '"' + (mode === c[0] ? ' aria-pressed="true"' : '') + '>' + c[1] + '</button>'; }).join('') + '</div>' : '') + '</div>'
      + '<div class="mkleg">' + legend.map(function (x) { return '<span><i style="background:' + x[1] + '"></i>' + esc(x[0]) + '</span>'; }).join('') + '</div>'
      + '<div class="mkcmp">' + F.map(function (x) {
        var f = x.f, segs = CHK.filter(function (c) { return f.ch[c] > 0; }).map(function (c) { return { n: CH[c], v: f.ch[c], c: CHC[c] }; });
        var bars = mode === 'cost' ? bar(f.red, RED, 'Redemption') + bar(f.mkt, MK, 'การตลาด', f.mkt ? segs : null)
          : bar(f.vol, SC, 'ยอดขาย') + bar(f.red, RED, 'Redemption') + bar(f.mkt, MK, 'การตลาด');
        var pc = function (v) { return f.vol ? (Math.round(v / f.vol * 1000) / 10) + '%' : '-'; };
        // ค่าใช้จ่ายรวม (Redemption + การตลาด) เป็น % ของยอดขาย (ผู้ใช้ขอ 15/12/69) · เขียว ≤ 15% · ส้ม ≤ 25% · แดง เกิน 25%
        var tr = f.vol ? f.cost / f.vol * 100 : null, tl = tr == null ? ' na' : tr > 25 ? ' bad' : tr > 15 ? ' warn' : ' ok';
        var hasP = ['32', '33', ''].some(function (k) { return (!g || k === g) && x.P.promos[k] && x.P.promos[k].id; });
        return '<div class="mkg"><div class="mkbars">' + bars + '</div><div class="mkgn"><b>' + esc(x.P.name(g)) + '</b>'
          + (ck ? '<span class="mkgbt noprint">' + (hasP ? '<button type="button" class="mkren" data-ren="' + esc(x.P.key) + '" aria-label="ตั้งชื่อ Campaign">✎ ตั้งชื่อ</button>' : '') + '<button type="button" class="mkren" data-mrg="' + esc(x.P.key) + '" aria-label="รวมยอดกับแคมเปญอื่น">🔗 รวม</button>' + (srcContracts(x.P).length ? '<button type="button" class="mkren" data-src="' + esc(x.P.key) + '" aria-label="ดูไฟล์ยอดขาย">📄 ไฟล์</button>' : '') + '</span>' : '') + '</div><small>' + esc(rngTxt(x.P)) + '</small>'
          + mergedList(x.P, g, ck)
          + '<div class="mkgtot' + tl + '"><span>ค่าใช้จ่ายรวม</span><b>' + (tr == null ? '-' : (Math.round(tr * 10) / 10) + '%') + '</b><small>' + (tr == null ? 'ไม่มียอดขาย คิด % ไม่ได้' : 'ของยอดขาย') + ' · ' + baht(f.cost) + ' บาท</small></div>'
          + '<div class="mkgsum">ยอดขาย <b>' + baht(f.vol) + '</b>' + (f.tv ? '<br><small class="mktvs">📈 ยอดรายวัน PEAK ' + esc(f.tv.how) + (f.tv.part ? ' · มีข้อมูลถึง ' + esc(thS(f.tv.last)) : '') + '<br>ยอดในไฟล์โปร ' + baht(f.fileVol) + '</small>' : '<br><small class="mktvs">ยอดจากไฟล์โปร (ไม่มียอดรายวันช่วงนี้)</small>') + '<br>Redemption ' + baht(f.red) + ' (' + pc(f.red) + ')<br>การตลาด ' + baht(f.mkt) + ' (' + pc(f.mkt) + ')<br>ยอดขาย ÷ ค่าใช้จ่าย <b>' + (f.cost ? n2(Math.round(f.vol / f.cost * 100) / 100) + ' เท่า' : '-') + '</b></div></div>';
      }).join('') + '</div>'
      + (mode === 'all' ? '<div class="mknote">แท่งใช้สเกลเดียวกัน — ค่าใช้จ่ายมักเล็กกว่ายอดขายมาก กด "เฉพาะค่าใช้จ่าย" เพื่อดูค่าใช้จ่ายชัด ๆ</div>' : '<div class="mknote">สีของแท่งการตลาดแยกตามช่องทาง (แตะแท่งเพื่อดูตัวเลข)</div>') + '</div>';
  }
  // ---------- วิเคราะห์อัตโนมัติ ----------
  function insightBox(F, g, tot) {
    if (!F.length) return '';
    var out = [], add = function (lv, t) { out.push('<div class="sin ' + lv + '">' + t + '</div>'); };
    var nm = function (x) { return '"' + esc(x.P.name(g)) + '"'; };
    var days = function (P) { return P.start && P.end ? dayN(P.start, P.end) + 1 : 1; };
    var withCost = F.filter(function (x) { return x.f.cost > 0; });
    // ความคุ้มค่า
    if (withCost.length >= 2) {
      var best = withCost.slice().sort(function (a, b) { return b.f.vol / b.f.cost - a.f.vol / a.f.cost; });
      add('ok', 'คุ้มค่าที่สุด: ' + nm(best[0]) + ' — ยอดขาย ' + n2(Math.round(best[0].f.vol / best[0].f.cost * 100) / 100) + ' บาท ต่อค่าใช้จ่าย 1 บาท');
      var w = best[best.length - 1];
      add('warn', 'คุ้มค่าน้อยที่สุด: ' + nm(w) + ' — ยอดขาย ' + n2(Math.round(w.f.vol / w.f.cost * 100) / 100) + ' บาท ต่อค่าใช้จ่าย 1 บาท');
    } else if (withCost.length === 1) {
      var o = withCost[0];
      add(o.f.vol / o.f.cost >= 5 ? 'ok' : 'warn', nm(o) + ' ได้ยอดขาย ' + n2(Math.round(o.f.vol / o.f.cost * 100) / 100) + ' บาท ต่อค่าใช้จ่าย 1 บาท (ค่าใช้จ่ายรวม ' + baht(o.f.cost) + ' บาท)');
    }
    // สัดส่วนค่าใช้จ่ายต่อยอดขาย
    if (tot.vol) {
      var r = tot.cost / tot.vol * 100;
      add(r > 25 ? 'bad' : r > 15 ? 'warn' : 'ok', 'ค่าใช้จ่ายรวม (Redemption + การตลาด) = ' + (Math.round(r * 10) / 10) + '% ของยอดขาย' + (tot.cost ? ' · Redemption ' + Math.round(tot.red / tot.cost * 100) + '% · การตลาด ' + Math.round(tot.mkt / tot.cost * 100) + '% ของค่าใช้จ่าย' : ''));
    }
    // แคมเปญล่าสุด เทียบแคมเปญก่อนหน้า (ยอดขายต่อวัน เพราะแต่ละแคมเปญยาวไม่เท่ากัน)
    if (F.length >= 2) {
      var a = F[F.length - 2], b = F[F.length - 1], da = a.f.vol / days(a.P), db = b.f.vol / days(b.P);
      if (da > 0) { var ch = (db - da) / da * 100; add(ch >= 0 ? 'ok' : 'bad', 'แคมเปญล่าสุด ' + nm(b) + ' ขายได้เฉลี่ย ' + baht(db) + ' บาท/วัน ' + (ch >= 0 ? 'สูงขึ้น ' : 'ลดลง ') + Math.abs(Math.round(ch)) + '% จากแคมเปญก่อน (' + baht(da) + ' บาท/วัน)'); }
      var top = F.slice().sort(function (x, y) { return y.f.vol / days(y.P) - x.f.vol / days(x.P); })[0];
      add('ok', 'ยอดขายต่อวันสูงสุด: ' + nm(top) + ' — ' + baht(top.f.vol / days(top.P)) + ' บาท/วัน (' + days(top.P) + ' วัน)');
    } else {
      add('ok', nm(F[0]) + ' ขายได้เฉลี่ย ' + baht(F[0].f.vol / days(F[0].P)) + ' บาท/วัน (' + days(F[0].P) + ' วัน)');
    }
    // ยังไม่มีค่าการตลาด
    var noMkt = F.filter(function (x) { return !x.f.mkt; });
    if (noMkt.length) add('warn', 'ยังไม่มีค่าใช้จ่ายการตลาด ' + noMkt.length + ' แคมเปญ (' + noMkt.slice(0, 3).map(nm).join(', ') + (noMkt.length > 3 ? ' …' : '') + ') — ความคุ้มค่าจะดูดีเกินจริง ให้นำเข้าค่าโฆษณา หรือกรอกค่า KOL');
    // ช่องทางที่ใช้เงินมากที่สุด
    var chs = CHK.filter(function (c) { return tot.ch[c] > 0; }).sort(function (x, y) { return tot.ch[y] - tot.ch[x]; });
    if (chs.length) add('ok', 'ค่าใช้จ่ายการตลาดมากที่สุด: ' + CH[chs[0]] + ' ' + baht(tot.ch[chs[0]]) + ' บาท (' + Math.round(tot.ch[chs[0]] / tot.mkt * 100) + '% ของค่าการตลาด)');
    // พึ่งสินค้าตัวเดียว / สัดส่วน PMA
    var by = {}, sum = 0;
    F.forEach(function (x) { x.P.items.forEach(function (it) { if (g && (it.pma || '') !== g) return; by[it.product] = (by[it.product] || 0) + (Number(it.volume) || 0); sum += Number(it.volume) || 0; }); });
    var tp = Object.keys(by).sort(function (x, y) { return by[y] - by[x]; })[0];
    if (tp && sum) { var sh = by[tp] / sum * 100; add(sh > 50 ? 'warn' : 'ok', 'สินค้าขายดีที่สุด: ' + esc(tp) + ' — ' + Math.round(sh) + '% ของยอดขาย' + (sh > 50 ? ' (ยอดขายพึ่งสินค้าตัวเดียวมาก)' : '')); }
    if (!g) {
      var v32 = 0, v33 = 0; F.forEach(function (x) { v32 += x.P.vol['32']; v33 += x.P.vol['33']; });
      if (v32 + v33) add('ok', 'สัดส่วนยอดขาย PMA 32 น้ำพริก ' + Math.round(v32 / (v32 + v33) * 100) + '% · PMA 33 ก๋วยเตี๋ยว ' + Math.round(v33 / (v32 + v33) * 100) + '%');
    }
    // โพสต์ในช่วงแคมเปญ
    F.forEach(function (x) {
      var ps = x.P.posts || []; if (!ps.length) return;
      var v = ps.reduce(function (s2, o) { return s2 + (Number(o.views) || 0); }, 0);
      add('ok', nm(x) + ': โพสต์ Facebook ' + ps.length + ' โพสต์ ยอดดูรวม ' + baht(v) + (x.f.mkt && v ? ' · ค่าการตลาดต่อยอดดู 1,000 ครั้ง ' + n2(Math.round(x.f.mkt / v * 1000 * 100) / 100) + ' บาท' : ''));
    });
    return '<div class="panel pbox sins"><h4>' + icon('mkchart', 18) + ' วิเคราะห์แคมเปญ</h4>' + out.join('') + '</div>';
  }
  // ---------- ผลตอบรับโพสต์ Facebook ----------
  function postBox(d, sel, oneP) {
    var all = d.posts || [];
    if (!all.length) return '';
    var seen = {}, list = [];
    sel.forEach(function (P) { (P.posts || []).forEach(function (o) { if (!seen[o.postId]) { seen[o.postId] = 1; list.push(o); } }); });
    var note = '';
    if (!list.length) {
      if (oneP) return '<div class="panel pbox" style="margin-top:16px"><h4>' + icon('mkchart', 18) + ' ผลตอบรับโพสต์ Facebook</h4><div class="muted">ไม่มีโพสต์ที่เผยแพร่ในช่วงแคมเปญนี้</div></div>';
      list = all.slice(); note = 'ยังไม่มีโพสต์ที่เผยแพร่ในช่วงโปรโมชั่น — แสดงโพสต์ทั้งหมดที่นำเข้า';
    }
    var sum = function (k) { return list.reduce(function (s2, o) { return s2 + (Number(o[k]) || 0); }, 0); };
    var eng = sum('reactions') + sum('comments') + sum('shares');
    var from = list.reduce(function (a, o) { return !a || o.date < a ? o.date : a; }, ''), to = list.reduce(function (a, o) { return o.date > a ? o.date : a; }, '');
    var top = list.slice().sort(function (a, b) { return (Number(b.views) || 0) - (Number(a.views) || 0); }).slice(0, 5);
    var vm = Math.max.apply(null, top.map(function (o) { return Number(o.views) || 0; }).concat([1]));
    var mini = function (v, l) { return '<div class="mkmini"><b>' + baht(v) + '</b><span>' + l + '</span></div>'; };
    return '<div class="panel pbox" style="margin-top:16px"><h4>' + icon('mkchart', 18) + ' ผลตอบรับโพสต์ Facebook (' + list.length + ' โพสต์ · ' + esc(rng(from, to)) + ')</h4>'
      + (note ? '<div class="mknote" style="margin:0 0 8px">' + note + '</div>' : '')
      + '<div class="mkminis">' + mini(sum('views'), 'ยอดดู') + mini(sum('reach'), 'ผู้ชม (Reach)') + mini(eng, 'ถูกใจ · คอมเมนต์ · แชร์') + mini(sum('clicks'), 'การคลิก') + '</div>'
      + '<div class="xsub2" style="margin-top:12px">โพสต์ที่มียอดดูสูงสุด</div>'
      + top.map(function (o) {
        var e = (Number(o.reactions) || 0) + (Number(o.comments) || 0) + (Number(o.shares) || 0);
        return '<div class="mkbr"><span>' + (o.link ? '<a href="' + esc(o.link) + '" target="_blank" rel="noopener">' + esc(o.title || 'โพสต์') + '</a>' : esc(o.title || 'โพสต์')) + '<small>' + esc(dd(o.date) + (o.type ? ' · ' + o.type : '') + ' · มีส่วนร่วม ' + baht(e)) + '</small></span><i><em style="width:' + ((Number(o.views) || 0) / vm * 100) + '%;background:#1877F2"></em></i><b>' + baht(o.views) + '<small>ยอดดู</small></b></div>';
      }).join('')
      + '<div class="mknote">จากไฟล์สถิติโพสต์ของเพจ (ไม่มีค่าใช้จ่ายโฆษณา) · นับโพสต์ที่เผยแพร่ในช่วงแคมเปญ</div></div>';
  }
  // ④ PMA 32 น้ำพริก: แยกสินค้า · ⑤ PMA 33 ก๋วยเตี๋ยว: แยก ก๋วยเตี๋ยวเรือ / ก๋วยเตี๋ยวแห้ง / หมี่คลุก / หมี่ชมพู + แยกสินค้า
  function prodBox(sel, g) {
    var by = {}, tot = 0;
    sel.forEach(function (P) { P.items.forEach(function (s) { if ((s.pma || '') !== g) return; var k = s.code; if (!by[k]) by[k] = { name: s.product, n: 0, red: 0 }; by[k].n += Number(s.volume) || 0; by[k].red += Number(s.amount) || 0; tot += Number(s.volume) || 0; }); });
    var arr = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.n - a.n; });
    var head = '<div class="panel pbox"><h4 style="color:' + PMAC[g] + '">' + icon(g === '33' ? 'mkbowl' : 'mkchili', 18) + ' ' + (g === '32' ? '④' : '⑤') + ' ' + esc(PMA[g]) + '</h4>';
    if (!arr.length) return head + '<div class="muted">ยังไม่มียอดขายของกลุ่มนี้ในช่วงที่เลือก</div></div>';
    var sub = '';
    if (g === '33') {
      var grp = NOODLE.map(function (x) { return { name: x[1], n: 0, color: x[2] }; }), other = { name: 'อื่น ๆ', n: 0, color: '#94A3B8' };
      arr.forEach(function (x) { var i = noodleOf(x.name); (i >= 0 ? grp[i] : other).n += x.n; });
      if (other.n) grp.push(other);
      var gm = Math.max.apply(null, grp.map(function (x) { return x.n; }).concat([1]));
      sub = '<div class="xsub2">แยกประเภท</div>' + grp.map(function (x) { return '<div class="mkbr"><span>' + esc(x.name) + '</span><i><em style="width:' + (x.n / gm * 100) + '%;background:' + x.color + '"></em></i><b>' + baht(x.n) + '<small>' + (tot ? Math.round(x.n / tot * 1000) / 10 : 0) + '%</small></b></div>'; }).join('')
        + '<div class="xsub2" style="margin-top:12px">แยกสินค้า</div>';
    }
    var pm = arr[0].n || 1, top = arr.slice(0, 12), rest = arr.slice(12);
    var row = function (x) { return '<div class="mkbr"><span>' + esc(x.name) + '</span><i><em style="width:' + (x.n / pm * 100) + '%;background:' + PMAC[g] + '"></em></i><b>' + baht(x.n) + '<small>' + (tot ? Math.round(x.n / tot * 1000) / 10 : 0) + '%</small></b></div>'; };
    return head + '<div class="mknote" style="margin:0 0 6px">ยอดขายรวม <b>' + baht(tot) + '</b> บาท · ' + arr.length + ' สินค้า</div>' + sub + top.map(row).join('')
      + (rest.length ? '<details class="gdmore"><summary>ดูอีก ' + rest.length + ' สินค้า</summary>' + rest.map(row).join('') + '</details>' : '') + '</div>';
  }
  // ค่าโฆษณารายวัน (เฉพาะไฟล์ที่เป็นรายวัน) ในช่วงที่เลือก: ค่าใช้จ่าย vs รายได้จากโฆษณา
  function dailyBox(d, sel, g) {
    var from = '', to = '';
    sel.forEach(function (P) { if (P.start && (!from || P.start < from)) from = P.start; if (P.end && (!to || P.end > to)) to = P.end; });
    var rows = d.costs.filter(function (c) { return !c.endDate && (c.channel === 'fb' || c.channel === 'tiktok') && (!g || !c.pma || c.pma === g); });
    if (!rows.length) return '';
    if (H.q.per && from) rows = rows.filter(function (c) { return c.date >= from && c.date <= to; });
    if (!rows.length) return '';
    var days = {}, keys = [];
    rows.forEach(function (c) { if (!days[c.date]) { days[c.date] = { fb: 0, tiktok: 0, rev: 0 }; keys.push(c.date); } days[c.date][c.channel] += Number(c.cost) || 0; days[c.date].rev += Number(c.revenue) || 0; });
    keys.sort(); var last = keys[keys.length - 1]; keys = keys.filter(function (k) { return k >= addD(last, -30); });   // ช่วง 31 วันล่าสุดที่มีข้อมูล (ไม่เอาวันห่าง ๆ มาต่อกัน)
    if (keys.length < 2 || !window.DCH) return '';
    var lab = keys.map(function (k) { return String(+k.slice(8, 10)) + '/' + String(+k.slice(5, 7)); });
    var ser = [];
    if (keys.some(function (k) { return days[k].fb; })) ser.push({ name: 'Ad Facebook', color: CHC.fb, values: keys.map(function (k) { return Math.round(days[k].fb); }), fill: true });
    if (keys.some(function (k) { return days[k].tiktok; })) ser.push({ name: 'Ad TikTok', color: '#FE2C55', values: keys.map(function (k) { return Math.round(days[k].tiktok); }), fill: true });
    if (keys.some(function (k) { return days[k].rev; })) ser.push({ name: 'รายได้จากโฆษณา', color: '#16A34A', values: keys.map(function (k) { return Math.round(days[k].rev); }), dash: true });
    return '<div class="panel pbox" style="margin-top:16px"><h4>' + icon('mkchart', 18) + ' ค่าโฆษณารายวัน เทียบรายได้จากโฆษณา (' + rng(keys[0], last) + ')</h4>'
      + window.DCH.area({ labels: lab, series: ser, unit: ' บาท', height: 210 }) + '</div>';
  }

  // ==================== นำเข้าไฟล์ ====================
  function lib() {
    if (window.XLSX) return Promise.resolve();
    return new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = ok; s.onerror = function () { fail(new Error('โหลดตัวอ่านไฟล์ Excel ไม่ได้ — ตรวจอินเทอร์เน็ตแล้วลองใหม่')); }; document.head.appendChild(s); });
  }
  // ไฟล์ .xls ของ 7-Eleven เป็น XML (SpreadsheetML 2003) ที่ตัวอ่าน Excel ทั่วไปอ่านไม่ได้ → อ่านเองด้วย DOMParser
  function xmlSheet(text) {
    var doc = new DOMParser().parseFromString(text, 'application/xml'), NS = 'urn:schemas-microsoft-com:office:spreadsheet';
    var wss = doc.getElementsByTagNameNS(NS, 'Worksheet');
    if (!wss.length) return null;
    return Array.prototype.map.call(wss, function (ws) { return { name: ws.getAttributeNS(NS, 'Name') || '', aoa: xmlRows(ws, NS) }; });
  }
  function xmlRows(ws, NS) {
    var out = [];
    Array.prototype.forEach.call(ws.getElementsByTagNameNS(NS, 'Row'), function (row) {
      var a = [], col = 0;
      Array.prototype.forEach.call(row.getElementsByTagNameNS(NS, 'Cell'), function (c) {
        var ix = c.getAttributeNS(NS, 'Index'); if (ix) col = +ix - 1;
        var dt = c.getElementsByTagNameNS(NS, 'Data')[0], v = dt ? dt.textContent : '';
        if (dt && dt.getAttributeNS(NS, 'Type') === 'Number' && v !== '' && isFinite(+v)) v = +v;
        a[col] = v; col += 1 + (+c.getAttributeNS(NS, 'MergeAcross') || 0);
      });
      for (var i = 0; i < a.length; i++) if (a[i] === undefined) a[i] = '';
      out.push(a);
    });
    return out;
  }
  // อ่านทุกแท็บ → [{name, aoa}] (ผู้ใช้ขอ 14/12/69: ไฟล์ยอดขายแยกแท็บตาม PMA)
  function readFile(f) {
    var bad = function () { return new Error('อ่านไฟล์ "' + f.name + '" ไม่ได้ — ใช้ไฟล์ .xls / .xlsx / .csv'); };
    return new Promise(function (ok, fail) {
      var fr = new FileReader();
      fr.onerror = function () { fail(bad()); };
      fr.onload = function () { ok(new Uint8Array(fr.result)); };
      fr.readAsArrayBuffer(f);
    }).then(function (u8) { return readBytes(u8, f.name); });
  }
  function readBytes(u8, fname) {
    var f = { name: fname }, bad = function () { return new Error('อ่านไฟล์ "' + fname + '" ไม่ได้ — ใช้ไฟล์ .xls / .xlsx / .csv'); };
    return Promise.resolve(u8).then(function (u8) {
      var head = new TextDecoder('utf-8').decode(u8.slice(0, 600)).replace(/^\uFEFF/, '');
      if (/^\s*<\?xml/.test(head) && /office:spreadsheet/.test(head)) {
        var a = xmlSheet(new TextDecoder('utf-8').decode(u8));
        if (!a) throw bad();
        return a;
      }
      return lib().then(function () {
        try {
          var csv = /\.(csv|txt)$/i.test(f.name);
          var wb = csv ? XLSX.read(new TextDecoder('utf-8').decode(u8).replace(/^\uFEFF/, ''), { type: 'string', raw: true }) : XLSX.read(u8, { type: 'array', cellDates: true });
          return wb.SheetNames.map(function (n) { return { name: csv ? '' : n, aoa: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }) }; }).filter(function (x) { return x.aoa.length; });
        } catch (e) { throw bad(); }
      });
    });
  }
  function toIso(v) {
    if (v instanceof Date && !isNaN(v)) return v.getFullYear() + '-' + pad(v.getMonth() + 1) + '-' + pad(v.getDate());
    if (typeof v === 'number' && v > 20000 && v < 80000 && window.XLSX) { var o = XLSX.SSF.parse_date_code(v); return o ? o.y + '-' + pad(o.m) + '-' + pad(o.d) : ''; }
    var s = String(v == null ? '' : v).trim(), m;
    if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) { var y = +m[1]; if (y > 2400) y -= 543; return y + '-' + pad(+m[2]) + '-' + pad(+m[3]); }
    if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/))) { var yy = +m[3]; if (yy < 100) yy += yy > 50 ? 2500 : 2000; if (yy > 2400) yy -= 543; return yy + '-' + pad(+m[2]) + '-' + pad(+m[1]); }
    return '';
  }
  function bindDrop(id, fileId, fn) {
    var inp = $(fileId), drop = $(id);
    inp.addEventListener('change', function () { if (inp.files.length) fn(Array.prototype.slice.call(inp.files)); inp.value = ''; });
    drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { if (e.dataTransfer.files.length) fn(Array.prototype.slice.call(e.dataTransfer.files)); });
  }
  function impPage() {
    var d = H.data, q = H.q;
    var contracts = {}, files = {};
    d.sales.forEach(function (s) { var c = contracts[s.contract] || (contracts[s.contract] = { contract: s.contract, detail: s.detail, start: s.startDate, end: s.endDate, n: 0, vol: 0, red: 0, file: s.file, at: s.importedAt }); c.n++; c.vol += Number(s.volume) || 0; c.red += Number(s.amount) || 0; });
    d.costs.forEach(function (c) { if (!c.file || isKol(c)) return; var k = c.channel + '|' + c.file, f = files[k] || (files[k] = { file: c.file, channel: c.channel, n: 0, sum: 0, from: c.date, to: c.endDate || c.date }); f.n++; f.sum += Number(c.cost) || 0; if (c.date < f.from) f.from = c.date; if ((c.endDate || c.date) > f.to) f.to = c.endDate || c.date; });
    var cl = Object.keys(contracts).map(function (k) { return contracts[k]; }).sort(function (a, b) { return String(b.start).localeCompare(String(a.start)); });
    var fl = Object.keys(files).map(function (k) { return files[k]; }).sort(function (a, b) { return String(b.to).localeCompare(String(a.to)); });
    var pf = {}; (d.posts || []).forEach(function (o) { var f = pf[o.file] || (pf[o.file] = { file: o.file, n: 0, views: 0, from: o.date, to: o.date }); f.n++; f.views += Number(o.views) || 0; if (o.date < f.from) f.from = o.date; if (o.date > f.to) f.to = o.date; });
    var pl = Object.keys(pf).map(function (k) { return pf[k]; });
    var sets = costGroups(d.costs.filter(function (c) { return c.batch || !c.file; }));
    var costPanel = '<div class="panel pbox" style="--p:#7C3AED"><h4><span class="mkstep">1</span> ค่าใช้จ่ายการตลาด — ใส่ก่อน</h4>'
      + '<div class="mknote" style="margin:0 0 10px">ใส่ทุกรายการที่จ่ายไป เช่น KOL แต่ละคน + ยอดเงิน · ป้าย · ค่าโฆษณา แล้วตอนนำเข้ายอดขาย (ขั้นที่ 2) เลือกว่าแคมเปญนั้นใช้รายการไหน</div>'
      + kolBox(d)
      + '<button type="button" class="btn btn-primary" id="mkNewSet" style="width:100%">＋ กรอกค่าใช้จ่าย (เช่น KOL หลายคน)</button>'
      + '<div class="xsub2" style="margin-top:14px">ที่กรอกเองไว้ (' + sets.length + ' ชุด)</div>'
      + (sets.length ? sets.slice(0, 30).map(function (g, i) {
        var nl = g.items.filter(function (c) { return linksOf(c).length; }).length;
        return '<div class="mkfile"><span><b><span class="mktag" style="--t:' + CHC[g.channel] + '">' + esc(CH[g.channel]) + '</span> ' + esc(g.title) + '</b><small>' + esc(rng(g.from, g.to)) + ' · ' + g.items.length + ' รายการ · ' + n2(g.sum) + ' บาท · ' + (nl ? '🔗 ผูกแคมเปญแล้ว ' + nl + ' รายการ' : 'ยังไม่ผูกแคมเปญ') + '</small></span>'
          + '<button type="button" class="btn btn-line btn-sm" data-eset="' + i + '" style="width:auto">แก้ไข</button></div>';
      }).join('') + (sets.length > 30 ? '<div class="mknote">แสดง 30 ชุดล่าสุด — ดูทั้งหมดที่เมนู "ค่าใช้จ่ายการตลาด"</div>' : '') : '<div class="muted">ยังไม่มี</div>')
      + '<div class="xsub2" style="margin-top:16px">หรือนำเข้าไฟล์ค่าโฆษณา / สถิติโพสต์</div>'
      + '<label class="mkdrop" id="mkDropC" tabindex="0" style="min-height:110px"><input type="file" id="mkFileC" accept=".xls,.xlsx,.csv" multiple hidden>' + icon('mkup', 26)
      + '<b>เลือกไฟล์ค่าโฆษณา</b><span>Ad Facebook (Ads Manager) · Ad TikTok · สถิติโพสต์เพจ Facebook · เลือกได้หลายไฟล์</span></label>'
      + '<div class="xsub2" style="margin-top:14px">ไฟล์ที่นำเข้าแล้ว (' + fl.length + ' ไฟล์)</div>'
      + (fl.length ? fl.map(function (f) {
        return '<div class="mkfile"><span><b>' + esc(f.file) + '</b><small><span class="mktag" style="--t:' + CHC[f.channel] + '">' + esc(CH[f.channel]) + '</span> ' + esc(rng(f.from, f.to)) + ' · ' + f.n + ' แถว · ' + baht(f.sum) + ' บาท</small></span>'
          + '<button type="button" class="btn btn-line btn-sm" data-delf="' + esc(f.file) + '" data-ch="' + esc(f.channel) + '" style="width:auto">ลบ</button></div>';
      }).join('') : '<div class="muted">ยังไม่มี</div>')
      + (pl.length ? '<div class="xsub2" style="margin-top:14px">สถิติโพสต์ Facebook (' + pl.length + ' ไฟล์)</div>' + pl.map(function (f) {
        return '<div class="mkfile"><span><b>' + esc(f.file) + '</b><small>' + esc(rng(f.from, f.to)) + ' · ' + f.n + ' โพสต์ · ยอดดู ' + baht(f.views) + '</small></span><button type="button" class="btn btn-line btn-sm" data-delp="' + esc(f.file) + '" style="width:auto">ลบ</button></div>';
      }).join('') : '') + '</div>';
    var salesPanel = '<div class="panel pbox" style="--p:#B45309"><h4><span class="mkstep" style="background:#B45309">2</span> นำเข้ายอดขาย + Redemption (ไฟล์ 7-Eleven)</h4>'
      + '<label class="mkdrop" id="mkDropS" tabindex="0"><input type="file" id="mkFileS" accept=".xls,.xlsx,.csv" multiple hidden>' + icon('mkup', 30)
      + '<b>เลือกไฟล์ยอดขาย 7-Eleven</b><span>Report Stamp · ค่า REDEMPTION (CRR6040) · แสตมป์ / ดาว (CRR1208) · .xls / .xlsx · แยกแท็บตาม PMA ได้ (ตั้งชื่อแท็บ เช่น "PMA 32" / "น้ำพริก" / "33 ก๋วยเตี๋ยว") · เลือกได้หลายไฟล์</span></label>'
      + '<div class="mknote">ก่อนบันทึก ระบบให้เลือกค่าใช้จ่ายการตลาดที่ใช้กับแคมเปญนี้จากรายการในขั้นที่ 1</div>'
      + '<div class="xsub2" style="margin-top:14px">นำเข้าแล้ว (' + cl.length + ' สัญญา)</div>'
      + (cl.length ? cl.map(function (c) {
        var key = 'C' + c.contract, nl = d.costs.filter(function (x) { return linksOf(x).indexOf(key) >= 0; });
        return '<div class="mkfile"><span><b>' + esc(c.detail || 'สัญญา ' + c.contract) + '</b><small>' + esc(rng(c.start, c.end)) + ' · สัญญา ' + esc(c.contract) + ' · ' + c.n + ' สินค้า · ยอดขาย ' + baht(c.vol) + ' · Redemption ' + baht(c.red) + ' บาท · ' + (nl.length ? '🔗 ค่าใช้จ่าย ' + nl.length + ' รายการ ' + baht(nl.reduce(function (a, x) { return a + (Number(x.cost) || 0); }, 0)) + ' บาท' : 'ยังไม่ได้เลือกค่าใช้จ่าย') + '</small></span>'
          + '<span class="mkrow" style="flex:none"><button type="button" class="btn btn-line btn-sm" data-srcc="' + esc(c.contract) + '" data-lt="' + esc(c.detail || 'สัญญา ' + c.contract) + '">📄 ดูไฟล์</button><button type="button" class="btn btn-line btn-sm" data-lnk="' + esc(key) + '" data-lt="' + esc(c.detail || 'สัญญา ' + c.contract) + '">ค่าใช้จ่าย</button><button type="button" class="btn btn-line btn-sm" data-delc="' + esc(c.contract) + '">ลบ</button></span></div>';
      }).join('') : '<div class="muted">ยังไม่มี</div>') + '</div>';
    $('main').innerHTML = '<h3>นำเข้าไฟล์ ยอดขาย / ค่าใช้จ่าย</h3><div class="pgrid">' + costPanel + salesPanel + '</div>';
    $('mkNewSet').addEventListener('click', function () { costSetDlg(null); });
    bindKol();
    on('[data-eset]', 'click', function (el) { costSetDlg(sets[+el.getAttribute('data-eset')]); }, $('main'));
    on('[data-lnk]', 'click', function (el) { linkDlg(el.getAttribute('data-lnk'), el.getAttribute('data-lt')); }, $('main'));
    on('[data-srcc]', 'click', function (el) { srcDlg([el.getAttribute('data-srcc')], el.getAttribute('data-lt')); }, $('main'));
    bindDrop('mkDropS', 'mkFileS', importAny);
    bindDrop('mkDropC', 'mkFileC', importAny);
    on('[data-go]', 'click', function (el) { go(el.getAttribute('data-go')); }, $('main'));
    on('[data-delc]', 'click', function (el) {
      var c = el.getAttribute('data-delc');
      ask({ title: 'ลบข้อมูลสัญญา ' + c + '?', text: 'ลบยอดขาย / Redemption ของสัญญานี้ และรายละเอียดแคมเปญที่กรอกไว้ของสัญญานี้', ok: 'ลบข้อมูล', tone: 'danger' }).then(function (yes) {
        if (!yes) return;
        call('mktDeleteContract', state.token, c).then(function (r) { if (!r.ok) return toast(r.error); reload('ลบข้อมูลสัญญาแล้ว'); }).catch(onServerError);
      });
    }, $('main'));
    on('[data-delp]', 'click', function (el) {
      var f = el.getAttribute('data-delp');
      ask({ title: 'ลบสถิติโพสต์จากไฟล์นี้?', text: f, ok: 'ลบข้อมูล', tone: 'danger' }).then(function (yes) {
        if (!yes) return;
        call('mktDeletePosts', state.token, f).then(function (r) { if (!r.ok) return toast(r.error); reload('ลบสถิติโพสต์ ' + r.removed + ' โพสต์แล้ว'); }).catch(onServerError);
      });
    }, $('main'));
    on('[data-delf]', 'click', function (el) {
      var f = el.getAttribute('data-delf'), ch = el.getAttribute('data-ch');
      ask({ title: 'ลบค่าใช้จ่ายจากไฟล์นี้?', text: f + ' (' + CH[ch] + ')', ok: 'ลบข้อมูล', tone: 'danger' }).then(function (yes) {
        if (!yes) return;
        call('mktDeleteCosts', state.token, [], f, ch).then(function (r) { if (!r.ok) return toast(r.error); reload('ลบค่าใช้จ่าย ' + r.removed + ' รายการแล้ว'); }).catch(onServerError);
      });
    }, $('main'));
  }

  // ---------- ① Report Stamp ----------
  var SCOL = { contract: /contract\s*no/i, kindText: /^description$/i, detail: /income\s*detail/i, settle: /settlement\s*date/i, code: /product\s*code/i,
    product: /product\s*desc/i, bvd: /business\s*volume\s*date/i, volume: /purchase\s*volume/i, rate: /condition\s*rate/i, unit: /condition\s*unit/i,
    amount: /amount\s*per\s*product/i, fiDoc: /fi\s*document/i, total: /total\s*amount/i };
  function parseStamp(aoa) {
    var hr = -1, idx = {};
    for (var r = 0; r < Math.min(20, aoa.length); r++) {
      var row = aoa[r].map(function (x) { return String(x).trim(); }), m = {};
      Object.keys(SCOL).forEach(function (k) { var i = row.findIndex(function (c) { return SCOL[k].test(c); }); if (i >= 0) m[k] = i; });
      if (m.contract != null && m.code != null && m.volume != null) { hr = r; idx = m; break; }
    }
    if (hr < 0) return null;
    var out = [];
    for (var i = hr + 1; i < aoa.length; i++) {
      var a = aoa[i], cell = function (k) { return idx[k] != null ? a[idx[k]] : ''; };
      var contract = String(cell('contract')).trim(), code = String(cell('code')).trim();
      if (!contract || !code) continue;
      var bvd = String(cell('bvd')), detail = String(cell('detail')).trim(), mm = bvd.match(/(\S+)\s*-\s*(\S+)/), m2 = detail.match(/(\d{1,2}\/\d{1,2}\/\d{4})\s*-\s*(\d{1,2}\/\d{1,2}\/\d{4})/);
      var st = mm ? toIso(mm[1]) : m2 ? toIso(m2[1]) : '', en = mm ? toIso(mm[2]) : m2 ? toIso(m2[2]) : '';
      var product = String(cell('product')).trim();
      out.push({ contract: contract, detail: detail, kindText: String(cell('kindText')).trim(), startDate: st, endDate: en, settleDate: toIso(cell('settle')),
        code: code, product: product, pma: pmaOf(code, product), volume: num(cell('volume')), rate: num(cell('rate')), unit: String(cell('unit')).trim(),
        amount: num(cell('amount')), fiDoc: String(cell('fiDoc')).trim(), total: num(cell('total')) });
    }
    return out;
  }
  // ---------- ①ข ไฟล์ "ค่า REDEMPTION" ของ 7-Eleven (CRR6040, ผู้ใช้ส่งมา 15/12/69) ----------
  // 1 แท็บ = 1 กลุ่ม PMA · หลาย Event ต่อแท็บ: หัวแต่ละ Event มี ช่วงวันที่ / EVENT CODE/NAME แล้วตาราง Product Code · Support/@ · Quantity · Amount
  // ไฟล์ไม่มียอดขายเป็นบาท → ประมาณจาก จำนวน × ราคาโปรต่อหน่วย (ราคาพิเศษ ÷ จำนวนชิ้นในโปร จากชื่อ Event; จำนวนชิ้น = (ปกติ − พิเศษ) ÷ Support/@)
  var RD_EST = 'ค่า REDEMPTION · ยอดขายประมาณการ (จำนวน × ราคาโปร)';
  function redeemPrice(name, sup) {
    var t = String(name || '').replace(/\s+/g, ''), sp = t.match(/พิเศษ([\d.,]+)(?:บาท|บ)/), no = t.match(/ปกติ([\d.,]+)(?:บาท|บ)/);
    if (!sp) return null;
    var S = num(sp[1].replace(/\.$/, '')), N = no ? num(no[1].replace(/\.$/, '')) : '', k = 0;
    if (S === '' || S <= 0) return null;
    var c = t.match(/(\d+)(?:ชิ้น|ซอง|แพ็ก|แพ็ค|กระปุก|ถ้วย)พิเศษ/);
    if (c) k = +c[1];
    else if (N !== '' && N > S && sup > 0) { var q = (N - S) / sup; if (q >= 1 && Math.abs(q - Math.round(q)) < 0.05) k = Math.round(q); }
    if (!k) k = 1;
    return Math.round(S / k * 10000) / 10000;
  }
  function parseRedeem(aoa) {
    var out = [], ev = null, per = null, idx = null;
    for (var r = 0; r < aoa.length; r++) {
      var row = aoa[r].map(function (x) { return String(x == null ? '' : x).trim(); }), first = row.filter(String)[0] || '', m;
      if ((m = first.match(/REDEMPTION\s*\(?\s*(\d{1,2}\/\d{1,2}\/\d{4})\s*-\s*(\d{1,2}\/\d{1,2}\/\d{4})/i))) { per = { a: m[1], b: m[2] }; idx = null; continue; }
      if ((m = first.match(/^EVENT\s*CODE\s*\/?\s*NAME\s*:\s*(\d+)\s*(.*)$/i))) { ev = { code: m[1], name: m[2].trim() }; idx = null; continue; }
      var pc = row.findIndex(function (c) { return /^product\s*code$/i.test(c); }), qt = row.findIndex(function (c) { return /^quantity$/i.test(c); }), am = row.findIndex(function (c) { return /^amount$/i.test(c); });
      if (pc >= 0 && qt >= 0 && am >= 0) { idx = { code: pc, qty: qt, amt: am, name: row.findIndex(function (c) { return /^product\s*name$/i.test(c); }), sup: row.findIndex(function (c) { return /support/i.test(c); }) }; continue; }
      if (!idx || !ev) continue;
      if (/^total$/i.test(first)) { var tot = num(row[idx.amt]); out.forEach(function (x) { if (x.contract === ev.code && x.total === '') x.total = tot; }); idx = null; continue; }
      var code = row[idx.code]; if (!/^\d{5,}$/.test(code)) continue;
      var sup = idx.sup >= 0 ? num(row[idx.sup]) : '', qty = num(row[idx.qty]), product = idx.name >= 0 ? row[idx.name] : '', price = redeemPrice(ev.name, sup);
      out.push({ contract: ev.code, detail: ev.name + (per ? ' (' + per.a + '-' + per.b + ')' : ''), kindText: price ? RD_EST : 'ค่า REDEMPTION',
        startDate: per ? toIso(per.a) : '', endDate: per ? toIso(per.b) : '', settleDate: '', code: code, product: product, pma: pmaOf(code, product),
        volume: price && qty !== '' ? Math.round(qty * price * 100) / 100 : '', qty: qty, rate: sup, unit: 'บาท', amount: num(row[idx.amt]), fiDoc: '', total: '', _price: price });
    }
    return out.length ? out : null;
  }
  // ---------- ② ค่าใช้จ่าย ----------
  var CCOL = {
    date: /^(ตามวัน|วันที่|วัน|date|day|วันที่เริ่ม.*|เริ่มการรายงาน|reporting\s*starts?|start\s*date)$/i,
    endDate: /^(สิ้นสุดการรายงาน|reporting\s*ends?|ถึงวันที่|วันที่สิ้นสุด|end\s*date)$/i,
    campaign: /(ชื่อแคมเปญ|campaign\s*name|^แคมเปญ$|^campaign$|ชื่อโฆษณา|^ad\s*name|ชื่อชุดโฆษณา|ad\s*set\s*name|^รายการ$|^kol|ชื่อ\s*kol|influencer|^ชื่อ$)/i,
    cost: /(จำนวนเงินที่ใช้จ่าย|amount\s*spent|^จำนวนรวม$|^total\s*(amount|cost)$|^ต้นทุน$|^cost$|^spend$|^ค่าใช้จ่าย(\s*\(.*\))?$|ค่าจ้าง|ราคา|^ยอดเงิน|^จำนวนเงิน)/i,
    orders: /(คำสั่งซื้อ|orders?|purchases?|^การซื้อ$)/i,
    revenue: /(รายได้|revenue|gmv|มูลค่า.*(ซื้อ|conversion)|purchase.*value|conversion\s*value|ยอดขาย)/i
  };
  var CNEG = /ต่อ|per\s|cost\s*per|roi|roas|อัตรา|rate|%|cpm|cpc|ctr/i;
  function findCols(head) {
    var m = {};
    Object.keys(CCOL).forEach(function (k) {
      var i = head.findIndex(function (h) { h = String(h).trim(); return CCOL[k].test(h) && (k === 'date' || k === 'endDate' || k === 'campaign' || !CNEG.test(h)); });
      if (i >= 0) m[k] = i;
    });
    return m;
  }
  function guessCh(head, name) {
    var h = head.join(' ') + ' ' + name;
    if (/ร้านค้าปัจจุบัน|gmv|tiktok|ค่าใช้จ่ายเครดิตโฆษณา|ad\s*credit\s*cost/i.test(h)) return 'tiktok';
    if (/จำนวนเงินที่ใช้จ่าย|amount\s*spent|facebook|meta|\bfb\b|การเข้าถึง|reach/i.test(h)) return 'fb';
    if (/kol|influencer/i.test(h)) return 'kol';
    if (/ป้าย|billboard|สื่อ/i.test(h)) return 'sign';
    return '';
  }
  function costRows(it) {
    var m = it.map, out = [];
    for (var i = it.hr + 1; i < it.aoa.length; i++) {
      var a = it.aoa[i], d = m.date != null ? toIso(a[m.date]) : '', c = m.cost != null ? num(a[m.cost]) : '';
      if (!d || c === '') continue;
      var camp = m.campaign != null ? String(a[m.campaign]).trim() : '';
      if (/^(รวม|total|ทั้งหมด|-)$/i.test(camp)) continue;
      out.push({ date: d, endDate: m.endDate != null ? toIso(a[m.endDate]) : '', campaign: camp, cost: c, orders: m.orders != null ? num(a[m.orders]) : '', revenue: m.revenue != null ? num(a[m.revenue]) : '' });
    }
    // ไฟล์ค่าใช้จ่าย TikTok Ads แสดงเงินที่ใช้เป็นเลขติดลบ (-26.20) → กลับเป็นบวก · แถว 0 บาทไม่นำเข้า (ผู้ใช้ส่งไฟล์ 15/12/69)
    if (out.some(function (r) { return r.cost < 0; }) && !out.some(function (r) { return r.cost > 0; })) out.forEach(function (r) { r.cost = -r.cost; });
    return out.filter(function (r) { return r.cost !== 0; });
  }
  // ---------- ③ สถิติโพสต์ของเพจ Facebook (Meta Business Suite → ส่งออกข้อมูลโพสต์) ----------
  // ไฟล์นี้ไม่มีค่าใช้จ่ายโฆษณา · วันที่เผยแพร่เป็นแบบ เดือน/วัน/ปี (สหรัฐ) — ถ้าเจอเลขหน้า > 12 ในไฟล์ = วัน/เดือน/ปี
  var PCOL = { postId: /^(id โพสต์|post id)$/i, page: /^(ชื่อเพจ|page name)$/i, title: /^(ชื่อ|title)$/i, desc: /^(คำอธิบาย|description)$/i, time: /^(เวลาที่เผยแพร่|publish time)$/i,
    type: /^(ประเภทโพสต์|post type)$/i, link: /^(ลิงก์ถาวร|permalink)$/i, views: /^(ยอดดู|views)$/i, reach: /^(ผู้ชม|reach)$/i, reactions: /^(ความรู้สึก|reactions)$/i,
    comments: /^(ความคิดเห็น|comments)$/i, shares: /^(การแชร์|shares)$/i, clicks: /^(การคลิกทั้งหมด|total clicks)$/i, paidViews: /^(ดูจาก\s*โพสต์ที่โปรโมท|views from paid.*)$/i };
  function parsePosts(aoa) {
    var hr = -1, idx = {};
    for (var r = 0; r < Math.min(10, aoa.length); r++) {
      var row = aoa[r].map(function (x) { return String(x).trim(); }), m = {};
      Object.keys(PCOL).forEach(function (k) { var i = row.findIndex(function (c) { return PCOL[k].test(c); }); if (i >= 0) m[k] = i; });
      if (m.postId != null && m.time != null && (m.views != null || m.reach != null)) { hr = r; idx = m; break; }
    }
    if (hr < 0) return null;
    var dmy = false, body = aoa.slice(hr + 1);
    body.forEach(function (a) { var mm = String(a[idx.time] || '').match(/^(\d{1,2})\/(\d{1,2})\//); if (mm && +mm[1] > 12) dmy = true; });
    var out = [];
    body.forEach(function (a) {
      var cell = function (k) { return idx[k] != null ? a[idx[k]] : ''; }, t = cell('time'), d = '', tm = '', mm;
      if (t instanceof Date) d = toIso(t);
      else if ((mm = String(t).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/))) { var mo = dmy ? +mm[2] : +mm[1], da = dmy ? +mm[1] : +mm[2]; d = mm[3] + '-' + pad(mo) + '-' + pad(da); tm = mm[4] ? pad(+mm[4]) + ':' + mm[5] : ''; }
      else d = toIso(t);
      var pid = String(cell('postId')).replace(/\D/g, '');
      if (!pid || !d) return;
      var title = String(cell('title') || cell('desc') || '').split(/\n/).map(function (x) { return x.trim(); }).filter(String)[0] || '';
      out.push({ postId: pid, platform: 'Facebook', page: String(cell('page')).trim(), date: d, time: tm, type: String(cell('type')).trim(), title: title.slice(0, 200), link: String(cell('link')).trim(),
        views: num(cell('views')), reach: num(cell('reach')), reactions: num(cell('reactions')), comments: num(cell('comments')), shares: num(cell('shares')), clicks: num(cell('clicks')), paidViews: num(cell('paidViews')) });
    });
    return out;
  }
  function postCard(it, i) {
    var rows = it.rows, sum = function (k) { return rows.reduce(function (s2, o) { return s2 + (Number(o[k]) || 0); }, 0); };
    var from = rows.reduce(function (a, o) { return !a || o.date < a ? o.date : a; }, ''), to = rows.reduce(function (a, o) { return o.date > a ? o.date : a; }, '');
    var have = {}; (H.data.posts || []).forEach(function (o) { have[o.postId] = 1; });
    var dup = rows.filter(function (o) { return have[o.postId]; }).length;
    return '<div class="panel pbox mkpv' + (it.on ? '' : ' off') + '"><label class="mkon"><input type="checkbox" data-pon="' + i + '"' + (it.on ? ' checked' : '') + '> <b>📄 ' + esc(it.name) + '</b></label>'
      + '<div class="mknote"><span class="mkok">✓ อ่านได้ ' + rows.length + ' โพสต์</span> · ' + esc(rng(from, to)) + ' · ยอดดูรวม <b>' + baht(sum('views')) + '</b> · ผู้ชม ' + baht(sum('reach')) + ' · ถูกใจ / คอมเมนต์ / แชร์ ' + baht(sum('reactions') + sum('comments') + sum('shares')) + (dup ? ' · <b class="mkbad">' + dup + ' โพสต์เคยนำเข้าแล้ว — อัปเดตเป็นตัวเลขล่าสุด</b>' : '') + '</div>'
      + '<div class="mkwarn" style="margin:8px 0 0">ไฟล์นี้เป็นสถิติโพสต์ของเพจ <b>ไม่มีค่าใช้จ่ายโฆษณา</b> — ระบบใช้ดูยอดดู / การมีส่วนร่วมในช่วงแคมเปญ · ค่าโฆษณา Facebook ให้ส่งออกจาก Meta Ads Manager (มีคอลัมน์ "จำนวนเงินที่ใช้จ่าย")</div></div>';
  }

  var SCOL2 = { scheme: /^scheme/i, start: /^start\s*date$/i, end: /^end\s*date$/i, promo: /^promotion\s*name$/i, code: /^product\s*code$/i, pname: /^product\s*name$/i,
    support: /^support/i, qty: /จำนวนชิ้นที่ขาย/, amount: /จำนวนเงินที่เรียกเก็บ/ };
  function parseStar(sheets, fname) {
    var out = [];
    (sheets || []).forEach(function (sh, si) {
      var aoa = sh.aoa, hr = -1, m = {};
      for (var r = 0; r < Math.min(15, aoa.length); r++) {
        var row = aoa[r].map(function (x) { return String(x).replace(/\s+/g, ' ').trim(); }), mm = {};
        Object.keys(SCOL2).forEach(function (k) { var i = row.findIndex(function (c) { return SCOL2[k].test(c); }); if (i >= 0) mm[k] = i; });
        if (mm.scheme != null && mm.amount != null && mm.qty != null && mm.start != null) { hr = r; m = mm; break; }
      }
      if (hr < 0) return;
      var sc = {}, order = [], vote = { '32': 0, '33': 0 };
      aoa.slice(hr + 1).forEach(function (a) {
        var cell = function (k) { return m[k] != null ? a[m[k]] : ''; }, id = String(cell('scheme')).trim();
        if (!id || !/\d/.test(id)) return;
        var x = sc[id] || (sc[id] = order[order.push({ scheme: id, start: toIso(cell('start')), end: toIso(cell('end')), promo: String(cell('promo')).trim(), prods: [], qty: 0, amount: 0, support: '' }) - 1]);
        var amt = num(cell('amount')), q = num(cell('qty')), code = String(cell('code')).trim(), nm = String(cell('pname')).trim();
        if (amt !== '') { x.amount += amt; if (num(cell('support')) !== '') x.support = num(cell('support')); if (q !== '') x.qty += q; return; }
        var pm = pmaOf(code, nm); if (pm) vote[pm] += 1;
        x.prods.push({ code: code, name: nm, qty: q === '' ? 0 : q });
      });
      if (!order.length) return;
      var pma = vote['32'] > vote['33'] ? '32' : vote['33'] > vote['32'] ? '33' : '';
      out.push({ sheet: sh.name || ('แท็บ ' + (si + 1)), pma: pma, guessed: !!pma, schemes: order });
    });
    if (!out.length) return null;
    var it = { name: fname, star: true, sheets: out, ch: 'star', pma: '', on: true, map: {}, head: [] };
    it.rows = starRows(it);
    return it;
  }
  // ไฟล์แสตมป์ / ดาว (CRR1208) = แคมเปญ (ผู้ใช้ถาม 15/12/69: นำเข้าแล้วต้องเลือกค่าใช้จ่ายการตลาด / KOL รายคนได้ เหมือนไฟล์ยอดขาย)
  // 1 Scheme = 1 แคมเปญ · ยอดเรียกเก็บ = Redemption (แบ่งให้สินค้าตามจำนวนชิ้น) · ยอดขายประมาณจากราคาโปรในชื่อโปร (ถ้ามี)
  var ST_KIND = 'แสตมป์ / ดาว 7-Eleven';
  function beD(iso) { var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[3] + '/' + m[2] + '/' + (+m[1] + 543) : ''; }
  function starSales(it) {
    var rows = [], tabs = [];
    it.sheets.forEach(function (sh) {
      var tp = tabPma(sh.sheet), n = 0;   // ชื่อแท็บบอก PMA ได้ · ไม่บอก = ดูจากรหัสสินค้าทีละตัว (แท็บเดียวมีทั้ง 32 / 33 ได้)
      sh.schemes.forEach(function (x) {
        if (!x.amount) return;
        var price = redeemPrice(x.promo, x.support), kind = price ? ST_KIND + ' · ยอดขายประมาณการ (จำนวน × ราคาโปร)' : ST_KIND;
        var prods = x.prods.length ? x.prods : [{ code: 'S' + x.scheme, name: x.promo, qty: x.qty }];
        var pq = prods.reduce(function (s, p) { return s + (p.qty || 0); }, 0), left = x.amount;
        var det = (x.promo || 'Scheme ' + x.scheme) + (x.start ? ' (' + beD(x.start) + '-' + beD(x.end || x.start) + ')' : '');
        prods.forEach(function (p, i) {
          var a = i === prods.length - 1 ? Math.round(left * 100) / 100 : Math.round((pq ? x.amount * (p.qty || 0) / pq : x.amount / prods.length) * 100) / 100;
          left -= a;
          rows.push({ contract: String(x.scheme), detail: det, kindText: kind, startDate: x.start, endDate: x.end || x.start, settleDate: '', code: String(p.code || 'S' + x.scheme), product: p.name || '',
            pma: tp || pmaOf(p.code, p.name) || pmaOf('', x.promo) || sh.pma, volume: price && p.qty ? Math.round(p.qty * price * 100) / 100 : '', qty: p.qty || 0, rate: x.support, unit: 'บาท', amount: a, fiDoc: '', total: x.amount,
            _file: it.name, _tab: sh.sheet, _price: price, _src: 'star' });
          n++;
        });
      });
      tabs.push({ name: sh.sheet, pma: tp, n: n });
    });
    return { name: it.name, rows: rows, tabs: tabs };
  }
  function starRows(it) {
    var rows = [];
    it.sheets.forEach(function (sh) {
      sh.schemes.forEach(function (x) {
        if (!x.start || !x.amount) return;
        var pcs = x.qty || x.prods.reduce(function (s, p) { return s + p.qty; }, 0);
        rows.push({ date: x.start, endDate: x.end, campaign: (x.promo || 'Scheme ' + x.scheme).slice(0, 150), pma: sh.pma, cost: x.amount, orders: pcs, revenue: '',
          note: 'Scheme ' + x.scheme + (x.support !== '' ? ' · ' + n2(x.support) + ' บาท/ชิ้น' : '') + ' · ขาย ' + n2(pcs) + ' ชิ้น · แท็บ ' + sh.sheet + (x.prods.length ? ' · ' + x.prods.map(function (p) { return p.name + ' ' + n2(p.qty); }).join(', ') : '') });
      });
    });
    return rows;
  }
  function starCard(it, i) {
    var rows = it.rows, sum = rows.reduce(function (s, r) { return s + r.cost; }, 0);
    return '<div class="panel pbox mkpv' + (it.on ? '' : ' off') + (it.on && !it.ch ? ' need' : '') + '" id="mkCf' + i + '">'
      + '<label class="mkon"><input type="checkbox" data-fon="' + i + '"' + (it.on ? ' checked' : '') + '> <b>📄 ' + esc(it.name) + '</b></label>'
      + (it.on ? '<div class="mknote" style="margin-top:0">ไฟล์รายงานแสตมป์ / ดาว 7-Eleven (Report Summary by Supplier) · ' + it.sheets.length + ' แท็บ · แยกกลุ่ม PMA ตามแท็บ</div>'
        + '<div class="xsub2">ลงเป็นค่าใช้จ่ายการตลาด ช่องทาง *' + (it.ch ? '' : ' <b class="mkbad">— เลือกก่อนบันทึก</b>') + '</div><div class="pchips">' + CHK.map(function (c) { return '<button type="button" class="chip' + (it.ch === c ? ' on' : '') + '" data-fi="' + i + '" data-ch="' + c + '">' + CH[c] + '</button>'; }).join('') + '</div>'
        + it.sheets.map(function (sh, k) {
          var ss = sh.schemes.reduce(function (s, x) { return s + x.amount; }, 0), pc = sh.schemes.reduce(function (s, x) { return s + (x.qty || x.prods.reduce(function (t, p) { return t + p.qty; }, 0)); }, 0);
          return '<div class="mkstsh" style="--p:' + PMAC[sh.pma || ''] + '"><div class="mkrow" style="justify-content:space-between;flex-wrap:wrap"><b>แท็บ "' + esc(sh.sheet) + '"</b>'
            + '<label class="mkpmsel">กลุ่ม <select data-fi="' + i + '" data-spma="' + k + '"><option value="">ไม่ระบุ</option><option value="32"' + (sh.pma === '32' ? ' selected' : '') + '>PMA 32 น้ำพริก</option><option value="33"' + (sh.pma === '33' ? ' selected' : '') + '>PMA 33 ก๋วยเตี๋ยว</option></select></label></div>'
            + '<div class="mknote" style="margin:2px 0 6px">' + (sh.guessed ? '<span class="mkok">✓ ดูจากรหัสสินค้าในแท็บ</span> · ' : '<span class="mkbad">⚠ หากลุ่มจากรหัสสินค้าไม่ได้ — เลือกเอง</span> · ') + sh.schemes.length + ' โปร · ขาย ' + n2(pc) + ' ชิ้น · เรียกเก็บ <b>' + n2(ss) + '</b> บาท</div>'
            + '<div class="mkscroll" style="max-height:220px"><table class="mktbl mkst2"><thead><tr><th>ช่วงโปร</th><th>โปรโมชั่น / สินค้า</th><th class="r">ชิ้น</th><th class="r">บาท/ชิ้น</th><th class="r">เรียกเก็บ (บาท)</th></tr></thead><tbody>'
            + sh.schemes.map(function (x) {
              return '<tr><td>' + esc(rng(x.start, x.end)) + '</td><td><b>' + esc(x.promo || 'Scheme ' + x.scheme) + '</b>' + x.prods.map(function (p) { return '<div class="mknote" style="margin:0">' + esc(p.name) + ' · ' + n2(p.qty) + ' ชิ้น</div>'; }).join('') + '</td>'
                + '<td class="r">' + n2(x.qty || x.prods.reduce(function (t, p) { return t + p.qty; }, 0)) + '</td><td class="r">' + (x.support === '' ? '-' : n2(x.support)) + '</td><td class="r">' + n2(x.amount) + '</td></tr>';
            }).join('') + '</tbody></table></div></div>';
        }).join('')
        + '<div class="mknote"><span class="mkok">✓ ' + rows.length + ' โปร</span> · ค่าใช้จ่ายรวม <b>' + n2(sum) + '</b> บาท · ผูกกับแคมเปญ: ติ๊กในกล่อง 💰 ด้านบน หรือหน้า "รายละเอียดแคมเปญ" → ปุ่มค่าใช้จ่าย</div>'
        : '<div class="mknote">ไม่นำเข้าไฟล์นี้</div>') + '</div>';
  }
  // ---------- นำเข้าหลายไฟล์พร้อมกัน (ผู้ใช้ขอ 14/12/69) ----------
  // วางไฟล์ได้ทั้ง 2 ช่อง: ระบบแยกเองว่าไฟล์ไหนเป็น Report Stamp (ยอดขาย) / ไฟล์ค่าใช้จ่าย → ตรวจในหน้าต่างเดียว กดบันทึกครั้งเดียว
  function importAny(files) {
    var stamp = [], costs = [], posts = [], bad = [], seq = Promise.resolve(), n = 0;
    toast('กำลังอ่านไฟล์ ' + files.length + ' ไฟล์…');
    files.forEach(function (f) {
      seq = seq.then(function () { n++; return readFile(f).then(function (sheets) {
        // ยอดขาย: อ่านทุกแท็บ · ชื่อแท็บบอก PMA ได้ (แทนการเดาจากรหัสสินค้า)
        var r = [], tabs = [];
        sheets.forEach(function (sh) {
          var rr = parseStamp(sh.aoa) || parseRedeem(sh.aoa); if (!rr || !rr.length) return;
          var tp = tabPma(sh.name);
          rr.forEach(function (x) { x._file = f.name; x._tab = sh.name; if (tp) x.pma = tp; });
          tabs.push({ name: sh.name, pma: tp, n: rr.length }); r = r.concat(rr);
        });
        if (r.length) { stamp.push({ name: f.name, rows: r, tabs: tabs, f: f }); return; }
        var po = null;
        sheets.some(function (sh) { po = parsePosts(sh.aoa); return po; });
        if (po) { if (po.length) posts.push({ name: f.name, rows: po, on: true }); else bad.push(f.name + ' (ไม่พบโพสต์)'); return; }
        var st = parseStar(sheets, f.name); if (st) { var ss2 = starSales(st); ss2.f = f; if (ss2.rows.length) stamp.push(ss2); else bad.push(f.name + ' (ไม่พบยอดเรียกเก็บ)'); return; }
        var hr = 0, best = -1, aoa = sheets[0] ? sheets[0].aoa : [];
        sheets.forEach(function (sh) {
          for (var i = 0; i < Math.min(20, sh.aoa.length); i++) { var m = findCols(sh.aoa[i]), sc = Object.keys(m).length + (m.cost != null ? 2 : 0) + (m.date != null ? 2 : 0); if (sc > best) { best = sc; hr = i; aoa = sh.aoa; } }
        });
        var head = (aoa[hr] || []).map(function (x) { return String(x).trim(); });
        var it = { name: f.name, aoa: aoa, hr: hr, head: head, map: findCols(head), ch: guessCh(head, f.name), pma: '', on: true };
        it.rows = costRows(it);
        if (!it.rows.length && it.map.cost == null) { bad.push(f.name + ' (ไม่พบคอลัมน์วันที่ / ค่าใช้จ่าย)'); return; }
        costs.push(it);
      }, function (e) { bad.push(f.name); }); });
    });
    seq.then(function () {
      if (!stamp.length && !costs.length && !posts.length) return toast('อ่านไฟล์ไม่ได้: ' + bad.join(', '));
      previewAll(stamp, costs, bad, posts);
    });
  }
  // ไม่มีราคาในชื่อโปร → ผู้ใช้กรอกราคาขายต่อหน่วยเองได้ (ผู้ใช้ขอ 15/12/69) · ยอดขาย = จำนวน × ราคา (ค่าประมาณ)
  var EST_AUTO = ' · ยอดขายประมาณการ (จำนวน × ราคาโปร)', EST_MAN = ' · ยอดขายประมาณการ (จำนวน × ราคาที่กรอก)';
  function baseKind(x) { return x._src === 'star' ? ST_KIND : 'ค่า REDEMPTION'; }
  function setPrice(rows, price, man) {
    rows.forEach(function (x) {
      if (x._auto == null) x._auto = x._man ? '' : (x._price || '');
      var p = price > 0 ? Math.round(price * 100) / 100 : 0;
      if (!p && x._auto) { p = x._auto; man = false; }   // ล้างช่อง = กลับไปใช้ราคาจากชื่อโปร
      x._price = p || ''; x._man = !!(p && man);
      x.volume = p && x.qty ? Math.round(x.qty * p * 100) / 100 : '';
      x.kindText = baseKind(x) + (p ? (x._man ? EST_MAN : EST_AUTO) : '');
    });
  }
  function stampHtml(rows) {
    var C = {}, have = {};
    H.data.sales.forEach(function (s) { have[s.contract] = 1; });
    rows.forEach(function (x) { var c = C[x.contract] || (C[x.contract] = { contract: x.contract, detail: x.detail, start: x.startDate, end: x.endDate, total: x.total, n: 0, vol: { '32': 0, '33': 0, '': 0 }, red: { '32': 0, '33': 0, '': 0 }, rate: x.rate, unit: x.unit, file: x._file, rd: x.qty != null, src: x._src, est: /ประมาณการ/.test(x.kindText || ''), price: x._price, man: !!x._man, auto: x._auto == null ? (x._man ? '' : x._price) : x._auto, qty: 0 }); c.n++; c.vol[x.pma] += Number(x.volume) || 0; c.red[x.pma] += Number(x.amount) || 0; c.qty += Number(x.qty) || 0; });
    return Object.keys(C).map(function (k) { return C[k]; }).map(function (c) {
      var red = c.red['32'] + c.red['33'] + c.red[''], match = c.total === '' || Math.abs(red - c.total) < 1;
      return '<div class="panel pbox mkpv" data-stc="' + esc(c.contract) + '"><b>' + esc(c.detail || 'สัญญา ' + c.contract) + '</b>'
        + '<div class="mknote">📄 ' + esc(c.file) + ' · ' + (c.src === 'star' ? 'ไฟล์แสตมป์ / ดาว · Scheme ' : c.rd ? 'ไฟล์ค่า REDEMPTION · Event ' : 'สัญญา ') + esc(c.contract) + ' · ' + esc(rng(c.start, c.end)) + ' · ' + c.n + ' สินค้า · ' + (c.rd ? 'ขายได้ ' + n2(c.qty) + ' หน่วย · สนับสนุน ' + n2(c.rate) + ' บาท/หน่วย' : 'อัตรา ' + n2(c.rate) + esc(c.unit)) + (have[c.contract] ? ' · <b class="mkbad">นำเข้าแล้ว — จะแทนที่ข้อมูลเดิม</b>' : '') + '</div>'
        + (c.rd ? (c.est ? '<div class="mkest">≈ ยอดขายเป็นค่าประมาณ: ไฟล์นี้ไม่มียอดขายเป็นบาท ระบบคิดจาก จำนวน ' + n2(c.qty) + ' × ราคา ' + n2(c.price) + ' บาท/หน่วย ' + (c.man ? '(ราคาที่กรอกเอง)' : '(จากชื่อโปร)') + '</div>' : '<div class="mkwarn">ไฟล์นี้ไม่มียอดขายเป็นบาท และไม่มีราคาในชื่อโปร — กรอก "ราคาขายต่อหน่วย" ด้านล่าง ระบบจะคำนวณยอดขายให้ (ไม่กรอกก็บันทึกได้ นับเฉพาะ' + (c.src === 'star' ? 'ยอดเรียกเก็บ (เป็น Redemption)' : ' Redemption') + ' และจำนวนชิ้น)</div>')
          + '<div class="mkpr' + (c.est ? '' : ' need') + '"><label>ราคาขายต่อหน่วย (บาท)<input type="number" inputmode="decimal" min="0" step="0.01" data-spr="' + esc(c.contract) + '" value="' + (c.price || '') + '" placeholder="เช่น 30"></label>'
          + '<small>' + (c.n > 1 ? 'ใช้ราคานี้กับทุกสินค้าในโปรนี้ (' + c.n + ' สินค้า) · ' : '') + (c.auto ? 'ราคาจากชื่อโปร ' + n2(c.auto) + ' บาท · แก้ได้ ลบช่องนี้ = กลับไปใช้ราคาจากชื่อโปร' : 'ราคาที่ลูกค้าจ่ายต่อ 1 หน่วย (ราคาโปร) · พิมพ์แล้วกดออกจากช่อง ยอดขายจะคำนวณใหม่') + '</small></div>' : '')
        + '<table class="mktbl" style="margin-top:6px"><thead><tr><th>กลุ่ม</th><th class="r">ยอดขาย' + (c.est ? ' ≈' : '') + ' (บาท)</th><th class="r">Redemption (บาท)</th></tr></thead><tbody>'
        + ['32', '33', ''].filter(function (k) { return c.vol[k] || c.red[k]; }).map(function (k) { return '<tr><td><span class="mktag" style="--t:' + PMAC[k] + '">' + (k ? 'PMA ' + k + ' ' + PMAS[k] : 'อื่น ๆ') + '</span></td><td class="r">' + (c.rd && !c.est ? '<span class="muted">ไม่มีในไฟล์</span>' : n2(c.vol[k])) + '</td><td class="r">' + n2(c.red[k]) + '</td></tr>'; }).join('')
        + '</tbody></table><div class="mknote">' + (match ? '<span class="mkok">✓ Redemption รวม ' + n2(red) + ' ตรงกับยอดรวมในไฟล์</span>' : '<span class="mkbad">⚠ Redemption รวม ' + n2(red) + ' ไม่ตรงกับยอดรวมในไฟล์ ' + n2(c.total) + '</span>') + '</div></div>';
    }).join('');
  }
  function costCard(it, i) {
    if (it.star) return starCard(it, i);
    var rows = it.rows || [], sum = rows.reduce(function (s, r) { return s + r.cost; }, 0);
    var from = rows.reduce(function (s, r) { return !s || r.date < s ? r.date : s; }, ''), to = rows.reduce(function (s, r) { var e = r.endDate || r.date; return e > s ? e : s; }, '');
    var sel = function (key, label) {
      return '<label>' + label + '<select data-fi="' + i + '" data-map="' + key + '"><option value="">— ไม่มี —</option>' + it.head.map(function (h, j) { return h ? '<option value="' + j + '"' + (it.map[key] === j ? ' selected' : '') + '>' + esc(h) + '</option>' : ''; }).join('') + '</select></label>';
    };
    return '<div class="panel pbox mkpv' + (it.on ? '' : ' off') + (it.on && !it.ch ? ' need' : '') + '" id="mkCf' + i + '">'
      + '<label class="mkon"><input type="checkbox" data-fon="' + i + '"' + (it.on ? ' checked' : '') + '> <b>📄 ' + esc(it.name) + '</b></label>'
      + (it.on ? '<div class="xsub2">ช่องทาง *' + (it.ch ? '' : ' <b class="mkbad">— เลือกก่อนบันทึก</b>') + '</div><div class="pchips">' + CHK.map(function (c) { return '<button type="button" class="chip' + (it.ch === c ? ' on' : '') + '" data-fi="' + i + '" data-ch="' + c + '">' + CH[c] + '</button>'; }).join('') + '</div>'
        + '<div class="mkmap"><label>กลุ่ม PMA<select data-fi="' + i + '" data-pm="1"><option value="">ไม่ระบุ (แบ่งตามยอดขาย)</option><option value="32"' + (it.pma === '32' ? ' selected' : '') + '>PMA 32 น้ำพริก</option><option value="33"' + (it.pma === '33' ? ' selected' : '') + '>PMA 33 ก๋วยเตี๋ยว</option></select></label></div>'
        + (rows.length ? '<div class="mknote"><span class="mkok">✓ อ่านได้ ' + rows.length + ' แถว</span> · ' + esc(rng(from, to)) + ' · ค่าใช้จ่ายรวม <b>' + n2(sum) + '</b> บาท'
          + (it.map.orders != null ? ' · คำสั่งซื้อ ' + n2(rows.reduce(function (s, r) { return s + (Number(r.orders) || 0); }, 0)) : '') + (it.map.revenue != null ? ' · รายได้ ' + n2(rows.reduce(function (s, r) { return s + (Number(r.revenue) || 0); }, 0)) : '') + '</div>'
          : '<div class="mkwarn">ยังอ่านไม่ได้ — เลือกคอลัมน์ "วันที่" และ "ค่าใช้จ่าย" ด้านล่างให้ถูก</div>')
        + '<details class="gdmore"' + (rows.length ? '' : ' open') + '><summary>คอลัมน์ในไฟล์ / ดูแถวที่อ่านได้</summary><div class="mkmap">'
        + sel('date', 'วันที่ *') + sel('endDate', 'ถึงวันที่') + sel('campaign', 'แคมเปญ / รายการ') + sel('cost', 'ค่าใช้จ่าย (บาท) *') + sel('orders', 'คำสั่งซื้อ') + sel('revenue', 'รายได้') + '</div>'
        + (rows.length ? '<div class="mkscroll" style="max-height:260px"><table class="mktbl"><thead><tr><th>วันที่</th><th>แคมเปญ / รายการ</th><th class="r">ค่าใช้จ่าย</th><th class="r">คำสั่งซื้อ</th><th class="r">รายได้</th></tr></thead><tbody>'
          + rows.slice(0, 40).map(function (r) { return '<tr><td>' + esc(rng(r.date, r.endDate || r.date)) + '</td><td>' + esc(r.campaign || '-') + '</td><td class="r">' + n2(r.cost) + '</td><td class="r">' + (r.orders === '' ? '-' : n2(r.orders)) + '</td><td class="r">' + (r.revenue === '' ? '-' : n2(r.revenue)) + '</td></tr>'; }).join('')
          + '</tbody></table></div>' + (rows.length > 40 ? '<div class="mknote">แสดง 40 แถวแรก จาก ' + rows.length + '</div>' : '') : '') + '</details>'
        : '<div class="mknote">ไม่นำเข้าไฟล์นี้</div>') + '</div>';
  }
  function previewAll(stamp, costs, bad, posts) {
    posts = posts || [];
    var stampRows = [].concat.apply([], stamp.map(function (x) { return x.rows; }));
    // เลือกค่าใช้จ่ายการตลาดของแคมเปญในไฟล์ยอดขาย (ผู้ใช้ขอ 14/12/69)
    var keys = [], seenK = {}; stampRows.forEach(function (x) { var k = 'C' + x.contract; if (!seenK[k]) { seenK[k] = 1; keys.push(k); } });
    // ค่าใช้จ่ายแสตมป์เดิมของ Scheme ที่กำลังนำเข้าเป็นแคมเปญ จะถูกลบตอนบันทึก (Mkt.gs) → ไม่ให้เลือก
    var stS = {}; stampRows.forEach(function (x) { if (x._src === 'star') stS[x.contract] = 1; });
    // นำเข้าไฟล์เดิมซ้ำ → ใช้ราคาที่เคยกรอกไว้ของโปรนั้น
    var oldP = {}; H.data.sales.forEach(function (s) { if (/ราคาที่กรอก/.test(s.kindText || '') && Number(s.qty) > 0 && Number(s.volume) > 0 && !oldP[s.contract]) oldP[s.contract] = Math.round(s.volume / s.qty * 100) / 100; });
    var byC = {}; stampRows.forEach(function (x) { if (x.qty != null) (byC[x.contract] = byC[x.contract] || []).push(x); });
    Object.keys(byC).forEach(function (k) { if (oldP[k] && !byC[k].some(function (x) { return x._price; })) setPrice(byC[k], oldP[k], true); });
    var gs = costGroups(H.data.costs.filter(function (c) { var m = c.channel === 'star' && String(c.note || '').match(/^Scheme\s+(\S+)/); return !(m && stS[m[1]]); }));
    // ค่าใช้จ่ายแยกทีละยอดขาย (ผู้ใช้ขอ 16/12/69): 1 แคมเปญ = 1 กล่องเลือกของตัวเอง
    var mkPend = function () { return costs.map(function (c, i) { return { i: i, name: c.name, ch: c.ch, sum: (c.rows || []).reduce(function (a, r) { return a + (Number(r.cost) || 0); }, 0), sel: false }; }); };
    var KS = keys.map(function (k, n) {
      var x = stampRows.filter(function (r) { return 'C' + r.contract === k; })[0] || {}, o = { k: k, n: n, sel: {}, pend: mkPend(), title: x.detail || 'สัญญา ' + x.contract, sub: rng(x.startDate, x.endDate) + (x._file ? ' · 📄 ' + x._file : '') };
      H.data.costs.forEach(function (c) { if (linksOf(c).indexOf(k) >= 0) o.sel[c.id] = true; });
      o.had = Object.keys(o.sel).length > 0; return o;
    });
    var tabNote = stamp.filter(function (x) { return x.tabs && (x.tabs.length > 1 || x.tabs.some(function (t) { return t.pma; })); }).map(function (x) {
      return '<div class="mknote">📑 ' + esc(x.name) + ': ' + x.tabs.map(function (t) { return 'แท็บ "' + esc(t.name) + '" → ' + (t.pma ? 'PMA ' + t.pma + ' ' + PMAS[t.pma] : 'ดูจากรหัสสินค้า') + ' (' + t.n + ')'; }).join(' · ') + '</div>';
    }).join('');
    var nFiles = function () { return stamp.length + costs.filter(function (c) { return c.on; }).length + posts.filter(function (c) { return c.on; }).length; };
    var okText = function () { return 'บันทึกทั้งหมด (' + nFiles() + ' ไฟล์)'; };
    var syncPend = function () {
      KS.forEach(function (K) {
        var box = $('mkPick' + K.n); if (!box) return;
        K.pend.forEach(function (p) { var c = costs[p.i]; p.ch = c.ch; p.sum = (c.rows || []).reduce(function (a, r) { return a + (Number(r.cost) || 0); }, 0); if (!c.on) p.sel = false; });
        box.innerHTML = pickHtml(gs, K.sel, [K.k], K.pend.filter(function (p) { return costs[p.i].on; })); kSum(K);
        Array.prototype.forEach.call(box.querySelectorAll('[data-mixed]'), function (x) { x.indeterminate = true; });
      });
    };
    var kSum = function (K) {
      var a = $('mkPkSum' + K.n), b = $('mkPkS' + K.n); if (a) a.innerHTML = pickSum(K.sel, K.pend);
      var s = 0, n = 0; H.data.costs.forEach(function (c) { if (K.sel[c.id]) { s += Number(c.cost) || 0; n++; } }); K.pend.forEach(function (p) { if (p.sel) { s += p.sum; n++; } });
      if (b) { b.className = 'mkcps' + (n ? ' on' : ''); b.textContent = n ? '✓ ' + n + ' รายการ · ' + n2(s) + ' บาท' : 'ยังไม่เลือก'; }
    };
    var drawCosts = function () {
      costs.forEach(function (it, i) { var el = $('mkCf' + i); if (el) el.outerHTML = costCard(it, i); });
      $('mOk').textContent = okText();
    };
    openModal({ title: 'ตรวจก่อนบันทึก — ' + (stamp.length + costs.length + posts.length) + ' ไฟล์', sub: [stamp.length ? 'ยอดขาย ' + stamp.length + ' ไฟล์' : '', costs.length ? 'ค่าใช้จ่าย ' + costs.length + ' ไฟล์' : '', posts.length ? 'สถิติโพสต์ ' + posts.length + ' ไฟล์' : ''].filter(String).join(' · '),
      icon: 'mkup', color: '#B45309', wide: true, ok: okText(),
      body: (bad.length ? '<div class="mkwarn">อ่านไม่ได้ (ไม่นำเข้า): ' + esc(bad.join(', ')) + '</div>' : '')
        + (stamp.length ? '<div class="mksec" style="--p:#B45309;margin-top:0">① ยอดขายช่วงโปรโมชั่น + Redemption (' + stamp.length + ' ไฟล์)</div>' + tabNote + stampHtml(stampRows)
          + (stampRows.some(function (x) { return !x.pma; }) ? '<div class="mkwarn">มีสินค้าที่ไม่ใช่ PMA 32 / 33 ' + stampRows.filter(function (x) { return !x.pma; }).length + ' รายการ — นับเป็น "อื่น ๆ"</div>' : '') : '')
        + (stamp.length ? '<div class="mksec" style="--p:#6D28D9">💰 ค่าใช้จ่ายการตลาด แยกทีละยอดขาย (' + KS.length + ' แคมเปญ)</div>'
          + '<div class="mkhint">' + (KS.length > 1 ? 'แตะแต่ละแคมเปญ แล้วติ๊กค่าใช้จ่ายของแคมเปญนั้น — ระบบนับให้เฉพาะแคมเปญที่ติ๊ก (ติ๊กรายการเดียวกันหลายแคมเปญ = แบ่งตามยอดขาย)' : 'ติ๊กทุกรายการที่ใช้กับแคมเปญนี้') + ' · ไม่มีในรายการ? กดเพิ่มด้านล่าง</div>'
          + KS.map(function (K) {
            return '<details class="mkcpk"' + (KS.length === 1 ? ' open' : '') + '><summary><span class="mkcpn">' + (K.n + 1) + '</span><span class="mkcpt"><b>' + esc(K.title) + '</b><small>' + esc(K.sub) + '</small></span><span class="mkcps" id="mkPkS' + K.n + '"></span></summary>'
              + (KS.length > 1 && K.n ? '<button type="button" class="btn btn-line btn-sm" data-cpy="' + K.n + '" style="width:auto;margin:2px 0 8px">⧉ ใช้เหมือนแคมเปญที่ ' + K.n + '</button>' : '')
              + '<div id="mkPick' + K.n + '">' + pickHtml(gs, K.sel, [K.k], K.pend) + '</div><div class="mksum" id="mkPkSum' + K.n + '"></div></details>';
          }).join('')
          + '<button type="button" class="btn btn-line btn-sm" id="mkPkNew" style="width:auto;margin-top:4px">＋ กรอกค่าใช้จ่ายเพิ่ม (ปิดหน้านี้ไปกรอกก่อน)</button>' : '')
        + (costs.length ? '<div class="mksec" style="--p:#7C3AED">② ค่าใช้จ่ายการตลาด (' + costs.length + ' ไฟล์)</div>' + costs.map(costCard).join('')
          + '<div class="mknote">นำเข้าไฟล์ช่วงเดิมซ้ำได้ — แถววันเดียวกันของไฟล์เดิมจะถูกแทนที่ ไม่นับซ้ำ</div>' : '')
        + (posts.length ? '<div class="mksec" style="--p:#1877F2">③ ผลตอบรับโพสต์ Facebook (' + posts.length + ' ไฟล์)</div>' + posts.map(postCard).join('') : ''),
      check: function () {
        if (!nFiles()) return 'ไม่มีไฟล์ที่จะบันทึก — ติ๊กไฟล์ที่ต้องการนำเข้า';
        var noCh = costs.filter(function (c) { return c.on && !c.ch; }), noRow = costs.filter(function (c) { return c.on && !(c.rows && c.rows.length); });
        if (noCh.length) { var e = $('mkCf' + costs.indexOf(noCh[0])); if (e) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); return 'เลือกช่องทางของไฟล์: ' + noCh.map(function (c) { return c.name; }).join(', '); }
        if (noRow.length) return 'ยังอ่านแถวค่าใช้จ่ายไม่ได้: ' + noRow.map(function (c) { return c.name; }).join(', ') + ' — เลือกคอลัมน์ หรือเอาติ๊กออก';
        return '';
      },
      submit: function () {
        var jobs = stamp.map(function (x) { return { kind: 's', x: x }; }).concat(costs.filter(function (c) { return c.on; }).map(function (c) { return { kind: 'c', x: c }; })).concat(posts.filter(function (c) { return c.on; }).map(function (c) { return { kind: 'p', x: c }; }));
        var done = 0, msg = [], seq = Promise.resolve();
        jobs.forEach(function (j) {
          seq = seq.then(function () {
            $('mOk').innerHTML = '<span class="spinner"></span>กำลังบันทึกไฟล์ ' + (done + 1) + ' / ' + jobs.length;
            var p = j.kind === 's' ? keepSrc(j.x).then(function (sid) { return call('mktImportSales', state.token, { file: j.x.name, rows: j.x.rows, srcId: sid }); }) : j.kind === 'p' ? call('mktImportPosts', state.token, { file: j.x.name, rows: j.x.rows }) : call('mktImportCosts', state.token, { file: j.x.name, channel: j.x.ch, pma: j.x.pma, rows: j.x.rows });
            return p.then(function (r) {
              if (!r.ok) throw new Error(j.x.name + ': ' + (r.error || 'บันทึกไม่ได้'));
              done++;
              if (j.kind === 's') { stamp.splice(stamp.indexOf(j.x), 1); msg.push('ยอดขาย ' + (r.added + r.replaced) + ' รายการ'); }
              else if (j.kind === 'p') { j.x.on = false; msg.push('โพสต์ ' + (r.added + r.replaced) + ' โพสต์'); }
              else { j.x.on = false; j.x._ids = r.ids || []; msg.push(CH[j.x.ch] + ' ' + baht(r.total) + ' บาท'); }
            });
          });
        });
        var linked = 0;
        KS.forEach(function (K) {
          seq = seq.then(function () {
            var ids = Object.keys(K.sel);
            K.pend.forEach(function (p) { if (p.sel) ids = ids.concat(costs[p.i]._ids || []); });
            if (!ids.length && !K.had) return;
            $('mOk').innerHTML = '<span class="spinner"></span>กำลังผูกค่าใช้จ่าย แคมเปญ ' + (K.n + 1) + ' / ' + KS.length + '…';
            return call('mktLinkCosts', state.token, [K.k], ids).then(function (r) { if (!r.ok) throw new Error(r.error || 'ผูกค่าใช้จ่ายไม่ได้'); linked += r.linked; K.had = ids.length > 0; });
          });
        });
        if (KS.length) seq = seq.then(function () { if (linked) msg.push('ผูกค่าใช้จ่าย ' + linked + ' รายการ'); });
        return seq.then(function () {
          closeModal(); reload('บันทึกครบ ' + done + ' ไฟล์ · ' + msg.join(' · '));
        }, function (e) {
          H.data = null; H.load().then(renderNav);
          return 'บันทึกแล้ว ' + done + ' ไฟล์ · ' + e.message + ' (ไฟล์ที่บันทึกแล้วจะไม่ถูกบันทึกซ้ำ กดอีกครั้งเพื่อทำต่อ)';
        });
      },
      onOpen: function () {
        var body = $('mBody');
        body.addEventListener('change', function (e) {
          var t = e.target; if (!t.matches || !t.matches('[data-spr]')) return;
          var k = t.getAttribute('data-spr'), rs = byC[k] || [], v = Number(String(t.value).replace(/,/g, ''));
          if (t.value !== '' && !(v > 0)) { t.value = ''; v = 0; toast('ราคาต้องมากกว่า 0'); }
          setPrice(rs, v, true);
          var card = body.querySelector('[data-stc="' + (window.CSS && CSS.escape ? CSS.escape(k) : k) + '"]');
          if (card) card.outerHTML = stampHtml(rs);
        });
        KS.forEach(function (K) { kSum(K); bindPick($('mkPick' + K.n), gs, K.sel, K.pend, function () { kSum(K); }); });
        body.addEventListener('click', function (e) {
          var b = e.target.closest('[data-cpy]'); if (!b) return;
          var K = KS[+b.getAttribute('data-cpy')], P = KS[K.n - 1];
          K.sel = {}; Object.keys(P.sel).forEach(function (id) { K.sel[id] = true; });
          K.pend.forEach(function (p, j) { p.sel = P.pend[j].sel; });
          var box = $('mkPick' + K.n), nb = box.cloneNode(false); box.parentNode.replaceChild(nb, box);
          bindPick(nb, gs, K.sel, K.pend, function () { kSum(K); }); syncPend(); toast('ใช้รายการเดียวกับแคมเปญที่ ' + (P.n + 1));
        });
        if ($('mkPkNew')) $('mkPkNew').addEventListener('click', function () {
          ask({ title: 'ไปกรอกค่าใช้จ่ายก่อน?', text: 'หน้าต่างนำเข้านี้จะปิด (ยังไม่บันทึก) — กรอกค่าใช้จ่ายแล้วเลือกไฟล์ยอดขายใหม่อีกครั้ง', ok: 'ไปกรอกค่าใช้จ่าย' }).then(function (yes) { if (yes) { closeModal(); costSetDlg(null); } });
        });
        body.addEventListener('click', function (e) {
          var b = e.target.closest('[data-ch]'); if (!b || !b.hasAttribute('data-fi')) return;
          costs[+b.getAttribute('data-fi')].ch = b.getAttribute('data-ch'); drawCosts(); syncPend();
        });
        body.addEventListener('change', function (e) {
          var t = e.target, i = t.getAttribute('data-fi');
          if (t.hasAttribute('data-fon')) { costs[+t.getAttribute('data-fon')].on = t.checked; drawCosts(); syncPend(); return; }
          if (t.hasAttribute('data-pon')) { posts[+t.getAttribute('data-pon')].on = t.checked; $('mOk').textContent = okText(); t.closest('.mkpv').classList.toggle('off', !t.checked); return; }
          if (i == null) return;
          var it = costs[+i];
          if (t.hasAttribute('data-spma')) { it.sheets[+t.getAttribute('data-spma')].pma = t.value; it.rows = starRows(it); drawCosts(); syncPend(); return; }
          if (t.hasAttribute('data-pm')) { it.pma = t.value; return; }
          if (t.hasAttribute('data-map')) { it.map[t.getAttribute('data-map')] = t.value === '' ? undefined : +t.value; it.rows = costRows(it); drawCosts(); syncPend(); var d2 = $('mkCf' + i).querySelector('details'); if (d2) d2.open = true; }
        });
      } });
  }

  // ==================== รายละเอียดแคมเปญ ====================
  function campPage() {
    var d = H.data, M = model(d), q = H.q;
    if (q.cg == null) q.cg = '';
    var list = d.promos.filter(function (p) { return !q.cg || p.pma === q.cg; }).sort(function (a, b) { return String(b.startDate).localeCompare(String(a.startDate)); });
    var vol = function (p) { var S = M.sub[campKey(p)]; return S ? S.own.vol[p.pma || ''] : 0; };
    var mtag = function (p) {
      var k = campKey(p), r = M.root(k), T = M.list.filter(function (x) { return x.key === r; })[0];
      if (r !== k && T) return '<br><span class="mkmgt">🔗 รวมอยู่ใน "' + esc(T.name('')) + '"</span> <button type="button" class="mkren" data-umrg="' + esc(k) + '">แยกออก</button>';
      if (T && T.subs && T.key === k) return '<br><span class="mkmgt">🔗 แคมเปญหลัก · รวม ' + T.subs.length + ' แคมเปญ</span>' + redRemark(T.subs, p.pma || '') + ' <button type="button" class="mkren" data-umrg="' + esc(k) + '" data-all="1">แยกออกทั้งหมด</button>';
      return '';
    };
    var lnkCell = function (p) {
      var k = campKey(p), a = d.costs.filter(function (c) { return linksOf(c).indexOf(k) >= 0; });
      return '<button type="button" class="btn btn-line btn-sm" data-lnk="' + esc(k) + '" data-lt="' + esc(p.name || rng(p.startDate, p.endDate)) + '" style="width:auto;white-space:nowrap">' + (a.length ? '🔗 ' + a.length + ' รายการ · ' + baht(a.reduce(function (x, c) { return x + (Number(c.cost) || 0); }, 0)) : '＋ เลือกค่าใช้จ่าย') + '</button>';
    };
    $('main').innerHTML = '<h3>รายละเอียดแคมเปญ</h3><div class="mkbar"><div class="pchips">' + [['', 'ทั้งหมด', 'pmall'], ['32', 'PMA 32 · น้ำพริก', 'pm32'], ['33', 'PMA 33 · ก๋วยเตี๋ยว', 'pm33']].map(function (c) { return '<button type="button" class="chip ' + c[2] + (q.cg === c[0] ? ' on' : '') + '" data-cg="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>'
      + '<span class="mkrow" style="margin:0"><button type="button" class="btn btn-line" id="mkMrg" style="width:auto">🔗 รวมยอดแคมเปญเดียวกัน</button><button type="button" class="btn btn-primary" id="mkNewP" style="width:auto">＋ เพิ่มแคมเปญ (ไม่มีไฟล์)</button></span></div>'
      + (list.length ? '<div class="mkscroll"><table class="mktbl"><thead><tr><th>ช่วงโปรโมชั่น</th><th>PMA</th><th>ชื่อ Campaign</th><th>เงื่อนไข</th><th class="r">% Redemption</th><th class="r">ค่าใช้จ่าย KOL</th><th class="r">ยอดขาย</th><th>ค่าใช้จ่ายการตลาดที่ผูก</th><th>สถานะ</th></tr></thead><tbody>'
        + list.map(function (p) {
          return '<tr class="tap" data-pid="' + esc(p.id) + '" tabindex="0" role="button" style="cursor:pointer"><td>' + esc(rng(p.startDate, p.endDate)) + '<br><small class="muted">' + esc(p.contract ? 'สัญญา ' + p.contract : 'กรอกเอง') + '</small></td><td><span class="mktag" style="--t:' + PMAC[p.pma || ''] + '">' + (p.pma || '-') + '</span></td><td>' + esc(p.name) + mtag(p) + '</td><td>' + esc(p.condition || '—') + '</td>'
            + '<td class="r">' + (p.redeemPct === '' ? '—' : n2(p.redeemPct) + '%') + '</td><td class="r">' + (p.kolCost === '' ? '—' : baht(p.kolCost)) + '</td><td class="r">' + (vol(p) ? baht(vol(p)) : '-') + '</td><td>' + lnkCell(p) + '</td><td>' + (needInfo(p) ? '<span class="mkst no">⚠ ยังไม่ครบ</span>' : '<span class="mkst ok">✓ ครบ</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div><div class="mknote">แตะแถวเพื่อแก้รายละเอียด</div>'
        : '<div class="panel empty">ยังไม่มีแคมเปญ — นำเข้าไฟล์ Report Stamp หรือกด "เพิ่มแคมเปญ"</div>');
    on('[data-cg]', 'click', function (el) { q.cg = el.getAttribute('data-cg'); campPage(); }, $('main'));
    $('mkNewP').addEventListener('click', function () { promoDlg(null, q.cg || '32'); });
    $('mkMrg').addEventListener('click', function () { mergeDlg(null); });
    on('[data-umrg]', 'click', function (el, e) { e.stopPropagation(); unmerge(el.getAttribute('data-umrg'), el.hasAttribute('data-all')); }, $('main'));
    on('[data-lnk]', 'click', function (el, e) { e.stopPropagation(); linkDlg(el.getAttribute('data-lnk'), el.getAttribute('data-lt')); }, $('main'));
    on('tr[data-pid]', 'click', function (el) { var p = d.promos.filter(function (x) { return x.id === el.getAttribute('data-pid'); })[0]; if (p) promoDlg(p); }, $('main'));
    on('tr[data-pid]', 'keydown', function (el, e) { if (e.key === 'Enter') el.click(); }, $('main'));
  }

  // ==================== ค่าใช้จ่ายการตลาด ====================
  function costPage() {
    var d = H.data, q = H.q;
    if (q.cc == null) q.cc = '';
    var all = d.costs.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var list = all.filter(function (c) { return !q.cc || c.channel === q.cc; });
    var sum = function (a) { return a.reduce(function (s, c) { return s + (Number(c.cost) || 0); }, 0); };
    var names = campNames(), gs = costGroups(d.costs);
    $('main').innerHTML = '<h3>ค่าใช้จ่ายการตลาด</h3>' + (!q.cc || q.cc === 'kol' ? kolBox(d) : '') + '<div class="mkbar"><div class="pchips">' + [['', 'ทั้งหมด']].concat(CHK.map(function (c) { return [c, CH[c]]; })).map(function (c) {
        var n = all.filter(function (x) { return !c[0] || x.channel === c[0]; }).length;
        return '<button type="button" class="chip' + (q.cc === c[0] ? ' on' : '') + '" data-cc="' + c[0] + '">' + c[1] + ' <em>' + n + '</em></button>';
      }).join('') + '</div><button type="button" class="btn btn-primary" id="mkNewC" style="width:auto">＋ กรอกค่าใช้จ่าย (หลายรายการได้)</button></div>'
      + '<div class="kpis">' + CHK.map(function (c) { var s = sum(all.filter(function (x) { return x.channel === c; })); return '<div class="kpi" style="--k:' + CHC[c] + '"><b>' + bshort(s) + '</b><span>' + CH[c] + ' (บาท)</span></div>'; }).join('') + '</div>'
      + (list.length ? '<div class="mkscroll"><table class="mktbl"><thead><tr><th>วันที่</th><th>ช่องทาง</th><th>แคมเปญ / รายการ</th><th>PMA</th><th class="r">ค่าใช้จ่าย</th><th class="r">คำสั่งซื้อ</th><th class="r">รายได้</th><th>ที่มา</th><th>ผูกกับแคมเปญ</th></tr></thead><tbody>'
        + list.slice(0, 500).map(function (c) {
          return '<tr class="tap" data-cid="' + esc(c.id) + '" tabindex="0" role="button" style="cursor:pointer"><td>' + esc(rng(c.date, c.endDate || c.date)) + '</td><td><span class="mktag" style="--t:' + CHC[c.channel] + '">' + esc(CH[c.channel] || c.channel) + '</span></td><td>' + esc(c.campaign || '-') + '</td><td>' + (c.pma || '-') + '</td>'
            + '<td class="r">' + n2(c.cost) + '</td><td class="r">' + (c.orders === '' ? '-' : n2(c.orders)) + '</td><td class="r">' + (c.revenue === '' ? '-' : n2(c.revenue)) + '</td><td><small>' + esc(isKol(c) ? 'ชีต KOL' + (c.title ? ' · ' + c.title : '') : c.file || (c.batch ? 'ชุด: ' + (c.title || CH[c.channel]) : 'กรอกเอง')) + '</small></td>'
            + '<td><small>' + (linksOf(c).length ? '🔗 ' + esc(linksOf(c).map(function (k) { return names[k] || k; }).join(' / ')) : '<span class="muted">นับตามวันที่</span>') + '</small></td></tr>';
        }).join('') + '</tbody><tfoot><tr><td colspan="4">รวม ' + list.length + ' รายการ</td><td class="r">' + n2(sum(list)) + '</td><td colspan="4"></td></tr></tfoot></table></div>'
        + (list.length > 500 ? '<div class="mknote">แสดง 500 รายการล่าสุด</div>' : '') + '<div class="mknote">แตะแถวเพื่อแก้ / ลบ</div>'
        : '<div class="panel empty">ยังไม่มีค่าใช้จ่าย — นำเข้าไฟล์ที่เมนู "นำเข้าไฟล์" หรือกด "เพิ่มค่าใช้จ่าย"</div>');
    on('[data-cc]', 'click', function (el) { q.cc = el.getAttribute('data-cc'); costPage(); }, $('main'));
    $('mkNewC').addEventListener('click', function () { costSetDlg(null); });
    bindKol();
    on('tr[data-cid]', 'click', function (el) {
      var c = d.costs.filter(function (x) { return x.id === el.getAttribute('data-cid'); })[0]; if (!c) return;
      if (isKol(c)) return kolDlg(c);
      if (c.batch) { var g = gs.filter(function (x) { return x.key === 'b:' + c.batch; })[0]; if (g) return costSetDlg(g); }
      costDlg(c);
    }, $('main'));
    on('tr[data-cid]', 'keydown', function (el, e) { if (e.key === 'Enter') el.click(); }, $('main'));
  }
  function kolDlg(c) {
    var k = H.data.kol, names = campNames(), ln = linksOf(c);
    var row = function (a, b) { return '<div class="mkkr"><span>' + a + '</span><b>' + b + '</b></div>'; };
    openModal({ title: 'ค่าใช้จ่าย KOL (จากชีต)', sub: c.title || '', icon: 'mkcoin', color: '#7C3AED', ok: 'ปิด', noCancel: true,
      body: '<div class="mkkoli">' + row('KOL / แพลตฟอร์ม', esc(c.campaign || '-')) + row('แคมเปญในชีต', esc(c.title || '-')) + row('ช่วงวันที่', esc(rng(c.date, c.endDate || c.date)))
        + row('ค่าใช้จ่าย', n2(c.cost) + ' บาท') + row('กลุ่ม PMA', c.pma ? 'PMA ' + c.pma : 'ไม่ระบุ (แบ่งตามยอดขาย)') + (c.note ? row('รายละเอียด', esc(c.note)) : '')
        + row('ผูกกับแคมเปญ', ln.length ? '🔗 ' + esc(ln.map(function (x) { return names[x] || x; }).join(' / ')) : 'นับตามวันที่') + '</div>'
        + '<div class="mknote" style="margin-top:10px">รายการนี้ดึงมาจากแท็บ KOL — จะแก้ยอดเงิน วันที่ หรือลบ ให้แก้ในชีต แล้วระบบอัปเดตเองภายใน 1–2 นาที · ผูกกับแคมเปญได้ที่ปุ่ม "ค่าใช้จ่าย" ของแต่ละสัญญาในหน้านำเข้า</div>'
        + '<div style="margin-top:12px"><a class="btn btn-line btn-sm" style="width:auto" href="' + esc(k.url) + '" target="_blank" rel="noopener">แก้ไขในชีต KOL ↗</a></div>',
      submit: function () { closeModal(); return Promise.resolve(); } });
  }
  function costDlg(c) {
    c = c || {}; var ch = c.channel || H.q.cc || 'sign', t = H.data.today;
    openModal({ title: c.id ? 'แก้ค่าใช้จ่าย' : 'เพิ่มค่าใช้จ่ายการตลาด', sub: c.file ? 'จากไฟล์ ' + c.file : 'กรอกเอง', icon: 'mkcoin', color: '#7C3AED', ok: 'บันทึก',
      body: '<div class="mkcard" style="border:0;padding:0"><div class="xsub2">ช่องทาง *</div><div class="pchips" id="cdCh">' + CHK.map(function (k) { return '<button type="button" class="chip' + (ch === k ? ' on' : '') + '" data-ch="' + k + '">' + CH[k] + '</button>'; }).join('') + '</div>'
        + '<div class="mk2"><label>วันที่ *<input type="date" id="cdD" value="' + esc(c.date || t) + '"></label><label>ถึงวันที่ (ถ้าเป็นช่วง)<input type="date" id="cdE" value="' + esc(c.endDate || '') + '"></label></div>'
        + '<label>แคมเปญ / รายการ<input id="cdN" maxlength="150" value="' + esc(c.campaign || '') + '" placeholder="เช่น ป้ายหน้าร้าน 7-Eleven / ชื่อ KOL"></label>'
        + '<div class="mk2"><label>ค่าใช้จ่าย (บาท) *<input id="cdC" inputmode="decimal" value="' + esc(c.cost == null ? '' : c.cost) + '"></label><label>กลุ่ม PMA<select id="cdP" style="min-height:44px;border:1.5px solid var(--line);border-radius:10px;font:inherit;padding:0 8px"><option value="">ไม่ระบุ (แบ่งตามยอดขาย)</option><option value="32"' + (c.pma === '32' ? ' selected' : '') + '>PMA 32 น้ำพริก</option><option value="33"' + (c.pma === '33' ? ' selected' : '') + '>PMA 33 ก๋วยเตี๋ยว</option></select></label></div>'
        + '<div class="mk2"><label>คำสั่งซื้อ<input id="cdO" inputmode="decimal" value="' + esc(c.orders == null ? '' : c.orders) + '"></label><label>รายได้ (บาท)<input id="cdR" inputmode="decimal" value="' + esc(c.revenue == null ? '' : c.revenue) + '"></label></div>'
        + '<label>หมายเหตุ<input id="cdNo" maxlength="500" value="' + esc(c.note || '') + '"></label></div>'
        + (c.id ? '<div style="margin-top:12px"><button type="button" class="btn btn-line btn-sm" id="cdDel" style="width:auto;color:#b91c1c;border-color:#fecaca">ลบรายการนี้</button></div>' : ''),
      check: function () {
        if (!$('cdD').value) return 'ใส่วันที่';
        if ($('cdE').value && $('cdE').value < $('cdD').value) return 'ถึงวันที่ต้องไม่ก่อนวันที่';
        if (num($('cdC').value) === '' || num($('cdC').value) < 0) return 'ใส่ค่าใช้จ่าย (บาท)';
        return '';
      },
      submit: function () {
        return call('mktSaveCost', state.token, { id: c.id || '', channel: ch, date: $('cdD').value, endDate: $('cdE').value, campaign: $('cdN').value, pma: $('cdP').value,
          cost: num($('cdC').value), orders: num($('cdO').value), revenue: num($('cdR').value), note: $('cdNo').value }).then(function (r) {
          if (!r.ok) return r.error; closeModal(); reload('บันทึกค่าใช้จ่ายแล้ว');
        });
      },
      onOpen: function () {
        on('[data-ch]', 'click', function (el) { ch = el.getAttribute('data-ch'); Array.prototype.forEach.call($('cdCh').children, function (b) { b.classList.toggle('on', b === el); }); }, $('mBody'));
        var del = $('cdDel');
        if (del) del.addEventListener('click', function () {
          ask({ title: 'ลบค่าใช้จ่ายนี้?', text: (CH[c.channel] || '') + ' · ' + rng(c.date, c.endDate || c.date) + ' · ' + n2(c.cost) + ' บาท', ok: 'ลบรายการ', tone: 'danger' }).then(function (yes) {
            if (!yes) return;
            call('mktDeleteCosts', state.token, [c.id]).then(function (r) { if (!r.ok) return toast(r.error); closeModal(); reload('ลบค่าใช้จ่ายแล้ว'); }).catch(onServerError);
          });
        });
      } });
  }

  // ==================== ชุดค่าใช้จ่าย + ผูกกับแคมเปญ (ผู้ใช้ขอ 14/12/69) ====================
  // กรอกค่าใช้จ่ายก่อน (เช่น KOL แต่ละคน + ยอดเงิน) → ตอนนำเข้ายอดขาย เลือกว่าแคมเปญนี้ใช้ค่าใช้จ่ายรายการไหน
  function campKey(p) { return p.contract ? 'C' + p.contract : 'M' + p.id; }
  function campNames() { var M = model(H.data), m = {}; Object.keys(M.sub).forEach(function (k) { var S = M.sub[k]; m[k] = rngTxt(S.own) + ' · ' + S.ownName(''); }); M.list.forEach(function (P) { m[P.key] = rngTxt(P) + ' · ' + P.name(''); }); return m; }
  function costGroups(costs) {
    var G = {}, out = [];
    costs.forEach(function (c) {
      var kol = isKol(c), k = kol ? 'k:' + (c.title || '') : c.batch ? 'b:' + c.batch : c.file ? 'f:' + c.channel + '|' + c.file : 's:' + c.id, g = G[k];
      if (!g) { g = G[k] = { key: k, channel: c.channel, kind: kol ? 'kol' : c.batch ? 'set' : c.file ? 'file' : 'one', title: kol ? 'KOL · ' + (c.title || 'ไม่ระบุแคมเปญ') : c.batch ? (c.title || CH[c.channel]) : c.file ? c.file : (c.campaign || CH[c.channel]), items: [], from: c.date, to: c.endDate || c.date, sum: 0 }; out.push(g); }
      g.items.push(c); g.sum += Number(c.cost) || 0;
      if (c.date < g.from) g.from = c.date; var e = c.endDate || c.date; if (e > g.to) g.to = e;
    });
    out.sort(function (a, b) { return (CHK.indexOf(a.channel) - CHK.indexOf(b.channel)) || String(b.to).localeCompare(String(a.to)); });
    return out;
  }
  // รายการให้ติ๊ก: sel = {costId: true} · keys = แคมเปญที่กำลังเลือก (บอกว่าผูกกับแคมเปญอื่นอยู่) · pend = ไฟล์ค่าใช้จ่ายที่กำลังนำเข้าในหน้าต่างเดียวกัน
  function pickHtml(gs, sel, keys, pend) {
    var names = campNames(), kk = {}; (keys || []).forEach(function (k) { kk[k] = 1; });
    var other = function (items) { var o = {}; items.forEach(function (c) { linksOf(c).forEach(function (k) { if (!kk[k]) o[k] = 1; }); }); var a = Object.keys(o).map(function (k) { return names[k] || k; }); return a.length ? '<div class="mknote">🔗 ผูกกับแคมเปญอื่นด้วย: ' + esc(a.slice(0, 3).join(' / ')) + (a.length > 3 ? ' และอีก ' + (a.length - 3) : '') + '</div>' : ''; };
    var html = (pend || []).length ? '<div class="xsub2">ไฟล์ค่าใช้จ่ายที่กำลังนำเข้าในหน้าต่างนี้</div>' + pend.map(function (p) {
      return '<div class="mkpg"><label class="mkpgh"><input type="checkbox" data-pf="' + p.i + '"' + (p.sel ? ' checked' : '') + '> <span class="mktag" style="--t:' + (CHC[p.ch] || '#64748B') + '">' + esc(CH[p.ch] || 'ยังไม่เลือกช่องทาง') + '</span> <b>' + esc(p.name) + '</b><small>ไฟล์ใหม่ · ' + n2(p.sum) + ' บาท</small></label></div>';
    }).join('') : '';
    var lastCh = '';
    html += gs.map(function (g, gi) {
      var n = g.items.filter(function (c) { return sel[c.id]; }).length, all = n === g.items.length;
      var head = g.channel !== lastCh ? '<div class="xsub2" style="margin-top:12px">' + esc(CH[g.channel] || g.channel) + '</div>' : ''; lastCh = g.channel;
      return head + '<div class="mkpg' + (n ? ' on' : '') + '"><label class="mkpgh"><input type="checkbox" data-pg="' + gi + '"' + (all ? ' checked' : '') + (n && !all ? ' data-mixed="1"' : '') + '>'
        + ' <b>' + esc(g.title) + '</b><small>' + esc(rng(g.from, g.to)) + ' · ' + (g.items.length > 1 ? g.items.length + ' รายการ · ' : '') + n2(g.sum) + ' บาท' + (g.kind === 'set' ? '' : g.kind === 'kol' ? ' · จากชีต KOL' : g.kind === 'file' ? ' · จากไฟล์' : ' · กรอกเอง') + '</small></label>'
        + (g.items.length > 1 ? '<details' + (g.kind === 'set' || (n && !all) ? ' open' : '') + '><summary>เลือกทีละรายการ (' + g.items.length + ')' + (n && !all ? ' · เลือกไว้ ' + n : '') + '</summary>'
          + g.items.map(function (c) { return '<label class="mkpk"><input type="checkbox" data-pk="' + esc(c.id) + '" data-pkg="' + gi + '"' + (sel[c.id] ? ' checked' : '') + '><span>' + esc(c.campaign || '-') + '<small>' + esc(rng(c.date, c.endDate || c.date)) + (c.pma ? ' · PMA ' + c.pma : '') + '</small></span><b>' + n2(c.cost) + '</b></label>'; }).join('') + '</details>' : '')
        + other(g.items) + '</div>';
    }).join('');
    return html || '<div class="muted">ยังไม่มีค่าใช้จ่ายการตลาดในระบบ</div>';
  }
  function bindPick(root, gs, sel, pend, upd) {
    var fix = function () { Array.prototype.forEach.call(root.querySelectorAll('[data-mixed]'), function (x) { x.indeterminate = true; }); };
    fix();
    root.addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-pf')) { var p = pend.filter(function (x) { return x.i === +t.getAttribute('data-pf'); })[0]; if (p) p.sel = t.checked; upd(); return; }
      if (t.hasAttribute('data-pg')) {
        var g = gs[+t.getAttribute('data-pg')];
        g.items.forEach(function (c) { if (t.checked) sel[c.id] = true; else delete sel[c.id]; });
        Array.prototype.forEach.call(root.querySelectorAll('[data-pkg="' + t.getAttribute('data-pg') + '"]'), function (x) { x.checked = t.checked; });
        t.indeterminate = false; t.closest('.mkpg').classList.toggle('on', t.checked); upd(); return;
      }
      if (t.hasAttribute('data-pk')) {
        if (t.checked) sel[t.getAttribute('data-pk')] = true; else delete sel[t.getAttribute('data-pk')];
        var gi = t.getAttribute('data-pkg'), g2 = gs[+gi], n = g2.items.filter(function (c) { return sel[c.id]; }).length, gb = root.querySelector('[data-pg="' + gi + '"]');
        gb.checked = n === g2.items.length; gb.indeterminate = n > 0 && n < g2.items.length; gb.closest('.mkpg').classList.toggle('on', n > 0); upd();
      }
    });
  }
  function pickSum(sel, pend) {
    var ids = Object.keys(sel), s = 0, by = {};
    H.data.costs.forEach(function (c) { if (sel[c.id]) { s += Number(c.cost) || 0; by[c.channel] = (by[c.channel] || 0) + (Number(c.cost) || 0); } });
    (pend || []).forEach(function (p) { if (p.sel) { s += p.sum; by[p.ch || 'other'] = (by[p.ch || 'other'] || 0) + p.sum; } });
    var n = ids.length + (pend || []).filter(function (p) { return p.sel; }).length;
    return n ? '<b>เลือกแล้ว ' + n + ' รายการ · ' + n2(s) + ' บาท</b><small>' + CHK.filter(function (c) { return by[c]; }).map(function (c) { return CH[c] + ' ' + n2(by[c]); }).join(' · ') + '</small>' : '<b>ยังไม่ได้เลือกค่าใช้จ่าย</b><small>ค่าใช้จ่ายที่ไม่ได้ผูกกับแคมเปญใด ระบบนับตามวันที่ที่อยู่ในช่วงโปรโมชั่น</small>';
  }
  // ผูกค่าใช้จ่ายกับแคมเปญที่มีอยู่แล้ว (จากหน้ารายละเอียดแคมเปญ)
  function linkDlg(key, title) {
    var gs = costGroups(H.data.costs), sel = {};
    H.data.costs.forEach(function (c) { if (linksOf(c).indexOf(key) >= 0) sel[c.id] = true; });
    var start = JSON.stringify(Object.keys(sel).sort());
    openModal({ title: 'ค่าใช้จ่ายการตลาดของแคมเปญนี้', sub: title, icon: 'mkcoin', color: '#7C3AED', wide: true, ok: 'บันทึกการเลือก',
      body: '<div class="mkhint">ติ๊กค่าใช้จ่ายที่ใช้กับแคมเปญนี้ — ระบบนับเฉพาะที่ติ๊กเข้าแคมเปญนี้ (ไม่ต้องสนใจวันที่)</div><div id="mkPick">' + pickHtml(gs, sel, [key]) + '</div><div class="mksum" id="mkPkSum">' + pickSum(sel) + '</div>',
      submit: function () {
        if (JSON.stringify(Object.keys(sel).sort()) === start) { closeModal(); return; }
        return call('mktLinkCosts', state.token, [key], Object.keys(sel)).then(function (r) { if (!r.ok) return r.error; closeModal(); reload('บันทึกแล้ว · ผูกค่าใช้จ่าย ' + r.linked + ' รายการ'); });
      },
      onOpen: function () { bindPick($('mkPick'), gs, sel, [], function () { $('mkPkSum').innerHTML = pickSum(sel); }); } });
  }
  // กรอกค่าใช้จ่ายเป็นชุด (ชื่อ + ยอดเงิน หลายรายการ)
  function costSetDlg(g) {
    var first = g ? g.items[0] : {}, t = H.data.today, ch = first.channel || (H.q.cc && CH[H.q.cc] ? H.q.cc : 'kol');
    var items = g ? g.items.map(function (c) { return { id: c.id, name: c.campaign || '', cost: c.cost }; }) : [{ name: '', cost: '' }, { name: '', cost: '' }];
    var M = model(H.data), lk = {}, lkDirty = false;
    if (g) g.items.forEach(function (c) { linksOf(c).forEach(function (k) { lk[k] = 1; }); });
    var row = function (it, i) { return '<div class="mkit" data-row="' + i + '"><input data-in="' + i + '" maxlength="150" placeholder="ชื่อ เช่น ชื่อ KOL / ชื่อป้าย" aria-label="ชื่อรายการที่ ' + (i + 1) + '" value="' + esc(it.name) + '"><input data-ic="' + i + '" inputmode="decimal" placeholder="บาท" aria-label="ยอดเงินรายการที่ ' + (i + 1) + '" value="' + esc(it.cost === '' || it.cost == null ? '' : it.cost) + '"><button type="button" class="btn btn-line btn-sm" data-idel="' + i + '" aria-label="ลบรายการที่ ' + (i + 1) + '">✕</button></div>'; };
    var drawItems = function (focus) { $('csItems').innerHTML = items.map(row).join(''); total(); if (focus != null) { var f = $('csItems').querySelector('[data-in="' + focus + '"]'); if (f) f.focus(); } };
    var total = function () { var s = items.reduce(function (a, it) { return a + (num(it.cost) || 0); }, 0), n = items.filter(function (it) { return it.name || it.cost !== ''; }).length; $('csTot').innerHTML = 'รวม ' + n + ' รายการ · <b>' + n2(s) + '</b> บาท'; };
    var camps = M.list.slice().reverse();
    openModal({ title: g ? 'แก้ชุดค่าใช้จ่าย' : 'กรอกค่าใช้จ่ายการตลาด', sub: 'ใส่ได้หลายรายการ เช่น KOL แต่ละคน + ยอดเงิน', icon: 'mkcoin', color: '#7C3AED', wide: true, ok: 'บันทึกค่าใช้จ่าย',
      body: '<div class="mkcard" style="border:0;padding:0"><div class="xsub2">ช่องทาง *</div><div class="pchips" id="csCh">' + CHK.map(function (k) { return '<button type="button" class="chip' + (ch === k ? ' on' : '') + '" data-ch="' + k + '">' + CH[k] + '</button>'; }).join('') + '</div>'
        + '<label>หัวข้อชุด<input id="csT" maxlength="150" value="' + esc(first.title || '') + '" placeholder="เช่น KOL แคมเปญแสตมป์ ส.ค. 69"></label>'
        + '<div class="mk2"><label>วันที่ *<input type="date" id="csD" value="' + esc(first.date || t) + '"></label><label>ถึงวันที่ (ถ้าเป็นช่วง)<input type="date" id="csE" value="' + esc(first.endDate || '') + '"></label></div>'
        + '<label>กลุ่ม PMA<select id="csP" style="min-height:44px;border:1.5px solid var(--line);border-radius:10px;font:inherit;padding:0 8px"><option value="">ไม่ระบุ (แบ่งตามยอดขาย)</option><option value="32"' + (first.pma === '32' ? ' selected' : '') + '>PMA 32 น้ำพริก</option><option value="33"' + (first.pma === '33' ? ' selected' : '') + '>PMA 33 ก๋วยเตี๋ยว</option></select></label>'
        + '<div class="xsub2" style="margin-top:6px">รายการ (ชื่อ · ยอดเงิน บาท) *</div><div id="csItems"></div>'
        + '<div class="mkrow"><button type="button" class="btn btn-line btn-sm" id="csAdd">＋ เพิ่มรายการ</button><span class="mknote" style="margin:0" id="csTot"></span></div>'
        + '<div class="mknote">วางรายชื่อจาก Excel ได้ (คอลัมน์ ชื่อ กับ ยอดเงิน) — ระบบแยกเป็นรายการให้</div>'
        + '<label>หมายเหตุ<input id="csNo" maxlength="500" value="' + esc(first.note || '') + '"></label>'
        + (camps.length ? '<details class="gdmore"' + (Object.keys(lk).length ? ' open' : '') + '><summary>ผูกกับแคมเปญ (ไม่บังคับ · เลือกตอนนำเข้ายอดขายก็ได้)</summary>' + camps.map(function (P) { return '<label class="mkpk" style="padding-left:0"><input type="checkbox" data-lk="' + esc(P.key) + '"' + (lk[P.key] ? ' checked' : '') + '><span>' + esc(P.name('')) + '<small>' + esc(rngTxt(P)) + '</small></span><b></b></label>'; }).join('') + '</details>' : '')
        + '</div>' + (g ? '<div style="margin-top:12px"><button type="button" class="btn btn-line btn-sm" id="csDel" style="width:auto;color:#b91c1c;border-color:#fecaca">ลบทั้งชุด</button></div>' : ''),
      check: function () {
        if (!$('csD').value) return 'ใส่วันที่';
        if ($('csE').value && $('csE').value < $('csD').value) return 'ถึงวันที่ต้องไม่ก่อนวันที่';
        var use = items.filter(function (it) { return it.name || it.cost !== ''; });
        if (!use.length) return 'ใส่อย่างน้อย 1 รายการ (ชื่อ + ยอดเงิน)';
        for (var i = 0; i < items.length; i++) {
          var it = items[i]; if (!it.name && it.cost === '') continue;
          if (!it.name) { var a = $('csItems').querySelector('[data-in="' + i + '"]'); a.classList.add('need'); a.focus(); return 'รายการที่ ' + (i + 1) + ': ใส่ชื่อ'; }
          if (num(it.cost) === '' || num(it.cost) < 0) { var b2 = $('csItems').querySelector('[data-ic="' + i + '"]'); b2.classList.add('need'); b2.focus(); return 'รายการที่ ' + (i + 1) + ': ใส่ยอดเงิน (บาท)'; }
        }
        return '';
      },
      submit: function () {
        var data = { batch: g ? g.items[0].batch : '', channel: ch, title: $('csT').value, date: $('csD').value, endDate: $('csE').value, pma: $('csP').value, note: $('csNo').value,
          items: items.filter(function (it) { return it.name || it.cost !== ''; }).map(function (it) { return { id: it.id || '', name: it.name, cost: num(it.cost) }; }) };
        if (!g || lkDirty) data.links = Object.keys(lk);
        return call('mktSaveCostSet', state.token, data).then(function (r) { if (!r.ok) return r.error; closeModal(); reload('บันทึกค่าใช้จ่าย ' + r.ids.length + ' รายการแล้ว'); });
      },
      onOpen: function () {
        drawItems();
        var body = $('mBody');
        on('[data-ch]', 'click', function (el) { ch = el.getAttribute('data-ch'); Array.prototype.forEach.call($('csCh').children, function (b) { b.classList.toggle('on', b === el); }); }, body);
        $('csAdd').addEventListener('click', function () { if (items.length >= 200) return toast('ใส่ได้สูงสุด 200 รายการต่อชุด'); items.push({ name: '', cost: '' }); drawItems(items.length - 1); });
        $('csItems').addEventListener('input', function (e) {
          var t2 = e.target, i = t2.getAttribute('data-in') != null ? +t2.getAttribute('data-in') : +t2.getAttribute('data-ic');
          if (t2.hasAttribute('data-in')) items[i].name = t2.value.trim(); else items[i].cost = t2.value.trim();
          if (t2.value) t2.classList.remove('need'); total();
        });
        $('csItems').addEventListener('click', function (e) {
          var b = e.target.closest('[data-idel]'); if (!b) return;
          items.splice(+b.getAttribute('data-idel'), 1); if (!items.length) items.push({ name: '', cost: '' }); drawItems();
        });
        $('csItems').addEventListener('paste', function (e) {
          var txt = (e.clipboardData || window.clipboardData).getData('text'); if (!/[\n\t]/.test(txt)) return;
          var lines = txt.split(/\r?\n/).map(function (l) { return l.split('\t'); }).filter(function (a) { return a.join('').trim(); });
          if (!lines.length) return; e.preventDefault();
          var i = +(e.target.getAttribute('data-in') || e.target.getAttribute('data-ic') || 0), add = lines.map(function (a) {
            var nm = '', c = ''; a.forEach(function (x) { x = x.trim(); if (!x) return; if (c === '' && num(x) !== '' && /^[\d,.\s฿]+(บาท)?$/.test(x)) c = num(x); else if (!nm) nm = x; }); return { name: nm, cost: c };
          });
          var keep = items.slice(0, i).concat(add).concat(items.slice(i + 1).filter(function (it) { return it.name || it.cost !== ''; }));
          items.length = 0; Array.prototype.push.apply(items, keep.slice(0, 200)); drawItems(); toast('วางแล้ว ' + add.length + ' รายการ');
        });
        on('[data-lk]', 'change', function (el) { lkDirty = true; if (el.checked) lk[el.getAttribute('data-lk')] = 1; else delete lk[el.getAttribute('data-lk')]; }, body);
        var del = $('csDel');
        if (del) del.addEventListener('click', function () {
          ask({ title: 'ลบชุดค่าใช้จ่ายนี้?', text: (first.title || CH[first.channel]) + ' · ' + g.items.length + ' รายการ · ' + n2(g.sum) + ' บาท', ok: 'ลบทั้งชุด', tone: 'danger' }).then(function (yes) {
            if (!yes) return;
            call('mktDeleteCosts', state.token, g.items.map(function (c) { return c.id; })).then(function (r) { if (!r.ok) return toast(r.error); closeModal(); reload('ลบชุดค่าใช้จ่ายแล้ว'); }).catch(onServerError);
          });
        });
      } });
  }

  // ==================== Trend ยอดขายรายวัน (ผู้ใช้ขอ 16/12/69) ====================
  // ไฟล์ PEAK "สรุปยอดขายรายวันตามสินค้า/บริการ" → กราฟเส้นรายวัน เลือกช่วงวันที่ + แถบ Campaign พร้อมชื่อ
  // → ตารางเทียบยอดขายเฉลี่ยต่อวัน ก่อนเริ่ม / ระหว่าง / หลังจบ Campaign (API ใน MktDaily.gs)
  var T = H.trend = { data: null, loading: null };
  var TLC = ['#1D4ED8', '#DC2626', '#059669', '#D97706', '#7C3AED', '#DB2777', '#0891B2', '#65A30D', '#475569', '#92400E', '#4F46E5', '#BE123C'];
  // แยกเส้นตามสินค้า (ผู้ใช้ขอ 16/12/69) เมื่อเลือกหลายสินค้า · H.q.tML = 'sum' = รวมเป็นเส้นเดียว
  function tIdxOf(d, sel) { return !sel || sel === 'all' ? d.products.map(function (x, i) { return i; }) : tSelIdx(d, sel) || []; }
  function tMultiOk(d, sel) { return tIdxOf(d, sel).length > 1; }
  // ทางเลือกเส้นบนกราฟของการเลือกนี้: แยกตามสินค้า / แยกตาม PMA (เฉพาะทั้งหมด) / รวม
  function tMLModes(d, sel) {
    if (sel && sel.charAt(0) === 'k') { var nk = tSkuLines(d, sel).length; return nk > 1 ? [['sep', 'แยกเส้นตาม SKU (' + nk + ' เส้น)'], ['sum', 'รวมเป็นเส้นเดียว']] : []; }
    if (!tMultiOk(d, sel)) return [];
    var m = [['sep', 'แยกเส้นตามสินค้า (' + tIdxOf(d, sel).length + ')']];
    if (!sel || sel === 'all') m.push(['pma', 'แยกตาม PMA (2)']);
    m.push(['sum', 'รวมเป็นเส้นเดียว']);
    return m;
  }
  function tMLOf(d, sel) { var ms = tMLModes(d, sel).map(function (x) { return x[0]; }); return ms.indexOf(H.q.tML) >= 0 ? H.q.tML : ms.length ? 'sep' : 'sum'; }
  // เส้นแยกของกราฟ (null = เส้นเดียวแบบเดิม) · สินค้าที่ไม่มียอดในช่วงที่เลือกไม่วาดเส้น
  function tSeries(d, R, sel, view) {
    var mode = tMLOf(d, sel);
    if (mode === 'sum') return null;
    var list = sel && sel.charAt(0) === 'k'
      ? tSkuLines(d, sel).map(function (L) { return [L.code, 'SKU ' + L.names.join(' / ')]; })
      : mode === 'pma'
      ? [['p32', PMA['32']], ['p33', PMA['33']]]
      : tIdxOf(d, sel).map(function (i) { return ['i' + i, d.products[i]]; });
    var out = [], none = 0;
    list.forEach(function (x) {
      var pts = tPoints(d, R, x[0], view);
      if (!pts.some(function (p) { return p.v; })) { none++; return; }
      out.push({ nm: x[1], pts: pts, tot: pts.reduce(function (a, p) { return a + (p.v || 0); }, 0) });
    });
    out.sort(function (a, b) { return b.tot - a.tot; });
    out.forEach(function (S, k) { S.col = TLC[k % TLC.length]; S.dash = k >= TLC.length ? '6 4' : ''; });
    out.none = none;
    return out.length ? out : null;
  }
  function tSwatch(S) { return S.dash ? 'background:repeating-linear-gradient(90deg,' + S.col + ' 0 4px,transparent 4px 6px)' : 'background:' + S.col; }
  function tShortName(n) { n = String(n || '').replace(/\s*ตราเอมโอชา\s*|\s*เอมโอชา\s*/g, ' ').replace(/\s+/g, ' ').trim(); return n.length > 38 ? n.slice(0, 37) + '…' : n; }
  var TCOL = ['#7C3AED', '#EA580C', '#0D9488', '#DB2777', '#CA8A04', '#2563EB'], C711 = '#B45309';
  var TM = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function tLoad(quiet) {
    if (T.loading) return T.loading;
    if (quiet) call.quiet = true;
    T.loading = call('mktDailyLoad', state.token);
    call.quiet = false;
    T.loading = T.loading.then(function (d) { T.loading = null; T.data = tIndex(d); return T.data; }, function (e) { T.loading = null; throw e; });
    return T.loading;
  }
  function tIndex(d) {
    d.map = {}; d.days.forEach(function (x) { d.map[x.date] = x; });
    d.first = d.days.length ? d.days[0].date : ''; d.last = d.days.length ? d.days[d.days.length - 1].date : '';
    d.pma = d.products.map(function (n) { return pmaOf('', n); });
    d.pkey = d.products.map(tKey);
    d.selC = {};
    return d;
  }
  // ตัวเลือกสินค้า (ผู้ใช้ขอ 16/12/69: เลือกได้หลายรายการ): 'all' / 'p32' / 'p33' / 'i<n>' / 'm<n>,<n>,…'
  // SKU จากแท็บ Promotion 7-11 (ผู้ใช้ขอ 18/12/69): ชื่อ SKU ไม่ซ้ำ + กลุ่ม (PMA32 / 33) + สินค้าใน PEAK ที่ตรงกัน (p7Match)
  function tSkus(d) {
    if (!P7.data || !P7.data.ok) return [];
    if (d.skuSig === P7.sig && d.sku) return d.sku;
    var by = {}, out = [];
    (P7.data.rows || []).forEach(function (o) {
      if (!o.sku) return;
      var k = p7Tone(norm(o.sku)), g = String(o.group || '').replace(/\D/g, '') || pmaOf('', o.sku);
      var x = by[k]; if (!x) { x = by[k] = { name: o.sku, g: g === '32' || g === '33' ? g : '', idx: [], n: 0 }; out.push(x); }
      x.n++; p7Match(d, o).forEach(function (i) { if (x.idx.indexOf(i) < 0) x.idx.push(i); });
    });
    out.sort(function (a, b) { return a.g < b.g ? -1 : a.g > b.g ? 1 : a.name.localeCompare(b.name, 'th'); });
    d.sku = out; d.skuSig = P7.sig; return out;
  }
  // SKU ที่ตรงกับสินค้าใน PEAK ชุดเดียวกัน = เส้นเดียว (ชื่อรวม) — ไม่ให้เส้นซ้อนทับกันจนดูเหมือนหายไป (ผู้ใช้แจ้ง 18/12/69)
  function tSkuLines(d, sel) {
    var by = {}, out = [];
    tSkuSel(d, sel).forEach(function (x) {
      if (!x.idx.length) return;
      var k = x.idx.slice().sort(function (a, b) { return a - b; }).join(',');
      if (by[k]) { by[k].names.push(x.name); return; }
      by[k] = { code: 'm' + k, names: [x.name] }; out.push(by[k]);
    });
    return out;
  }
  function tSkuSel(d, sel) {   // 'k<i>,<j>' → รายการ SKU ที่เลือก
    var all = tSkus(d);
    return sel.slice(1).split(',').map(Number).filter(function (i, k, a) { return all[i] && a.indexOf(i) === k; }).map(function (i) { return all[i]; });
  }
  function tSelIdx(d, sel) {
    if (!sel || sel === 'all') return null;
    var n = d.products.length;
    if (sel.charAt(0) === 'k') { var u = []; tSkuSel(d, sel).forEach(function (x) { x.idx.forEach(function (i) { if (u.indexOf(i) < 0) u.push(i); }); }); return u.sort(function (a, b) { return a - b; }); }
    if (sel === 'p32' || sel === 'p33') { var g = sel.slice(1); return d.products.map(function (x, i) { return i; }).filter(function (i) { return d.pma[i] === g; }); }
    var a = sel.charAt(0) === 'm' ? sel.slice(1).split(',') : [sel.slice(1)];
    return a.map(Number).filter(function (i, k, arr) { return i >= 0 && i < n && i === Math.floor(i) && arr.indexOf(i) === k; });
  }
  // รายการ index → รหัสตัวเลือก (ครบทุกตัว = all · ครบทั้งกลุ่ม PMA พอดี = p32 / p33 · ตัวเดียว = i<n>)
  function tSelOf(d, idx) {
    idx = idx.filter(function (i, k) { return idx.indexOf(i) === k; }).sort(function (a, b) { return a - b; });
    if (!idx.length || idx.length === d.products.length) return 'all';
    if (idx.length === 1) return 'i' + idx[0];
    var same = function (g) { var all = tSelIdx(d, 'p' + g); return all.length === idx.length && all.every(function (i, k) { return i === idx[k]; }); };
    if (same('32')) return 'p32';
    if (same('33')) return 'p33';
    return 'm' + idx.join(',');
  }
  function tSelName(d, sel) {
    if (!sel || sel === 'all') return 'สินค้าทั้งหมด';
    if (sel === 'p32' || sel === 'p33') return PMA[sel.slice(1)];
    if (sel.charAt(0) === 'k') { var ks = tSkuSel(d, sel); return ks.length === 1 ? 'SKU ' + ks[0].name : 'เลือก ' + ks.length + ' SKU'; }
    var idx = tSelIdx(d, sel);
    if (!idx.length) return 'สินค้าทั้งหมด';
    return idx.length === 1 ? d.products[idx[0]] : 'เลือก ' + idx.length + ' สินค้า';
  }
  function tSelOk(d, sel) { if (sel && sel.charAt(0) === 'k' && !(P7.data && P7.data.ok)) return true; return !sel || sel === 'all' || sel === 'p32' || sel === 'p33' || tSelIdx(d, sel).length > 0; }
  // ชื่อสินค้า → แกนชื่อ + น้ำหนัก (ใช้จับคู่ชื่อในไฟล์ PEAK กับชื่อในไฟล์ 7-Eleven ซึ่งเขียนต่างกัน)
  // "@Hน้ำพริกแซลมอน รสต้มยำ ตราเอมโอชา 20 ก ขายแพ็ก4" = "น้ำพริกแซลมอน รสต้มยำ ตราเอมโอชา 20ก." → แกน น้ำพริกแซลมอนรสต้มยำ · 20
  function tKey(n) {
    var t = String(n || '').replace(/^[@*\sHh]+/, ''), w = t.match(/(\d+)\s*(กรัม|ก\.?|g\b|G\b|g\.|G\.)/);
    t = t.replace(/ตราเอมโอชา|เอมโอชา|ตรา/g, '').replace(/\s+/g, '');
    var core = t.replace(/(ขาย)?แพ[็๊]?[กค].*$/, '').replace(/\d.*$/, '').replace(/[()\-–.,/]+$/, '');
    return { core: core, w: w ? w[1] : '' };
  }
  function tKeyHit(a, b) {
    if (!a.core || !b.core || a.core.length < 5 || b.core.length < 5) return false;
    if (a.w && b.w && a.w !== b.w) return false;
    return a.core === b.core || a.core.indexOf(b.core) >= 0 || b.core.indexOf(a.core) >= 0;
  }
  // Campaign นี้เกี่ยวกับสินค้าที่เลือกไหม (sel = p32 / p33 / i<n>)
  function tCampHit(d, c, sel) {
    if (!sel || sel === 'all') return true;
    if (sel.charAt(0) === 'm' || sel.charAt(0) === 'k') return tSelIdx(d, sel).some(function (k) { return tCampHit(d, c, 'i' + k); });
    var g = sel === 'p32' ? '32' : sel === 'p33' ? '33' : '', i = g ? -1 : +sel.slice(1);
    if (c.own) {
      if (!c.products || !c.products.length) return true;   // กรอกเองแบบ "ทุกสินค้า"
      return c.products.some(function (n) { var k = d.products.indexOf(n); return g ? (k >= 0 ? d.pma[k] : pmaOf('', n)) === g : n === d.products[i]; });
    }
    if (c.p7) return c.p7.some(function (b) { return g ? b.rows.some(function (o) { return String(o.group).replace(/\D/g, '') === g; }) : b.idx.indexOf(i) >= 0; });
    return (c.Ps || []).some(function (P) {
      if (g) return !!(P.vol[g] || P.promos[g] || P.items.some(function (x) { return x.pma === g; }));
      var key = d.pkey[i];
      if (P.items.length) return P.items.some(function (x) { return tKeyHit(tKey(x.product), key); });
      var nm = String(P.name('') || '').replace(/ตราเอมโอชา|เอมโอชา|ตรา/g, '').replace(/\s+/g, '');
      return key.core.length >= 5 && nm.indexOf(key.core) >= 0;
    });
  }
  function thS(iso) { var p = iso.split('-'); return +p[2] + ' ' + TM[+p[1] - 1] + ' ' + String(+p[0] + 543).slice(2); }
  function thM(iso) { var p = iso.split('-'); return TM[+p[1] - 1] + ' ' + String(+p[0] + 543).slice(2); }
  function tShort(v) { var n = Number(v) || 0, a = Math.abs(n); return a >= 1e6 ? (Math.round(n / 1e4) / 100) + ' ล.' : a >= 1e3 ? Math.round(n / 1e3) + 'K' : String(Math.round(n)); }
  // ยอดขายของวัน ตามตัวกรองสินค้า (null = ไม่มีข้อมูลวันนั้น)
  function tVal(d, iso, sel) {
    var x = d.map[iso]; if (!x) return null;
    if (!sel || sel === 'all') return x.total;
    var S = d.selC[sel];
    if (!S) { S = d.selC[sel] = {}; tSelIdx(d, sel).forEach(function (i) { S[i] = 1; }); }
    var s = 0;
    Object.keys(x.v).forEach(function (i) { if (S[i]) s += x.v[i]; });
    return s;
  }
  // ยอดเฉลี่ยต่อวันในช่วง (นับเฉพาะวันที่มีข้อมูล)
  function tAvg(d, a, b, sel) {
    if (!a || !b || b < a) return { avg: null, n: 0, all: 0 };
    var s = 0, n = 0, all = dayN(a, b) + 1;
    for (var i = 0; i < all && i < 1200; i++) { var v = tVal(d, addD(a, i), sel); if (v != null) { s += v; n++; } }
    return { avg: n ? s / n : null, n: n, all: all, sum: s };
  }
  // Campaign ที่แสดง: กรอกเอง + (เลือกได้) แคมเปญจากไฟล์ 7-Eleven
  // only = true → เฉพาะ Campaign ที่เกี่ยวกับสินค้าที่เลือก (ผู้ใช้ขอ 16/12/69)
  function tCamps(d, sel, only) {
    var q = H.q, list = d.camps.map(function (c) { return { id: c.id, name: c.name, start: c.startDate, end: c.endDate, color: c.color || TCOL[0], note: c.note, products: c.products || [], own: true }; });
    if (only) list = list.filter(function (c) { return tCampHit(d, c, sel); });
    // โปรโมชั่น 7-11 จากแท็บ Promotion 7-11 ในชีต (ผู้ใช้ขอ 18/12/69 — แทนแคมเปญจากไฟล์ 7-Eleven เดิม · ค่าเริ่มต้น = แสดง)
    // แถวชื่อรายการเดียวกัน + วันที่เริ่ม / สิ้นสุดเดียวกัน = แถบเดียว · ช่วงวันเดียวกันแต่ชื่อต่างกัน = แถบเดียว (+ อีก n)
    if (q.t711 !== false && P7.data && P7.data.ok) {
      var same = {}, byK = {};
      (P7.data.rows || []).forEach(function (o) {
        if (!o.start) return;
        var k = o.name + '|' + o.start + '|' + (o.end || o.start);
        if (!byK[k]) byK[k] = { name: o.name, start: o.start, end: o.end || o.start, rows: [], idx: [] };
        byK[k].rows.push(o);
        p7Match(d, o).forEach(function (i) { if (byK[k].idx.indexOf(i) < 0) byK[k].idx.push(i); });
      });
      Object.keys(byK).forEach(function (k) {
        var b = byK[k], skus = [];
        b.rows.forEach(function (o) { if (o.sku && skus.indexOf(o.sku) < 0) skus.push(o.sku); });
        var c = { id: 'P7' + k, name: b.name + ' · ' + (skus.length > 2 ? skus.slice(0, 2).join(', ') + ' + อีก ' + (skus.length - 2) : skus.join(', ')), start: b.start, end: b.end, color: C711, s711: true, p7: [b] };
        if (only && !tCampHit(d, c, sel)) return;
        var dk = b.start + '|' + b.end, o2 = same[dk];
        if (o2) { o2.more++; o2.p7.push(b); o2.name = o2.first + ' (+ อีก ' + o2.more + ' รายการ)'; return; }
        c.first = c.name; c.more = 0; same[dk] = c; list.push(c);
      });
    }
    return list.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
  }
  function tProdTxt(c) {
    var p = c.products || [];
    return !p.length ? 'ทุกสินค้า' : p.length === 1 ? p[0] : p.length + ' สินค้า';
  }
  function tRange(d) {
    var q = H.q, last = d.last || H.data.today, first = d.first || last;
    var f = q.tFrom, t = q.tTo, r = q.tR || 'all';
    if (r !== 'own') {
      t = last;
      f = r === '30' ? addD(last, -29) : r === '90' ? addD(last, -89) : r === '180' ? addD(last, -179) : r === 'y' ? last.slice(0, 4) + '-01-01' : first;
      if (f < first) f = first;
    }
    if (!f || !t || t < f) { f = first; t = last; }
    return { from: f, to: t };
  }
  // ที่วางกราฟ: หน้า Trend เอง หรือกล่องใน Dashboard แคมเปญ (ผู้ใช้ขอ 16/12/69)
  function tHost() { return state.page === 'mk_trend' ? $('main') : (/^mk_dash/.test(state.page || '') && $('mkTrend')) || null; }
  function trendPage() {
    var host = tHost(); if (!host) return;
    var emb = host.id === 'mkTrend', head = emb ? '' : '<h3>Trend ยอดขายรายวัน</h3>';
    if (!T.data) {
      host.innerHTML = head + '<div class="panel"><span class="spinner dark"></span> กำลังโหลดยอดขายรายวัน</div>';
      tLoad().then(function () { if (tHost()) trendPage(); }).catch(function (e) {
        if (String(e.message).indexOf('SESSION_EXPIRED') >= 0) return onServerError(e);
        host.innerHTML = head + '<div class="panel status off"><div class="dot">' + icon('warn', 20) + '</div><div><b>' + esc(e.message) + '</b><span>ลองเปิดหน้านี้ใหม่อีกครั้ง</span></div></div>';
      });
      return;
    }
    tCss();
    var d = T.data, q = H.q;
    if (q.t711 !== false && !P7.data && !P7.loading) p7Load(true).then(function () { if (tHost()) trendPage(); }, function () {});
    var drop = '<label class="mkdrop" id="mkDropT" tabindex="0"' + (d.days.length ? ' style="min-height:96px"' : '') + '><input type="file" id="mkFileT" accept=".xls,.xlsx,.csv" multiple hidden>' + icon('mkup', 28)
      + '<b>เลือกไฟล์ยอดขายรายวัน (PEAK)</b><span>รายงาน "สรุปยอดขายรายวันตามสินค้า/บริการ" · .xlsx · เลือกได้หลายไฟล์ · วันที่ซ้ำจะแทนที่ข้อมูลเดิม</span></label>';
    if (!d.days.length) {
      host.innerHTML = head + '<div class="panel pbox"><div class="mkempty" style="margin-bottom:12px">ยังไม่มียอดขายรายวัน — นำเข้าไฟล์จาก PEAK ก่อน แล้วกราฟจะขึ้นที่หน้านี้</div>' + drop + '</div>';
      bindDrop('mkDropT', 'mkFileT', tImport);
      return;
    }
    if (!tSelOk(d, q.tSel)) q.tSel = 'all';
    var R = tRange(d), sel = q.tSel || 'all', view = q.tV || 'd';
    var chips = [['30', '30 วัน'], ['90', '3 เดือน'], ['180', '6 เดือน'], ['y', 'ปีนี้'], ['all', 'ทั้งหมด']].map(function (c) {
      return '<button type="button" class="chip' + ((q.tR || 'all') === c[0] ? ' on' : '') + '" data-tr="' + c[0] + '">' + c[1] + '</button>';
    }).join('');
    var vchips = [['d', 'รายวัน'], ['w', 'รายสัปดาห์'], ['m', 'รายเดือน']].map(function (c) {
      return '<button type="button" class="chip' + (view === c[0] ? ' on' : '') + '" data-tv="' + c[0] + '">' + c[1] + '</button>';
    }).join('');
    // ตัวเลขสรุปของช่วงที่เลือก
    var s = tAvg(d, R.from, R.to, sel), best = null;
    for (var i = 0; i <= dayN(R.from, R.to); i++) { var dt = addD(R.from, i), v = tVal(d, dt, sel); if (v != null && (!best || v > best.v)) best = { d: dt, v: v }; }
    var ser = tSeries(d, R, sel, view);
    var cf = sel !== 'all' && q.tCF !== 'all', camps = tCamps(d, sel, cf), inR = camps.filter(function (c) { return c.end >= R.from && c.start <= R.to; });
    var cfBar = '';
    if (sel !== 'all') {
      var nOnly = tCamps(d, sel, true).length, nAll = tCamps(d, sel, false).length;
      var selName = sel === 'p32' ? 'PMA 32' : sel === 'p33' ? 'PMA 33' : sel.charAt(0) === 'm' ? 'สินค้าที่เลือก' : sel.charAt(0) === 'k' ? 'SKU ที่เลือก' : 'สินค้านี้';
      cfBar = '<div class="mkbar tbar tcf"><span class="tcfl">Campaign บนกราฟ</span><div class="pchips">'
        + '<button type="button" class="chip' + (cf ? ' on' : '') + '" data-tcf="sel" aria-pressed="' + cf + '">เฉพาะที่เกี่ยวกับ' + selName + ' (' + nOnly + ')</button>'
        + '<button type="button" class="chip' + (!cf ? ' on' : '') + '" data-tcf="all" aria-pressed="' + !cf + '">ทั้งหมด (' + nAll + ')</button></div></div>';
    }
    var kpi = '<div class="kpis">'
      + '<div class="kpi"><b>' + baht(s.sum) + '</b><span>ยอดขายรวม (บาท)</span></div>'
      + '<div class="kpi"><b>' + baht(s.avg) + '</b><span>เฉลี่ยต่อวัน (บาท)</span></div>'
      + '<div class="kpi"><b>' + (best ? bshort(best.v) : '-') + '</b><span>ขายสูงสุด' + (best ? ' · ' + thS(best.d) : '') + '</span></div>'
      + '<div class="kpi"><b>' + inR.length + '</b><span>Campaign ในช่วงนี้</span></div></div>';
    host.innerHTML = head + ''
      + '<div class="mkbar tbar"><div class="pchips">' + chips + '</div>'
      + '<span class="tdates"><input type="date" id="tFrom" value="' + R.from + '" min="' + d.first + '" max="' + d.last + '" aria-label="ตั้งแต่วันที่"><span>ถึง</span><input type="date" id="tTo" value="' + R.to + '" min="' + d.first + '" max="' + d.last + '" aria-label="ถึงวันที่"></span></div>'
      + '<div class="mkbar tbar"><button type="button" class="tselb" id="tSelB" aria-haspopup="dialog"><span class="tsell">สินค้า</span><b>' + esc(tSelName(d, sel)) + '</b><i aria-hidden="true">▾</i></button><div class="pchips">' + vchips + '</div>'
      + '<label class="mkon" style="min-height:44px"><input type="checkbox" id="t711"' + (q.t711 !== false ? ' checked' : '') + '> แสดงโปรโมชั่น 7-11 (จากชีต)</label></div>'
      + (sel.charAt(0) === 'k' ? '<div class="tselx"><b>SKU ที่เลือก (' + tSkuSel(d, sel).length + '):</b> ' + tSkuSel(d, sel).map(function (x) { return '<span title="' + esc(x.idx.map(function (i) { return d.products[i]; }).join('\n')) + '">' + esc(x.name) + ' · ' + x.idx.length + ' สินค้า</span>'; }).join('') + (tSkuLines(d, sel).length < tSkuSel(d, sel).filter(function (x) { return x.idx.length; }).length ? '<em class="tskn">SKU ที่ตรงกับสินค้าใน PEAK ชุดเดียวกันรวมเป็นเส้นเดียว → ' + tSkuLines(d, sel).length + ' เส้น</em>' : '') + '</div>' : '')
      + (sel.charAt(0) === 'm' ? '<div class="tselx"><b>สินค้าที่เลือก (' + tSelIdx(d, sel).length + '):</b> ' + tSelIdx(d, sel).map(function (i) { return '<span>' + esc(d.products[i]) + '</span>'; }).join('') + '</div>' : '')
      + (tMLModes(d, sel).length ? '<div class="mkbar tbar tcf"><span class="tcfl">เส้นบนกราฟ</span><div class="pchips">' + tMLModes(d, sel).map(function (c) { var on = tMLOf(d, sel) === c[0]; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-tml="' + c[0] + '" aria-pressed="' + on + '">' + c[1] + '</button>'; }).join('') + '</div></div>' : '')
      + cfBar + kpi
      + '<div class="panel pbox"><div class="mkhd"><h4>' + icon('mkchart', 18) + ' ยอดขาย' + (view === 'w' ? 'รายสัปดาห์' : view === 'm' ? 'รายเดือน' : 'รายวัน') + ' · ' + esc(rng(R.from, R.to)) + '</h4>'
      + '<button type="button" class="btn btn-primary btn-sm" id="tAdd" style="width:auto">＋ ใส่ Campaign</button></div>'
      + '<div class="mkleg">' + (ser ? ser.map(function (S) { return '<span><i style="' + tSwatch(S) + '"></i>' + esc(tShortName(S.nm)) + '</span>'; }).join('') + (ser.none ? '<span class="tlnote">ไม่มียอดในช่วงนี้ ' + ser.none + ' สินค้า (ไม่แสดงเส้น)</span>' : '') + (view === 'd' ? '<span class="tlnote">เส้นรายวัน = ยอดเฉลี่ย 7 วันของแต่ละ' + (tMLOf(d, sel) === 'pma' ? 'กลุ่ม' : sel.charAt(0) === 'k' ? ' SKU' : 'สินค้า') + '</span>' : '') : view === 'd' ? '<span><i style="background:#93C5FD"></i>ยอดขายรายวัน</span><span><i style="background:#1D4ED8"></i>เฉลี่ย 7 วันย้อนหลัง</span>' : '<span><i style="background:#1D4ED8"></i>ยอดขายรวม' + (view === 'w' ? 'ต่อสัปดาห์' : 'ต่อเดือน') + '</span>')
      + '<span><i style="background:#ede9fe;border:1.5px solid #7C3AED"></i>ช่วง Campaign</span><span><i style="background:none;border-left:2px dashed #475569;border-radius:0;width:2px"></i>วันจบ Campaign</span></div>'
      + '<div id="tChart" class="tchart"></div><div class="mknote">แตะหรือชี้ที่กราฟเพื่อดูยอดแต่ละวัน · แตะชื่อ Campaign เพื่อซูมดูช่วงก่อน–หลัง</div></div>'
      + '<div class="panel pbox" style="margin-top:16px"><div class="mkhd"><h4>' + icon('mktag', 18) + ' ยอดขายหลังจบ Campaign (เฉลี่ยต่อวัน)</h4></div>' + tTable(d, camps, sel) + '</div>'
      + (emb ? '' : '<div class="panel pbox" style="margin-top:16px"><h4>' + icon('mkup', 18) + ' ไฟล์ยอดขายรายวัน</h4>' + tFiles(d) + '<div style="margin-top:12px">' + drop + '</div></div>');
    var draw = function () { tDraw(d, R, sel, view, camps); };
    draw();
    if (T.ro) T.ro.disconnect();
    if (window.ResizeObserver) { var w0 = $('tChart').clientWidth; T.ro = new ResizeObserver(function () { var c = $('tChart'); if (!c) { T.ro.disconnect(); return; } if (Math.abs(c.clientWidth - w0) > 4) { w0 = c.clientWidth; draw(); } }); T.ro.observe($('tChart')); }
    on('[data-tr]', 'click', function (el) { q.tR = el.getAttribute('data-tr'); q.tFrom = q.tTo = ''; trendPage(); }, host);
    on('[data-tv]', 'click', function (el) { q.tV = el.getAttribute('data-tv'); trendPage(); }, host);
    ['tFrom', 'tTo'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        var f = $('tFrom').value, t = $('tTo').value;
        if (!f || !t) return;
        if (t < f) { toast('วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม'); return; }
        q.tR = 'own'; q.tFrom = f; q.tTo = t; trendPage();
      });
    });
    $('tSelB').addEventListener('click', function () { tSelDlg(d); });
    $('t711').addEventListener('change', function () { q.t711 = this.checked; trendPage(); });
    on('[data-tml]', 'click', function (el) { q.tML = el.getAttribute('data-tml'); trendPage(); }, host);
    on('[data-tcf]', 'click', function (el) { q.tCF = el.getAttribute('data-tcf'); trendPage(); }, host);
    $('tAdd').addEventListener('click', function () { tCampDlg(null); });
    on('button[data-tz]', 'click', function (el) { tZoom(camps.filter(function (c) { return c.id === el.getAttribute('data-tz'); })[0]); }, host);
    on('[data-te]', 'click', function (el) { tCampDlg(d.camps.filter(function (c) { return c.id === el.getAttribute('data-te'); })[0]); }, host);
    on('[data-tdel]', 'click', function (el) {
      var f = el.getAttribute('data-tdel');
      ask({ title: 'ลบยอดขายรายวันจากไฟล์นี้?', text: f, ok: 'ลบข้อมูล', tone: 'danger' }).then(function (yes) {
        if (!yes) return;
        call('mktDeleteDaily', state.token, f).then(function (r) { if (!r.ok) return toast(r.error); T.data = null; toast('ลบยอดขาย ' + r.removed + ' วันแล้ว'); trendPage(); }).catch(onServerError);
      });
    }, host);
    if (!emb) bindDrop('mkDropT', 'mkFileT', tImport);
  }
  // ซูมกราฟไปที่ 30 วันก่อนเริ่ม – 30 วันหลังจบ Campaign
  function tZoom(c) {
    if (!c) return;
    var d = T.data, f = addD(c.start, -30), t = addD(c.end, 30);
    if (f < d.first) f = d.first; if (t > d.last) t = d.last;
    if (t < f) { toast('ยังไม่มียอดขายในช่วงของ Campaign นี้'); return; }
    H.q.tR = 'own'; H.q.tFrom = f; H.q.tTo = t; H.q.tV = 'd';
    trendPage();
    var el = $('tChart'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  // จุดของกราฟตามมุมมอง วัน / สัปดาห์ (เริ่มวันจันทร์) / เดือน
  function tPoints(d, R, sel, view) {
    var out = [], n = dayN(R.from, R.to) + 1, cur = null;
    for (var i = 0; i < n; i++) {
      var iso = addD(R.from, i), v = tVal(d, iso, sel), key;
      if (view === 'd') { out.push({ a: iso, b: iso, v: v }); continue; }
      if (view === 'm') key = iso.slice(0, 7);
      else { var p = iso.split('-'), wd = (new Date(+p[0], +p[1] - 1, +p[2]).getDay() + 6) % 7; key = addD(iso, -wd); }
      if (!cur || cur.k !== key) { cur = { k: key, a: iso, b: iso, v: null }; out.push(cur); }
      cur.b = iso; if (v != null) cur.v = (cur.v || 0) + v;
    }
    if (view === 'd') out.forEach(function (o, j) {   // เฉลี่ย 7 วันย้อนหลัง (นับเฉพาะวันที่มีข้อมูล)
      var s = 0, c = 0;
      for (var k = 0; k < 7; k++) { var v2 = tVal(d, addD(o.a, -k), sel); if (v2 != null) { s += v2; c++; } }
      o.ma = c ? s / c : null;
    });
    return out;
  }
  function tDraw(d, R, sel, view, camps) {
    var box = $('tChart'); if (!box) return;
    var ser = tSeries(d, R, sel, view);
    var pts = ser ? ser[0].pts : tPoints(d, R, sel, view), n = pts.length, W = Math.max(300, box.clientWidth || 600), phone = W < 560;
    var pl = phone ? 46 : 58, pr = 14, ph = phone ? 210 : 280, laneH = 22;
    var vis = camps.filter(function (c) { return c.end >= R.from && c.start <= R.to; });
    var step = n > 1 ? (W - pl - pr) / (n - 1) : 0, X = function (i) { return n > 1 ? pl + i * step : pl + (W - pl - pr) / 2; };
    var idxOf = function (iso) { for (var i = 0; i < n; i++) if (pts[i].b >= iso) return i; return n - 1; };
    // แถวชื่อ Campaign ด้านบน (ไม่ให้ชื่อทับกัน)
    var lanes = [], lab = vis.map(function (c) {
      var xs = X(idxOf(c.start < R.from ? R.from : c.start)), xe = X(idxOf(c.end > R.to ? R.to : c.end));
      var nm = c.name.length > 34 ? c.name.slice(0, 33) + '…' : c.name, tw = Math.min(W - 20, nm.length * 6.6 + 16);
      var x0 = Math.min(xs, W - pr - tw), ln = 0;
      while (ln < lanes.length && lanes[ln] > x0 - 6) ln++;
      if (ln > 11) ln = 11;   // โปรโมชั่น 7-11 จากชีตมีหลายรายการพร้อมกัน (18/12/69: เดิม 6 แถว ชื่อทับกัน)
      lanes[ln] = Math.max(lanes[ln] || 0, Math.max(xe, x0 + tw));
      return { c: c, xs: xs, xe: xe, x0: x0, ln: ln, nm: nm };
    });
    var top = (lanes.length ? lanes.length * laneH : 0) + 10, H0 = top + ph, Hh = H0 + 28;
    var vals = [];
    if (ser) ser.forEach(function (S) { S.pts.forEach(function (p) { var v = view === 'd' ? p.ma : p.v; if (v != null) vals.push(v); }); });
    else pts.forEach(function (p) { if (p.v != null) vals.push(p.v); if (p.ma != null) vals.push(p.ma); });
    var mx = Math.max.apply(null, vals.concat([0])), mn = Math.min.apply(null, vals.concat([0]));
    var nice = function (m) { if (!(m > 0)) return 1; var p = Math.pow(10, Math.floor(Math.log10(m))), f = m / p; return ([1, 2, 2.5, 5, 10].filter(function (x) { return x >= f - 1e-9; })[0]) * p; };
    var stp = nice(mx / 4), ymax = stp * Math.max(1, Math.ceil(mx / stp - 1e-9)), ymin = mn < 0 && -mn > mx * 0.05 ? -stp * Math.ceil(-mn / stp) : 0, Y = function (v) { return top + ph - (Math.max(ymin, v) - ymin) / (ymax - ymin) * ph; };
    var g = '';
    for (var gv = ymin; gv <= ymax + stp / 2; gv += stp) { var gy = Y(gv); g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + gy + '" y2="' + gy + '" stroke="#e5e7eb" stroke-width="1"/><text x="' + (pl - 6) + '" y="' + (gy + 4) + '" text-anchor="end" class="tax">' + tShort(gv) + '</text>'; }
    // แถบ Campaign + เส้นวันจบ
    var bands = lab.map(function (L) {
      var half = n > 1 ? step / 2 : 20, x1 = Math.max(pl, L.xs - half), x2 = Math.min(W - pr, L.xe + half), y = 4 + L.ln * laneH;
      var endIn = L.c.end <= R.to && L.c.end >= R.from;
      return '<rect x="' + x1 + '" y="' + top + '" width="' + Math.max(2, x2 - x1) + '" height="' + ph + '" fill="' + L.c.color + '" opacity=".12"/>'
        + (endIn ? '<line x1="' + x2 + '" x2="' + x2 + '" y1="' + (y + 16) + '" y2="' + (top + ph) + '" stroke="' + L.c.color + '" stroke-width="1.5" stroke-dasharray="4 3"/>' : '')
        + '<g class="tlab" data-tz="' + esc(L.c.id) + '" role="button" tabindex="0" aria-label="ซูม Campaign ' + esc(L.c.name) + '"><rect x="' + x1 + '" y="' + (y + 13) + '" width="' + Math.max(4, x2 - x1) + '" height="4" rx="2" fill="' + L.c.color + '"/>'
        + '<rect x="' + L.x0 + '" y="' + y + '" width="' + (L.nm.length * 6.6 + 16) + '" height="14" fill="transparent"/>'
        + '<text x="' + (L.x0 + 2) + '" y="' + (y + 10) + '" class="tcn"><tspan fill="' + L.c.color + '">■ </tspan>' + esc(L.nm) + '</text></g>';
    }).join('');
    var path = function (key, P) {
      var s = '', pen = false;
      (P || pts).forEach(function (p, i) { var v = p[key]; if (v == null) { pen = false; return; } s += (pen ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1); pen = true; });
      return s;
    };
    var lines = ser
      ? ser.map(function (S) {
          return '<path d="' + path(view === 'd' ? 'ma' : 'v', S.pts) + '" fill="none" stroke="' + S.col + '" stroke-width="' + (ser.length > 8 ? 2 : 2.5) + '"' + (S.dash ? ' stroke-dasharray="' + S.dash + '"' : '') + ' stroke-linejoin="round"/>'
            + (view === 'd' ? '' : S.pts.map(function (p, i) { return p.v == null ? '' : '<circle cx="' + X(i) + '" cy="' + Y(p.v) + '" r="3.5" fill="' + S.col + '" stroke="#fff" stroke-width="1.5"/>'; }).join(''));
        }).join('')
      : view === 'd'
      ? '<path d="' + path('v') + '" fill="none" stroke="#93C5FD" stroke-width="1.5" stroke-linejoin="round"/><path d="' + path('ma') + '" fill="none" stroke="#1D4ED8" stroke-width="2.5" stroke-linejoin="round"/>'
      : '<path d="' + path('v') + '" fill="none" stroke="#1D4ED8" stroke-width="2.5" stroke-linejoin="round"/>' + pts.map(function (p, i) { return p.v == null ? '' : '<circle cx="' + X(i) + '" cy="' + Y(p.v) + '" r="4" fill="#1D4ED8" stroke="#fff" stroke-width="2"/>'; }).join('');
    // ป้ายแกนวันที่: รายเดือน / สัปดาห์ / วัน ตามความยาวช่วง
    var xl = '', lastX = -99, minGap = phone ? 44 : 56;
    pts.forEach(function (p, i) {
      var iso = p.a, show = view === 'm' ? true : n > 70 ? iso.slice(8) === '01' || i === 0 : view === 'w' ? true : (i % Math.max(1, Math.round(n / (phone ? 5 : 9))) === 0);
      if (!show || X(i) - lastX < minGap) return;
      lastX = X(i) + (i === 0 ? 22 : 0);
      var t = view === 'm' || (n > 70 && view === 'd') ? thM(iso) : (+iso.slice(8)) + '/' + (+iso.slice(5, 7));
      xl += '<text x="' + X(i) + '" y="' + (H0 + 18) + '" text-anchor="' + (i === 0 ? 'start' : 'middle') + '" class="tax">' + t + '</text>';
    });
    box.innerHTML = '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="กราฟยอดขาย ' + esc(rng(R.from, R.to)) + '">' + g + bands + lines + xl
      + '<line id="tVl" x1="0" x2="0" y1="' + top + '" y2="' + H0 + '" stroke="#334155" stroke-width="1" visibility="hidden"/><circle id="tDot" r="5" fill="#1D4ED8" stroke="#fff" stroke-width="2" visibility="hidden"/><g id="tDots"></g>'
      + '<rect id="tHit" x="' + pl + '" y="' + top + '" width="' + (W - pl - pr) + '" height="' + ph + '" fill="transparent"/></svg><div class="ttip" id="tTip" hidden></div>';
    var hit = $('tHit'), tip = $('tTip'), vl = $('tVl'), dot = $('tDot'), dots = $('tDots');
    var show = function (e) {
      var r = box.querySelector('svg').getBoundingClientRect(), x = e.clientX - r.left, i = n > 1 ? Math.round((x - pl) / step) : 0;
      i = Math.max(0, Math.min(n - 1, i));
      var p = pts[i], px = X(i), yv = p.v == null ? null : Y(view === 'd' && p.ma != null ? p.ma : p.v);
      vl.setAttribute('x1', px); vl.setAttribute('x2', px); vl.setAttribute('visibility', 'visible');
      if (yv != null) { dot.setAttribute('cx', px); dot.setAttribute('cy', view === 'd' ? Y(p.v) : yv); dot.setAttribute('visibility', 'visible'); } else dot.setAttribute('visibility', 'hidden');
      var when = view === 'd' ? thS(p.a) : view === 'm' ? thM(p.a) : 'สัปดาห์ ' + thS(p.a) + ' – ' + thS(p.b);
      var cs = vis.map(function (c) {
        if (p.b >= c.start && p.a <= c.end) return '<div><i style="background:' + c.color + '"></i>ช่วง ' + esc(c.name) + '</div>';
        var after = dayN(c.end, p.a); if (after > 0 && after <= 60) return '<div><i style="background:' + c.color + '"></i>หลังจบ ' + esc(c.name) + ' ' + after + ' วัน</div>';
        return '';
      }).join('');
      if (ser) {
        var k2 = view === 'd' ? 'ma' : 'v', rows = ser.map(function (S) { return { S: S, v: S.pts[i][k2] }; });
        dot.setAttribute('visibility', 'hidden');
        dots.innerHTML = rows.map(function (r2) { return r2.v == null ? '' : '<circle cx="' + px + '" cy="' + Y(r2.v) + '" r="4.5" fill="' + r2.S.col + '" stroke="#fff" stroke-width="2"/>'; }).join('');
        var tot = 0, any = false; ser.forEach(function (S) { var v3 = S.pts[i].v; if (v3 != null) { tot += v3; any = true; } });
        tip.innerHTML = '<b>' + when + '</b>' + (view === 'd' ? '<div class="tsm">เฉลี่ย 7 วัน (บาท/วัน)</div>' : '')
          + (function () {
              var rs = rows.slice().sort(function (x2, y2) { return (y2.v || 0) - (x2.v || 0); }), top = rs.slice(0, 10), rest = rs.slice(10), rv = rest.reduce(function (a3, r3) { return a3 + (r3.v || 0); }, 0);
              return top.map(function (r2) { return '<div class="trw"><i style="' + tSwatch(r2.S) + '"></i><span>' + esc(tShortName(r2.S.nm)) + '</span><b>' + (r2.v == null ? '-' : baht(r2.v)) + '</b></div>'; }).join('')
                + (rest.length ? '<div class="tsm">อื่น ๆ อีก ' + rest.length + ' สินค้า ' + baht(rv) + '</div>' : '');
            })()
          + '<div class="tsm">ยอดขายรวม' + (view === 'd' ? 'วันนี้' : 'ช่วงนี้') + ' ' + (any ? baht(tot) + ' บาท' : 'ไม่มีข้อมูล') + '</div>' + cs;
      } else
      tip.innerHTML = '<b>' + when + '</b><div>ยอดขาย <b>' + (p.v == null ? 'ไม่มีข้อมูล' : baht(p.v) + ' บาท') + '</b></div>'
        + (view === 'd' && p.ma != null ? '<div>เฉลี่ย 7 วัน ' + baht(p.ma) + ' บาท</div>' : '') + cs;
      tip.hidden = false;
      var tw = tip.offsetWidth, left = px + 12 + tw > W ? px - tw - 12 : px + 12;
      tip.style.left = Math.max(0, left) + 'px'; tip.style.top = Math.max(2, Math.min(top + 4, Hh - tip.offsetHeight - 2)) + 'px';
    };
    var hide = function () { tip.hidden = true; vl.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); dots.innerHTML = ''; };
    hit.addEventListener('pointermove', show); hit.addEventListener('pointerdown', show); hit.addEventListener('pointerleave', hide);
    on('.tlab', 'click', function (el) { tZoom(camps.filter(function (c) { return c.id === el.getAttribute('data-tz'); })[0]); }, box);
    on('.tlab', 'keydown', function (el, e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tZoom(camps.filter(function (c) { return c.id === el.getAttribute('data-tz'); })[0]); } }, box);
  }
  // ตาราง: เฉลี่ยต่อวัน 30 วันก่อนเริ่ม / ระหว่าง / หลังจบ 14 วัน / หลังจบ 30 วัน
  function tTable(d, camps, sel) {
    if (!camps.length) return '<div class="mkempty">ยังไม่มี Campaign — กด "＋ ใส่ Campaign" ที่กราฟด้านบน ใส่ชื่อ + วันเริ่ม – วันจบ แล้วระบบจะเทียบยอดขายก่อน / หลังให้</div>';
    var cell = function (r, base, lb) {
      if (r.avg == null) return '<td class="r tna" data-l="' + lb + '">ไม่มีข้อมูล</td>';
      var ch = base && base.avg ? (r.avg - base.avg) / Math.abs(base.avg) * 100 : null;
      return '<td class="r" data-l="' + lb + '"><b>' + baht(r.avg) + '</b>' + (ch != null ? '<span class="tpc ' + (ch >= 0 ? 'up' : 'dn') + '">' + (ch >= 0 ? '▲ +' : '▼ ') + (Math.round(ch * 10) / 10) + '%</span>' : '')
        + (r.n < r.all ? '<small>มีข้อมูล ' + r.n + '/' + r.all + ' วัน</small>' : '') + '</td>';
    };
    var rows = camps.slice().reverse().map(function (c) {
      var bf = tAvg(d, addD(c.start, -30), addD(c.start, -1), sel), du = tAvg(d, c.start, c.end, sel);
      var a14 = tAvg(d, addD(c.end, 1), addD(c.end, 14), sel), a30 = tAvg(d, addD(c.end, 1), addD(c.end, 30), sel);
      var verdict = '';
      if (bf.avg && a30.avg != null) {
        var ch = (a30.avg - bf.avg) / Math.abs(bf.avg) * 100;
        verdict = '<div class="tvd ' + (ch >= 0 ? 'up' : 'dn') + '">' + (ch >= 0 ? '▲ หลังจบ 30 วัน ยอดยังสูงกว่าก่อนเริ่ม ' : '▼ หลังจบ 30 วัน ยอดต่ำกว่าก่อนเริ่ม ') + Math.abs(Math.round(ch * 10) / 10) + '%' + (a30.n < a30.all ? ' (ข้อมูลยังไม่ครบ 30 วัน)' : '') + '</div>';
      } else if (du.avg != null && !a30.n) verdict = '<div class="tvd na">⏳ ยังไม่มียอดขายหลังจบ Campaign</div>';
      return '<tr><td class="tcn2"><span class="tsw" style="background:' + c.color + '"></span><b>' + esc(c.name) + '</b><small>' + esc(rng(c.start, c.end)) + ' · ' + (dayN(c.start, c.end) + 1) + ' วัน' + (c.p7 ? ' · Promotion 7-11 · SKU: ' + esc(c.p7.map(function (b) { return b.rows.map(function (o) { return o.sku; }).join(', '); }).join(', ')) : c.s711 ? ' · แคมเปญ 7-Eleven' : ' · สินค้า: ' + esc(tProdTxt(c))) + '</small>' + verdict
        + '<span class="mkrow" style="margin-top:6px"><button type="button" class="btn btn-line btn-sm" data-tz="' + esc(c.id) + '">ดูบนกราฟ</button>' + (c.own ? '<button type="button" class="btn btn-line btn-sm" data-te="' + esc(c.id) + '">แก้ไข</button>' : '') + '</span></td>'
        + cell(bf, null, '30 วันก่อนเริ่ม') + cell(du, bf, 'ระหว่าง Campaign') + cell(a14, bf, 'หลังจบ 14 วัน') + cell(a30, bf, 'หลังจบ 30 วัน') + '</tr>';
    }).join('');
    return '<div class="mknote" style="margin:0 0 8px">ยอดขายเฉลี่ยต่อวัน (บาท) · % เทียบกับ 30 วันก่อนเริ่ม Campaign · ใช้ตัวกรองสินค้าด้านบน</div>'
      + '<div class="mkscroll tscroll"><table class="mktbl ttbl"><thead><tr><th>Campaign</th><th class="r">30 วันก่อนเริ่ม</th><th class="r">ระหว่าง Campaign</th><th class="r">หลังจบ 14 วัน</th><th class="r">หลังจบ 30 วัน</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function tFiles(d) {
    var fs = {};
    d.days.forEach(function (x) { var f = fs[x.file] || (fs[x.file] = { file: x.file, n: 0, sum: 0, a: x.date, b: x.date }); f.n++; f.sum += x.total; if (x.date < f.a) f.a = x.date; if (x.date > f.b) f.b = x.date; });
    var l = Object.keys(fs).map(function (k) { return fs[k]; }).sort(function (a, b) { return a.b < b.b ? 1 : -1; });
    return l.map(function (f) {
      return '<div class="mkfile"><span><b>' + esc(f.file || 'ไม่ทราบชื่อไฟล์') + '</b><small>' + esc(rng(f.a, f.b)) + ' · ' + f.n + ' วัน · ยอดขาย ' + baht(f.sum) + ' บาท</small></span>'
        + '<button type="button" class="btn btn-line btn-sm" data-tdel="' + esc(f.file) + '" style="width:auto">ลบ</button></div>';
    }).join('') + '<div class="mknote">ข้อมูลตั้งแต่ ' + thS(d.first) + ' ถึง ' + thS(d.last) + ' · ' + d.products.length + ' สินค้า</div>';
  }
  // เลือกสินค้าหลายรายการ → ยอดบนกราฟ = ผลรวมของสินค้าที่ติ๊ก
  // เลือกสินค้าบนกราฟ (ผู้ใช้ขอ 18/12/69): แท็บแรก = SKU ตามกลุ่มจากชีต Promotion 7-11 (1 SKU = 1 เส้น รวมสินค้า PEAK ที่ตรงกัน) · แท็บสอง = รายสินค้าใน PEAK แบบเดิม
  function tSelDlg(d) {
    if (!P7.data && H.q.t711 !== false) { p7Load(false).then(function () { tSelDlg(d); }, function () { H.q.tSelTab = 'p'; tSelDlg(d); }); return; }
    var sk = tSkus(d), sel0 = H.q.tSel || 'all', tab = sk.length ? (sel0.charAt(0) === 'k' || H.q.tSelTab !== 'p' && sel0 === 'all' ? 'k' : (H.q.tSelTab || 'p')) : 'p';
    var curP = {}; (tSelIdx(d, sel0.charAt(0) === 'k' ? 'all' : sel0) || d.products.map(function (x, i) { return i; })).forEach(function (i) { curP[i] = 1; });
    var curK = {}; if (sel0.charAt(0) === 'k') tSkuSel(d, sel0).forEach(function (x) { curK[sk.indexOf(x)] = 1; }); else if (sel0 === 'all') sk.forEach(function (x, i) { curK[i] = 1; });
    var grpP = [['32', PMA['32']], ['33', PMA['33']], ['', 'สินค้าอื่น ๆ']].map(function (gp) {
      var ix = d.products.map(function (n, i) { return i; }).filter(function (i) { return (d.pma[i] || '') === gp[0]; });
      if (!ix.length) return '';
      return '<div class="tpg"><div class="tpgh"><b>' + esc(gp[1]) + ' <small>(' + ix.length + ')</small></b><button type="button" class="btn btn-line btn-sm" data-tsg="' + gp[0] + '" style="width:auto">เลือก / เอาออกทั้งกลุ่ม</button></div>'
        + ix.map(function (i) { return '<label class="tpi"><input type="checkbox" data-tsi="' + i + '"' + (curP[i] ? ' checked' : '') + '><span>' + esc(d.products[i]) + '</span></label>'; }).join('') + '</div>';
    }).join('');
    var grpK = [['32', PMA['32']], ['33', PMA['33']], ['', 'ไม่ระบุกลุ่ม']].map(function (gp) {
      var ix = sk.map(function (x, i) { return i; }).filter(function (i) { return sk[i].g === gp[0]; });
      if (!ix.length) return '';
      return '<div class="tpg"><div class="tpgh"><b>' + esc(gp[1]) + ' <small>(' + ix.length + ' SKU)</small></b><button type="button" class="btn btn-line btn-sm" data-tkg="' + gp[0] + '" style="width:auto">เลือก / เอาออกทั้งกลุ่ม</button></div>'
        + ix.map(function (i) {
          var x = sk[i], no = !x.idx.length;
          return '<label class="tpi' + (no ? ' tpno' : '') + '"><input type="checkbox" data-tki="' + i + '"' + (curK[i] && !no ? ' checked' : '') + (no ? ' disabled' : '') + '><span>' + esc(x.name)
            + '<small class="tpsub" title="' + esc(x.idx.map(function (k) { return d.products[k]; }).join('\n')) + '">' + (no ? 'ไม่พบสินค้านี้ในไฟล์ยอดขาย PEAK' : 'รวม ' + x.idx.length + ' สินค้าใน PEAK: ' + esc(x.idx.slice(0, 2).map(function (k) { return tShortName(d.products[k]); }).join(', ')) + (x.idx.length > 2 ? ' …' : '')) + '</small></span></label>';
        }).join('') + '</div>';
    }).join('');
    var box = function () { return $('mBody'); };
    var pickedP = function () { return Array.prototype.filter.call(box().querySelectorAll('[data-tsi]'), function (x) { return x.checked; }).map(function (x) { return +x.getAttribute('data-tsi'); }); };
    var pickedK = function () { return Array.prototype.filter.call(box().querySelectorAll('[data-tki]'), function (x) { return x.checked; }).map(function (x) { return +x.getAttribute('data-tki'); }); };
    var curTab = function () { var t = box().querySelector('[data-tst].on'); return t ? t.getAttribute('data-tst') : 'p'; };
    openModal({
      title: 'เลือกสินค้า', sub: 'เลือกตาม SKU ในชีต Promotion 7-11 (1 SKU = 1 เส้น) หรือเลือกรายสินค้าในไฟล์ PEAK', icon: 'mkchart', ok: 'แสดงกราฟ',
      body: (sk.length ? '<div class="pchips tstab" role="tablist"><button type="button" class="chip' + (tab === 'k' ? ' on' : '') + '" data-tst="k" role="tab" aria-selected="' + (tab === 'k') + '">SKU ตามกลุ่ม (' + sk.length + ')</button><button type="button" class="chip' + (tab === 'p' ? ' on' : '') + '" data-tst="p" role="tab" aria-selected="' + (tab === 'p') + '">รายสินค้าใน PEAK (' + d.products.length + ')</button></div>' : '<div class="mknote" style="margin-bottom:8px">ยังไม่มี SKU จากแท็บ Promotion 7-11 — เลือกรายสินค้าใน PEAK ได้ตามเดิม</div>')
        + '<div data-tsp="k"' + (tab === 'k' ? '' : ' hidden') + '><div class="pchips" style="margin-bottom:8px"><button type="button" class="chip" data-tkq="all">ทุก SKU</button><button type="button" class="chip" data-tkq="32">เฉพาะ PMA 32</button><button type="button" class="chip" data-tkq="33">เฉพาะ PMA 33</button><button type="button" class="chip" data-tkq="none">ล้างที่ติ๊ก</button></div><div class="tpn" id="tkN"></div><div class="tsbox">' + grpK + '</div></div>'
        + '<div data-tsp="p"' + (tab === 'p' ? '' : ' hidden') + '><div class="pchips" style="margin-bottom:8px"><button type="button" class="chip" data-tsq="all">ทุกสินค้า</button><button type="button" class="chip" data-tsq="32">เฉพาะ PMA 32</button><button type="button" class="chip" data-tsq="33">เฉพาะ PMA 33</button><button type="button" class="chip" data-tsq="none">ล้างที่ติ๊ก</button></div><div class="tpn" id="tsN"></div><div class="tsbox">' + grpP + '</div></div>',
      check: function () { return curTab() === 'k' ? (pickedK().length ? '' : 'ติ๊ก SKU อย่างน้อย 1 รายการ') : (pickedP().length ? '' : 'ติ๊กสินค้าอย่างน้อย 1 รายการ'); },
      submit: function () {
        if (curTab() === 'k') { H.q.tSel = 'k' + pickedK().sort(function (a, b) { return a - b; }).join(','); H.q.tSelTab = 'k'; }
        else { H.q.tSel = tSelOf(d, pickedP()); H.q.tSelTab = 'p'; }
        closeModal(); trendPage();
      },
      onOpen: function () {
        var b = box(), cbs = function (a) { return Array.prototype.slice.call(b.querySelectorAll('[' + a + ']')); };
        var cnt = function () {
          var ok = $('mOk'), el;
          if (curTab() === 'k') {
            var nk = pickedK().length; el = $('tkN');
            el.textContent = !nk ? 'ยังไม่ได้เลือก SKU' : 'เลือกแล้ว ' + nk + ' SKU · กราฟแยกเส้นตาม SKU';
            el.classList.toggle('bad', !nk);
            if (ok) ok.textContent = nk > 1 ? 'แสดงกราฟ (' + nk + ' SKU)' : 'แสดงกราฟ';
          } else {
            var n = pickedP().length; el = $('tsN');
            el.textContent = !n ? 'ยังไม่ได้เลือกสินค้า' : n === d.products.length ? 'เลือกครบทุกสินค้า (' + n + ')' : 'เลือกแล้ว ' + n + ' จาก ' + d.products.length + ' สินค้า';
            el.classList.toggle('bad', !n);
            if (ok) ok.textContent = n > 1 && n < d.products.length ? 'แสดงกราฟ (รวม ' + n + ' สินค้า)' : 'แสดงกราฟ';
          }
        };
        cnt();
        on('[data-tst]', 'click', function (el) {
          var t = el.getAttribute('data-tst');
          cbs('data-tst').forEach(function (x) { var on2 = x === el; x.classList.toggle('on', on2); x.setAttribute('aria-selected', on2); });
          cbs('data-tsp').forEach(function (x) { x.hidden = x.getAttribute('data-tsp') !== t; });
          cnt();
        }, b);
        on('[data-tsi],[data-tki]', 'change', cnt, b);
        on('[data-tsg]', 'click', function (el) {
          var g = el.getAttribute('data-tsg'), l = cbs('data-tsi').filter(function (x) { return (d.pma[+x.getAttribute('data-tsi')] || '') === g; });
          var all = l.every(function (x) { return x.checked; });
          l.forEach(function (x) { x.checked = !all; }); cnt();
        }, b);
        on('[data-tkg]', 'click', function (el) {
          var g = el.getAttribute('data-tkg'), l = cbs('data-tki').filter(function (x) { return !x.disabled && sk[+x.getAttribute('data-tki')].g === g; });
          var all = l.every(function (x) { return x.checked; });
          l.forEach(function (x) { x.checked = !all; }); cnt();
        }, b);
        on('[data-tsq]', 'click', function (el) {
          var k = el.getAttribute('data-tsq');
          cbs('data-tsi').forEach(function (x) { var p = d.pma[+x.getAttribute('data-tsi')] || ''; x.checked = k === 'all' ? true : k === 'none' ? false : p === k; });
          cnt();
        }, b);
        on('[data-tkq]', 'click', function (el) {
          var k = el.getAttribute('data-tkq');
          cbs('data-tki').forEach(function (x) { if (x.disabled) return; var g = sk[+x.getAttribute('data-tki')].g; x.checked = k === 'all' ? true : k === 'none' ? false : g === k; });
          cnt();
        }, b);
      }
    });
  }
  function tCampDlg(c) {
    c = c || {};
    var d = T.data, used = d.camps.length, col = c.color || TCOL[used % TCOL.length];
    // สินค้าที่ร่วม (ว่าง = ทุกสินค้า) · Campaign ใหม่ เริ่มจากสินค้าที่เลือกดูอยู่
    var sel0 = H.q.tSel || 'all', pick = {};
    (c.id ? (c.products || []) : (tSelIdx(d, sel0) || []).map(function (i) { return d.products[i]; }))
      .forEach(function (n) { pick[n] = 1; });
    var pmode = Object.keys(pick).length ? 'sel' : 'all';
    var grp = [['32', PMA['32']], ['33', PMA['33']], ['', 'สินค้าอื่น ๆ']].map(function (gp) {
      var ix = d.products.map(function (n, i) { return i; }).filter(function (i) { return (d.pma[i] || '') === gp[0]; });
      if (!ix.length) return '';
      return '<div class="tpg"><div class="tpgh"><b>' + esc(gp[1]) + '</b><button type="button" class="btn btn-line btn-sm" data-tpg="' + gp[0] + '" style="width:auto">เลือกทั้งกลุ่ม</button></div>'
        + ix.map(function (i) { var n = d.products[i]; return '<label class="tpi"><input type="checkbox" data-tpi="' + i + '"' + (pick[n] ? ' checked' : '') + '><span>' + esc(n) + '</span></label>'; }).join('') + '</div>';
    }).join('');
    var extra = (c.products || []).filter(function (n) { return d.products.indexOf(n) < 0; });
    var tpList = function () {
      var b = $('mBody'); if (!b) return [];
      return Array.prototype.filter.call(b.querySelectorAll('[data-tpi]'), function (x) { return x.checked; }).map(function (x) { return d.products[+x.getAttribute('data-tpi')]; }).concat(extra);
    };
    openModal({
      title: c.id ? 'แก้ไข Campaign' : 'ใส่ Campaign บนกราฟ', sub: 'ใส่ชื่อ + ช่วงวันที่ แล้วกราฟจะแสดงแถบสีพร้อมชื่อ', icon: 'mktag', color: col,
      ok: 'บันทึก Campaign',
      body: '<div class="mkcard" style="border:0;padding:0">'
        + '<label>ชื่อ Campaign *<input id="tcN" maxlength="200" value="' + esc(c.name || '') + '" placeholder="เช่น ลด 20% ทั้งร้าน"></label>'
        + '<div class="mk2"><label>วันที่เริ่ม *<input type="date" id="tcS" value="' + esc(c.startDate || '') + '"></label><label>วันที่สิ้นสุด *<input type="date" id="tcE" value="' + esc(c.endDate || '') + '"></label></div>'
        + '<div class="tpwrap"><div class="tplab">สินค้าที่ร่วม Campaign</div><div class="pchips"><button type="button" class="chip' + (pmode === 'all' ? ' on' : '') + '" data-tpm="all">ทุกสินค้า</button><button type="button" class="chip' + (pmode === 'sel' ? ' on' : '') + '" data-tpm="sel">เลือกสินค้า</button></div>'
        + '<div id="tpBox"' + (pmode === 'all' ? ' hidden' : '') + '><div class="tpn" id="tpN"></div>' + grp
        + (extra.length ? '<div class="mknote">สินค้าที่เลือกไว้แต่ไม่มีในไฟล์ยอดขายแล้ว: ' + esc(extra.join(', ')) + '</div>' : '') + '</div>'
        + '<div class="mknote" id="tpHint">' + (pmode === 'all' ? 'Campaign นี้จะขึ้นบนกราฟทุกสินค้า' : '') + '</div></div>'
        + '<label>สีแถบบนกราฟ<span class="tcols">' + TCOL.map(function (x) { return '<button type="button" class="tcol' + (x === col ? ' on' : '') + '" data-tcol="' + x + '" style="background:' + x + '" aria-label="สี ' + x + '"></button>'; }).join('') + '</span></label>'
        + '<label>หมายเหตุ<textarea id="tcNo" maxlength="500">' + esc(c.note || '') + '</textarea></label></div>'
        + (c.id ? '<div style="margin-top:12px"><button type="button" class="btn btn-line btn-sm" id="tcDel" style="width:auto;color:#b91c1c;border-color:#fecaca">ลบ Campaign นี้</button></div>' : ''),
      check: function () {
        if (!$('tcN').value.trim()) return 'ใส่ชื่อ Campaign';
        if (!$('tcS').value || !$('tcE').value) return 'ใส่วันที่เริ่ม และวันที่สิ้นสุด';
        if ($('tcE').value < $('tcS').value) return 'วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม';
        if (pmode === 'sel' && !tpList().length) return 'ติ๊กสินค้าอย่างน้อย 1 รายการ หรือเลือก "ทุกสินค้า"';
        return '';
      },
      submit: function () {
        return call('mktSaveTCamp', state.token, { id: c.id || '', name: $('tcN').value, startDate: $('tcS').value, endDate: $('tcE').value, color: col, note: $('tcNo').value, products: pmode === 'sel' ? tpList() : [] }).then(function (r) {
          if (!r.ok) return r.error;
          closeModal(); upsert(d.camps, r.camp); toast('บันทึก Campaign แล้ว'); trendPage();
        });
      },
      onOpen: function () {
        var box = $('mBody');
        var cnt = function () { var n = tpList().length; $('tpN').textContent = n ? 'เลือกแล้ว ' + n + ' สินค้า' : 'ยังไม่ได้เลือกสินค้า'; $('tpN').classList.toggle('bad', !n); };
        cnt();
        on('[data-tpm]', 'click', function (el) {
          pmode = el.getAttribute('data-tpm');
          Array.prototype.forEach.call(box.querySelectorAll('[data-tpm]'), function (b) { b.classList.toggle('on', b === el); });
          $('tpBox').hidden = pmode === 'all';
          $('tpHint').textContent = pmode === 'all' ? 'Campaign นี้จะขึ้นบนกราฟทุกสินค้า' : '';
        }, box);
        on('[data-tpi]', 'change', cnt, box);
        on('[data-tpg]', 'click', function (el) {
          var g = el.getAttribute('data-tpg'), cbs = Array.prototype.filter.call(box.querySelectorAll('[data-tpi]'), function (x) { return (d.pma[+x.getAttribute('data-tpi')] || '') === g; });
          var all = cbs.every(function (x) { return x.checked; });
          cbs.forEach(function (x) { x.checked = !all; });
          cnt();
        }, box);
        on('[data-tcol]', 'click', function (el) { col = el.getAttribute('data-tcol'); Array.prototype.forEach.call($('mBody').querySelectorAll('[data-tcol]'), function (b) { b.classList.toggle('on', b === el); }); }, $('mBody'));
        var del = $('tcDel');
        if (del) del.addEventListener('click', function () {
          ask({ title: 'ลบ Campaign "' + (c.name || '') + '"?', text: 'ลบแถบนี้ออกจากกราฟ (ยอดขายไม่ถูกลบ)', ok: 'ลบ Campaign', tone: 'danger' }).then(function (yes) {
            if (!yes) return;
            call('mktDeleteTCamp', state.token, c.id).then(function (r) {
              if (!r.ok) return toast(r.error);
              closeModal(); d.camps = d.camps.filter(function (x) { return x.id !== c.id; }); toast('ลบ Campaign แล้ว'); trendPage();
            }).catch(onServerError);
          });
        });
      }
    });
  }
  // ---------- อ่านไฟล์ PEAK: แถวหัวตาราง = "ยอดขายสินค้า" + วันที่ yyyymmdd ทีละคอลัมน์ ----------
  function tDateCell(v) {
    if (v instanceof Date && !isNaN(v)) return toIso(v);
    var s = String(v == null ? '' : v).trim(), m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (m) { var y = +m[1]; if (y > 2400) y -= 543; return +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31 ? y + '-' + m[2] + '-' + m[3] : ''; }
    if (/^\d{1,4}[-\/.]\d{1,2}[-\/.]\d{1,4}$/.test(s)) return toIso(s);
    return '';
  }
  function tParse(aoa) {
    for (var r = 0; r < Math.min(aoa.length, 40); r++) {
      var row = aoa[r] || [], dc = [], nameCol = -1;
      row.forEach(function (v, c) { var iso = tDateCell(v); if (iso) dc.push({ c: c, d: iso }); if (/ยอดขายสินค้า|สินค้า\/บริการ|ชื่อสินค้า/.test(String(v))) nameCol = c; });
      if (dc.length < 2) continue;
      if (nameCol < 0) nameCol = dc[0].c - 1;
      if (nameCol < 0) continue;
      var days = {}, prods = 0;
      dc.forEach(function (x) { days[x.d] = {}; });
      for (var i = r + 1; i < aoa.length; i++) {
        var a = aoa[i] || [], name = String(a[nameCol] == null ? '' : a[nameCol]).replace(/\s+/g, ' ').trim();
        if (/^รวม/.test(String(a[0] || '').trim()) || /^รวม/.test(name)) break;
        if (!name) continue;
        prods++;
        dc.forEach(function (x) { var v = num(a[x.c]); if (v !== '' && v) days[x.d][name] = (days[x.d][name] || 0) + v; });
      }
      if (!prods) continue;
      var list = Object.keys(days).sort().map(function (k) { var it = days[k], t = 0; Object.keys(it).forEach(function (n) { t += it[n]; }); return { date: k, items: it, total: t }; });
      return { days: list, prods: prods };
    }
    return null;
  }
  function tImport(files) {
    var out = [], bad = [];
    var seq = Promise.resolve();
    files.forEach(function (f) {
      seq = seq.then(function () { return readFile(f); }).then(function (sheets) {
        var hit = null;
        sheets.some(function (s) { hit = tParse(s.aoa); return !!hit; });
        if (hit) out.push({ file: f.name, days: hit.days, prods: hit.prods, on: true }); else bad.push(f.name);
      }, function (e) { bad.push(f.name + ' (' + e.message + ')'); });
    });
    seq.then(function () {
      if (!out.length) return ask({ title: 'อ่านไฟล์ไม่ได้', text: 'ไม่พบตารางยอดขายรายวันใน: ' + bad.join(', ') + ' — ใช้รายงาน PEAK "สรุปยอดขายรายวันตามสินค้า/บริการ" (.xlsx)', ok: 'ตกลง', cancel: false });
      tReview(out, bad);
    });
  }
  function tReview(list, bad) {
    var d = T.data, have = d.map;
    var card = function (it, i) {
      var tot = 0, nz = 0, old = 0;
      it.days.forEach(function (x) { tot += x.total; if (x.total) nz++; if (have[x.date]) old++; });
      return '<div class="panel pbox mkpv' + (it.on ? '' : ' off') + '" style="margin:0 0 10px"><label class="mkon"><input type="checkbox" data-tin="' + i + '"' + (it.on ? ' checked' : '') + '><b>' + esc(it.file) + '</b></label>'
        + '<div class="mkminis"><div class="mkmini"><b>' + it.days.length + '</b><span>วัน · ' + esc(rng(it.days[0].date, it.days[it.days.length - 1].date)) + '</span></div><div class="mkmini"><b>' + nz + '</b><span>วันที่มียอดขาย</span></div>'
        + '<div class="mkmini"><b>' + it.prods + '</b><span>สินค้า</span></div><div class="mkmini"><b>' + bshort(tot) + '</b><span>ยอดขายรวม (บาท)</span></div></div>'
        + (old ? '<div class="mkwarn" style="margin:10px 0 0">มีข้อมูลเดิม ' + old + ' วัน — บันทึกแล้วจะแทนที่วันเหล่านั้นด้วยไฟล์นี้</div>' : '') + '</div>';
    };
    var paint = function () {
      $('mBody').innerHTML = (bad.length ? '<div class="mkwarn">อ่านไม่ได้: ' + esc(bad.join(', ')) + '</div>' : '') + list.map(card).join('');
      on('[data-tin]', 'change', function (el) { list[+el.getAttribute('data-tin')].on = el.checked; paint(); }, $('mBody'));
      var n = list.filter(function (x) { return x.on; }).length;
      $('mOk').textContent = 'บันทึกทั้งหมด (' + n + ' ไฟล์)';
    };
    openModal({
      title: 'ตรวจไฟล์ยอดขายรายวัน', sub: list.length + ' ไฟล์ · ติ๊กออกถ้าไม่ต้องการบันทึก', icon: 'mkup', color: '#1D4ED8', wide: true, ok: 'บันทึก', body: '',
      check: function () { return list.some(function (x) { return x.on; }) ? '' : 'ติ๊กอย่างน้อย 1 ไฟล์'; },
      submit: function () {
        var go = list.filter(function (x) { return x.on; }), i = 0, done = 0;
        var next = function () {
          if (i >= go.length) { closeModal(); T.data = null; H.q.tR = 'all'; H.q.tFrom = H.q.tTo = ''; toast('บันทึกยอดขายรายวันแล้ว ' + done + ' วัน'); trendPage(); return; }
          var it = go[i]; $('mOk').textContent = 'กำลังบันทึกไฟล์ ' + (i + 1) + ' / ' + go.length;
          return call('mktImportDaily', state.token, { file: it.file, days: it.days.map(function (x) { return { date: x.date, items: x.items }; }) }).then(function (r) {
            if (!r.ok) return it.file + ': ' + r.error;
            done += r.added + r.replaced; it.on = false; i++; return next();
          });
        };
        return next();
      },
      onOpen: paint
    });
  }
  function tCss() {
    if (document.getElementById('mkTCss')) return;
    var st = document.createElement('style'); st.id = 'mkTCss';
    st.textContent = '.tbar{margin-bottom:10px}.tdates{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}.tdates input{min-height:44px;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;font-size:16px;background:#fff}'
      + '.tbar select{flex:1 1 260px;max-width:460px;min-width:0;width:100%}.tchart{position:relative;width:100%;overflow:hidden;touch-action:pan-y}.tchart svg{display:block}.tax{font-size:11.5px;fill:#64748b;font-variant-numeric:tabular-nums}.tcn{font-size:12px;fill:#1f2937;font-weight:600}'
      + '.tlab{cursor:pointer}.tlab:hover .tcn,.tlab:focus .tcn{text-decoration:underline}.tlab:focus{outline:none}'
      + '.ttip{position:absolute;z-index:3;pointer-events:none;background:#0f172a;color:#fff;border-radius:10px;padding:8px 10px;font-size:13px;line-height:1.5;max-width:260px;box-shadow:0 6px 18px rgba(15,23,42,.25)}.ttip i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:6px}'
      + '.ttbl td{vertical-align:top}.ttbl td.r b{display:block;font-size:14.5px}.ttbl td.r small{display:block;color:#92400e;font-size:12px}.tna{color:var(--muted)}.tpc{display:inline-block;font-size:12.5px;font-weight:700;border-radius:999px;padding:1px 7px;margin-top:2px}.tpc.up{background:#dcfce7;color:#166534}.tpc.dn{background:#fee2e2;color:#991b1b}'
      + '.tcn2{min-width:220px}.tcn2 b{font-size:14.5px}.tcn2 small{display:block;color:var(--muted);font-size:12.5px}.tsw{display:inline-block;width:12px;height:12px;border-radius:4px;margin-right:6px;vertical-align:-1px}.tvd{margin-top:6px;font-size:13px;font-weight:600;border-radius:8px;padding:4px 8px;display:inline-block}.tvd.up{background:#f0fdf4;color:#166534}.tvd.dn{background:#fef2f2;color:#991b1b}.tvd.na{background:#f8fafc;color:#475569}'
      + '.tscroll{max-height:none}.ttip .trw{display:flex;align-items:center;gap:6px;min-width:0}.ttip .trw span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ttip .trw b{white-space:nowrap}.ttip .trw i{flex:none}.mktvs{color:#64748b;font-size:12px;line-height:1.45}.tdsec{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:28px 0 12px;padding-top:18px;border-top:2px solid var(--line)}.tdsec h3{margin:0;display:flex;align-items:center;gap:8px}.tlnote{color:#64748b;font-size:12.5px}.ttip .tsm{color:#cbd5e1;font-size:12px}.tselb{display:flex;align-items:center;gap:8px;min-height:44px;min-width:0;flex:1 1 320px;max-width:520px;padding:6px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff;font:inherit;text-align:left;cursor:pointer;color:inherit}.tselb b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.tselb .tsell{font-size:12.5px;color:#64748b;flex:none}.tselb i{font-style:normal;color:#64748b;flex:none}.tselb:focus-visible{outline:2px solid #1d4ed8;outline-offset:2px}.tselx{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:-4px 0 12px;font-size:13px}.tselx span{background:#eef2ff;color:#1e3a8a;border-radius:99px;padding:3px 10px}.tselx .tskn{font-style:normal;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:3px 8px;font-size:12.5px}.tsbox{border:1px solid var(--line);border-radius:12px;padding:10px;max-height:52vh;overflow:auto}.tcf{align-items:center}.tcfl{font-weight:600;font-size:14px;color:var(--ink,#1f2937)}.tpwrap{margin:4px 0 12px}.tplab{font-weight:600;font-size:14px;margin-bottom:6px}#tpBox{margin-top:10px;border:1px solid var(--line);border-radius:12px;padding:10px;max-height:46vh;overflow:auto}.tpn{font-size:13px;color:#15803d;font-weight:600;margin-bottom:6px}.tpn.bad{color:#b91c1c}.tpg+.tpg{margin-top:10px;border-top:1px solid var(--line);padding-top:10px}.tpgh{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px}.tpi{display:flex !important;flex-direction:row !important;align-items:center !important;justify-content:flex-start !important;text-align:left !important;gap:10px;min-height:44px;font-weight:400 !important;cursor:pointer;margin:0 !important;padding:2px 0}.tpi input{width:20px !important;height:20px !important;min-height:0 !important;flex:none;margin:0 !important;padding:0 !important}.tpi span{font-size:14px;line-height:1.4;flex:1;min-width:0}.tpsub{display:block;color:#64748b;font-size:12.5px;margin-top:1px}.tpno{opacity:.55;cursor:not-allowed}.tstab{margin-bottom:10px}.tstab .chip.on{background:#0f172a;border-color:#0f172a;color:#fff}.tcols{display:flex;gap:8px;flex-wrap:wrap}.tcol{width:40px;height:40px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1.5px var(--line);cursor:pointer}.tcol.on{box-shadow:0 0 0 3px #0f172a}'
      + '@media(max-width:640px){.tdates{width:100%}.tdates input{flex:1;min-width:0}.tbar select{flex-basis:100%;max-width:none}.ttbl thead{display:none}.ttbl,.ttbl tbody{display:block}.ttbl tr{display:grid;grid-template-columns:1fr 1fr;gap:0 10px;border-bottom:1px solid #e2e8f0;padding:8px 0}.ttbl td{border:0;padding:4px 10px}.ttbl td.tcn2{grid-column:1/-1;min-width:0}.ttbl td.r{text-align:left}.ttbl td.r::before{content:attr(data-l);display:block;font-size:12px;color:var(--muted);font-weight:500}}';
    document.head.appendChild(st);
  }

  // ==================== ประวัติ ====================
  function logPage() {
    $('main').innerHTML = '<h3>ประวัติการแก้ไข</h3><div class="panel"><span class="spinner dark"></span> กำลังโหลด</div>';
    call('mktLog', state.token, 300).then(function (r) {
      $('main').innerHTML = '<h3>ประวัติการแก้ไข</h3>' + (r.rows.length ? '<div class="mkscroll"><table class="mktbl"><thead><tr><th>เวลา</th><th>รายการ</th><th>รายละเอียด</th></tr></thead><tbody>'
        + r.rows.map(function (x) { return '<tr><td>' + esc(window.thDay ? window.thDay(x.time, true) : x.time) + '</td><td>' + esc(x.action) + '</td><td>' + esc(x.detail) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="panel empty">ยังไม่มีประวัติ</div>');
    }).catch(onServerError);
  }

  // ปุ่ม Excel ด้านบน
  H.exportData = function (page) {
    if (!H.data) return null;
    if (page === 'mk_trend' && T.data && T.data.days.length) {
      var d = T.data, R = tRange(d), sel = H.q.tSel || 'all', camps = tCamps(d, sel, sel !== 'all' && H.q.tCF !== 'all'), rows = [['วันที่', 'ยอดขาย (บาท)', 'เฉลี่ย 7 วัน (บาท)', 'Campaign']];
      tPoints(d, R, sel, 'd').forEach(function (p) { rows.push([p.a, p.v == null ? '' : Math.round(p.v * 100) / 100, p.ma == null ? '' : Math.round(p.ma), camps.filter(function (c) { return p.a >= c.start && p.a <= c.end; }).map(function (c) { return c.name; }).join(', ')]); });
      var cr = [['Campaign', 'เริ่ม', 'สิ้นสุด', 'เฉลี่ย/วัน 30 วันก่อนเริ่ม', 'ระหว่าง', 'หลังจบ 14 วัน', 'หลังจบ 30 วัน']];
      camps.forEach(function (c) { var f = function (a, b) { var r = tAvg(d, a, b, sel); return r.avg == null ? '' : Math.round(r.avg); }; cr.push([c.name, c.start, c.end, f(addD(c.start, -30), addD(c.start, -1)), f(c.start, c.end), f(addD(c.end, 1), addD(c.end, 14)), f(addD(c.end, 1), addD(c.end, 30))]); });
      return { sheets: [{ name: 'ยอดขายรายวัน', rows: rows }, { name: 'ก่อน-หลัง Campaign', rows: cr }] };
    }
    if (page === 'mk_cost') return { sheets: [{ name: 'ค่าใช้จ่ายการตลาด', rows: [['วันที่', 'ถึงวันที่', 'ช่องทาง', 'แคมเปญ / รายการ', 'PMA', 'ค่าใช้จ่าย (บาท)', 'คำสั่งซื้อ', 'รายได้', 'ไฟล์', 'หมายเหตุ']].concat(H.data.costs.map(function (c) { return [c.date, c.endDate, CH[c.channel] || c.channel, c.campaign, c.pma, c.cost, c.orders, c.revenue, c.file, c.note]; })) }] };
    if (page === 'mk_camp') return { sheets: [{ name: 'แคมเปญ', rows: [['เริ่ม', 'สิ้นสุด', 'PMA', 'ชื่อ Campaign', 'เงื่อนไข', '% Redemption', 'ค่าใช้จ่าย KOL', 'สัญญา', 'หมายเหตุ']].concat(H.data.promos.map(function (p) { return [p.startDate, p.endDate, p.pma, p.name, p.condition, p.redeemPct, p.kolCost, p.contract, p.note]; })) }] };
    return null;
  };
})();
