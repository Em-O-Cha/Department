// ช่องเลือกวันที่ / เดือน ในหน้าที่ฝังในการ์ดผู้บริหาร (ฝ่ายขาย / ฝ่ายการตลาด) — แสดงแบบไทย "29 พ.ย. 69" / "พฤศจิกายน 2569"
// แทนรูปแบบตามภาษาเครื่อง (ผู้ใช้ขอ 29/11/69) · โหมด EN (หน้าโหลด i18n-embed.js) แปลเป็นอังกฤษด้วย window.I18N_TR
(function () {
  if (window.__thdate) return; window.__thdate = true;
  var MS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var MF = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  var SEL = 'input[type="date"],input[type="month"],input[type="datetime-local"]';
  var st = document.createElement('style');
  st.textContent = 'input.thdin{color:transparent!important;-webkit-text-fill-color:transparent!important}input.thdin::-webkit-datetime-edit{color:transparent}';
  (document.head || document.documentElement).appendChild(st);
  function text(inp) {
    var v = inp.value, t = inp.type, out;
    if (!v) out = t === 'month' ? 'เลือกเดือน' : 'เลือกวันที่';
    else if (t === 'month') out = MF[+v.slice(5, 7) - 1] + ' ' + (+v.slice(0, 4) + 543);
    else { out = (+v.slice(8, 10)) + ' ' + MS[+v.slice(5, 7) - 1] + ' ' + String(+v.slice(0, 4) + 543).slice(-2); if (t === 'datetime-local' && v.length >= 16) out += ' ' + v.slice(11, 16); }
    return window.I18N_TR ? window.I18N_TR(out) : out;
  }
  function sync(inp) {
    var ov = inp.__thd;
    if (!ov) {
      var cs = getComputedStyle(inp);
      ov = inp.__thd = document.createElement('span');
      ov.setAttribute('aria-hidden', 'true'); ov.setAttribute('data-noi18n', '');
      ov.style.cssText = 'position:absolute;pointer-events:none;display:flex;align-items:center;overflow:hidden;white-space:nowrap;box-sizing:border-box;z-index:1;'
        + 'font:' + cs.fontWeight + ' ' + cs.fontSize + '/1.2 ' + cs.fontFamily + ';color:' + cs.color + ';padding-left:' + (parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)) + 'px';
      inp.classList.add('thdin');
      // ยึดป้ายกับกล่องที่ห่อช่องวันที่ไว้ (ไม่ใช่หน้าต่าง/หน้าที่เลื่อนได้) — iPhone ป้ายที่อ้างอิงกล่องเลื่อนแบบ fixed จะลอยตาม/หายไปตอนเลื่อน (ผู้ใช้แจ้ง 1/12/69)
      var par = inp.parentNode;
      if (par && par.nodeType === 1 && !/^(TR|TBODY|THEAD|TABLE)$/.test(par.tagName) && getComputedStyle(par).position === 'static') par.style.position = 'relative';
    }
    if (!inp.isConnected) { if (ov.parentNode) ov.parentNode.removeChild(ov); return; }
    if (ov.previousSibling !== inp) inp.insertAdjacentElement('afterend', ov);
    if (!inp.offsetParent || inp.offsetWidth === 0) { ov.style.display = 'none'; return; }
    ov.style.display = 'flex';
    var base = ov.offsetParent || document.body, r1 = inp.getBoundingClientRect(), top, left;
    if (base === document.body && getComputedStyle(base).position === 'static') { top = r1.top + window.scrollY; left = r1.left + window.scrollX; }
    else { var r0 = base.getBoundingClientRect(); top = r1.top - r0.top - base.clientTop + base.scrollTop; left = r1.left - r0.left - base.clientLeft + base.scrollLeft; }
    var w = Math.max(0, r1.width - (r1.width > 120 ? 28 : 0)), k = top + '|' + left + '|' + w + '|' + r1.height;
    if (ov.__pos !== k) { ov.__pos = k; ov.style.top = top + 'px'; ov.style.left = left + 'px'; ov.style.width = w + 'px'; ov.style.height = r1.height + 'px'; }
    var tx = text(inp); if (ov.textContent !== tx) ov.textContent = tx;
    ov.style.opacity = inp.value ? '1' : '.55';
  }
  function all() { Array.prototype.forEach.call(document.querySelectorAll(SEL), sync); }
  ['input', 'change'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.target && e.target.matches && e.target.matches(SEL)) sync(e.target); }, true); });
  window.addEventListener('resize', all);
  new MutationObserver(function (ms) {   // ช่องที่เพิ่งสร้างได้ป้ายไทยก่อนจอวาด (ไม่เห็นภาษาอังกฤษแวบ) · 29/11/69
    for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) {
      var n = ms[i].addedNodes[j]; if (n.nodeType !== 1) continue;
      if (n.matches(SEL)) sync(n); else if (n.firstElementChild) Array.prototype.forEach.call(n.querySelectorAll(SEL), sync);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
  ['focusin', 'pointerdown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.target && e.target.matches && e.target.matches(SEL)) sync(e.target); }, true); });
  setInterval(function () { if (!document.hidden) all(); }, 400);
})();
