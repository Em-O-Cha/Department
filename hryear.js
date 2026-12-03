// ==================== ฝ่ายบุคคล: สรุปการลาประจำปี (แบบไฟล์ Excel "สรุปการลาปี 2569" ของ HR) ====================
// ผู้ใช้ขอ 3/12/69: เมนูรายงาน → พิมพ์ได้ทั้ง Excel และ PDF ตามช่องตารางของไฟล์ (รูปแบบ ขนาดอักษร ขนาดช่อง)
// window.HRYEAR — hr.js เรียก mount(box, data) / excel(data) / pdf(data) · ข้อมูลจาก API hrLeaveYear (HrLeaveYear.gs)
// หน่วยในช่องรายเดือน = ชั่วโมง · ช่องรวมแบบ "x วัน y ชั่วโมง" คิด 8 ชม. = 1 วัน (เฉพาะรายงานนี้)
// แบบตาราง (สี ฟอนต์ ขนาด เส้น ความกว้างช่อง ความสูงแถว ช่องผสาน) คัดลอกจากไฟล์จริง: S.st = [ฟอนต์ 0 AngsanaUPC / 1 Angsana New, ขนาด pt, ตัวหนา, สีอักษร, สีพื้น, จัดแนวนอน, จัดแนวตั้ง, รูปแบบตัวเลข (S.nf), เส้น บน-ล่าง-ซ้าย-ขวา t บาง / m หนา / - ไม่มี]
(function () {
  var Y = window.HRYEAR = {};
  var S = {"st":[[0,36.0,1,"","FFFF99","center","middle",0,"tttt"],[0,36.0,1,"","FFFF99","center","middle",0,"--t-"],[0,20.0,1,"","CCCCFF","center","middle",1,"m-t-"],[0,20.0,1,"","CCCCFF","center","middle",1,"m---"],[0,20.0,1,"","CCCCFF","center","middle",1,"m--t"],[0,20.0,1,"","FF99CC","center","middle",1,"m-t-"],[0,20.0,1,"","FF99CC","center","middle",1,"m---"],[0,20.0,1,"","FF99CC","center","middle",1,"m--t"],[0,20.0,1,"","CCFFFF","center","middle",1,"m-t-"],[0,20.0,1,"","CCFFFF","center","middle",1,"m---"],[0,20.0,1,"","CCFFFF","center","middle",1,"m--m"],[0,20.0,1,"000000","FFFFCC","center","middle",1,"--m-"],[0,20.0,1,"000000","FFFFCC","center","middle",1,"----"],[0,20.0,1,"","FFCC00","center","middle",1,"----"],[0,20.0,1,"","99CCFF","center","middle",1,"----"],[0,20.0,1,"","00FF00","center","middle",0,"----"],[0,20.0,1,"","800080","center","middle",1,"----"],[0,20.0,1,"","FF99CC","center","middle",2,"----"],[0,20.0,0,"","FF99CC","center","middle",2,"----"],[0,20.0,1,"","99CC00","center","middle",1,"----"],[0,20.0,1,"","FF9900","center","middle",1,"----"],[0,20.0,1,"","CC99FF","center","middle",1,"----"],[0,28.0,1,"","FFFF99","center","middle",1,"----"],[0,16.0,0,"","","","bottom",1,"----"],[0,16.0,0,"","FFFF99","","bottom",1,"----"],[0,36.0,1,"","FFFF99","center","middle",0,"t-tt"],[0,20.0,1,"","CCCCFF","center","middle",1,"--t-"],[0,20.0,1,"","CCCCFF","center","middle",1,"----"],[0,20.0,1,"","CCCCFF","center","middle",1,"---t"],[0,20.0,1,"","FF99CC","center","middle",1,"--t-"],[0,20.0,1,"","FF99CC","center","middle",1,"----"],[0,20.0,1,"","FF99CC","center","middle",1,"---t"],[0,20.0,1,"","CCFFFF","center","middle",1,"--t-"],[0,20.0,1,"","CCFFFF","center","middle",1,"----"],[0,20.0,1,"","CCFFFF","center","middle",1,"---m"],[0,16.0,1,"","","left","bottom",1,"----"],[0,16.0,1,"","FFFF99","left","bottom",1,"----"],[0,26.0,1,"","FFFF00","center","middle",1,"tttt"],[0,26.0,1,"","FFFF99","center","middle",1,"ttt-"],[0,26.0,1,"","FFFF99","center","middle",1,"tt--"],[0,26.0,1,"","FFFF99","center","middle",1,"tt-t"],[0,26.0,1,"","CCCCFF","center","middle",1,"tttt"],[0,26.0,1,"","FF99CC","center","middle",1,"tttt"],[0,26.0,1,"","CCFFFF","","middle",1,"tttt"],[0,26.0,1,"","FFFFCC","","middle",1,"tttt"],[0,26.0,1,"","FFCC00","","middle",1,"tttt"],[0,26.0,1,"","FFCC00","","middle",3,"tttt"],[0,26.0,1,"","99CCFF","","middle",1,"tttt"],[0,26.0,1,"","99CCFF","","middle",4,"tttt"],[0,26.0,1,"","00FF00","","middle",0,"tttt"],[0,26.0,1,"","800080","","middle",1,"tttt"],[0,26.0,1,"","FF99CC","","middle",5,"tttt"],[0,26.0,1,"","FF99CC","","middle",6,"tttt"],[0,26.0,1,"","FF99CC","","middle",2,"tttt"],[0,26.0,1,"","99CC00","","middle",1,"tttt"],[0,26.0,1,"","99CC00","center","middle",1,"tttt"],[0,26.0,1,"","FF9900","","middle",1,"tttt"],[0,26.0,1,"","FF9900","center","middle",1,"tttt"],[0,26.0,1,"","FF9900","","middle",7,"tttt"],[0,26.0,1,"","CC99FF","","middle",1,"tttt"],[0,26.0,1,"","CC99FF","center","middle",1,"tttt"],[0,26.0,1,"","FFFF00","","bottom",1,"tttt"],[0,26.0,1,"","99CC00","","bottom",1,"tttt"],[0,26.0,1,"000000","FFFF00","center","bottom",1,"ttt-"],[0,16.0,1,"","","","bottom",1,"----"],[0,26.0,1,"000000","FFFF00","center","middle",1,"tttt"],[0,26.0,1,"","FFFF99","center","middle",1,"tttt"],[0,26.0,1,"","800080","left","middle",1,"tttt"],[0,24.0,1,"","FFFFFF","center","middle",2,"tttt"],[1,18.0,0,"000000","","center","middle",0,"tttt"],[1,28.0,0,"000000","FFFFFF","left","middle",0,"tttt"],[1,28.0,0,"000000","FFFFFF","center","middle",0,"tttt"],[1,28.0,0,"000000","FFFFFF","center","middle",8,"tttt"],[1,28.0,0,"000000","CCFFCC","center","middle",2,"tttt"],[1,28.0,0,"000000","CCFFCC","center","middle",0,"tttt"],[1,22.0,0,"","CCCCFF","center","bottom",4,"tttt"],[1,22.0,0,"","CCCCFF","center","bottom",1,"tttt"],[1,22.0,0,"FF0000","CCCCFF","","bottom",4,"tttt"],[1,22.0,0,"","CCCCFF","center","bottom",1,"tttt"],[1,22.0,0,"","CCCCFF","center","bottom",2,"tttt"],[1,22.0,0,"","FF99CC","center","bottom",0,"tttt"],[1,22.0,0,"","FF99CC","center","middle",4,"tttt"],[1,22.0,0,"FF0000","FF99CC","center","middle",4,"tttt"],[1,22.0,0,"","FF99CC","center","bottom",1,"tttt"],[1,22.0,0,"","CCFFFF","center","bottom",9,"tttt"],[1,22.0,0,"","CCFFFF","center","bottom",4,"tttt"],[1,22.0,0,"FF0000","CCFFFF","center","bottom",1,"tttt"],[1,22.0,0,"","CCFFFF","center","bottom",0,"tttt"],[1,22.0,0,"","FFFFCC","center","bottom",9,"tttt"],[1,22.0,0,"FF0000","FFFFCC","center","bottom",4,"tttt"],[1,22.0,0,"000000","FFFFCC","center","bottom",3,"tttt"],[1,22.0,0,"","FFCC00","center","bottom",0,"tttt"],[1,22.0,0,"","FFCC00","center","bottom",1,"tttt"],[1,22.0,0,"","FFCC00","center","bottom",3,"tttt"],[1,22.0,0,"","99CCFF","center","bottom",0,"tttt"],[1,22.0,0,"","99CCFF","center","bottom",2,"tttt"],[1,22.0,0,"","99CCFF","center","middle",0,"tttt"],[1,22.0,0,"","00FF00","center","bottom",0,"tttt"],[1,22.0,0,"","00FF00","center","bottom",6,"tttt"],[1,22.0,0,"","CC99FF","center","bottom",0,"tttt"],[1,22.0,0,"","CC99FF","center","bottom",6,"tttt"],[1,22.0,0,"","CC99FF","center","bottom",2,"tttt"],[1,22.0,0,"","FF99CC","center","bottom",5,"tttt"],[1,22.0,0,"","FF99CC","center","bottom",6,"tttt"],[1,22.0,0,"","FF99CC","center","bottom",2,"tttt"],[1,22.0,0,"","00FF00","center","bottom",1,"tttt"],[1,22.0,0,"","00FF00","center","bottom",2,"tttt"],[1,22.0,0,"","FFCC99","center","bottom",1,"tttt"],[1,22.0,0,"","FFCC99","center","bottom",2,"tttt"],[1,22.0,0,"","CC99FF","","bottom",1,"tttt"],[1,22.0,0,"","","","bottom",1,"tttt"],[1,22.0,0,"","99CC00","","bottom",1,"tttt"],[1,24.0,0,"","","left","middle",0,"tttt"],[0,22.0,0,"","","center","middle",1,"tttt"],[0,26.0,0,"","","center","middle",1,"tttt"],[0,20.0,0,"","","","middle",1,"tttt"],[0,16.0,0,"","","","bottom",1,"tttt"]],"nf":["General","_-* #,##0.00_-;\\-* #,##0.00_-;_-* \"-\"??_-;_-@_-","_-* #,##0_-;\\-* #,##0_-;_-* \"-\"??_-;_-@_-","0","_-* #,##0.0_-;\\-* #,##0.0_-;_-* \"-\"??_-;_-@_-","0.00","0.0","_-* #,##0.000_-;\\-* #,##0.000_-;_-* \"-\"??_-;_-@_-","m/d/yy","_-* #,##0.0_-;\\-* #,##0.0_-;_-* \"-\"?_-;_-@_-"],"head":[[0,0,0,0,0,0,0,1,1,1,2,3,3,3,3,3,3,4,5,6,6,6,6,6,6,7,8,9,9,9,9,9,9,10,11,12,12,12,12,12,12,12,13,13,13,13,13,13,13,13,14,14,14,14,14,14,14,14,15,15,15,15,15,15,15,15,16,16,16,16,16,16,16,16,17,18,18,18,18,18,18,18,19,19,19,19,19,19,19,19,20,20,20,20,20,20,20,20,21,21,21,21,21,21,21,21,22,22,22,22,22,22,22,22,23,23,23,23,23,22,22,22,22,22,22,24],[25,25,25,25,25,25,25,1,1,1,26,27,27,27,27,27,27,28,29,30,30,30,30,30,30,31,32,33,33,33,33,33,33,34,11,12,12,12,12,12,12,12,13,13,13,13,13,13,13,13,14,14,14,14,14,14,14,14,15,15,15,15,15,15,15,15,16,16,16,16,16,16,16,16,18,18,18,18,18,18,18,18,19,19,19,19,19,19,19,19,20,20,20,20,20,20,20,20,21,21,21,21,21,21,21,21,22,22,22,22,22,22,22,22,35,35,35,35,35,22,22,22,22,22,22,36],[37,37,37,37,37,37,37,38,39,40,41,41,41,41,41,41,41,41,42,42,42,42,42,42,42,42,43,43,43,43,43,43,43,43,44,44,44,44,44,44,44,44,45,45,45,45,45,45,45,46,47,47,47,47,47,48,47,47,49,49,49,49,49,49,49,49,50,50,50,50,50,50,50,50,51,51,51,51,51,52,51,53,54,54,54,54,54,55,54,54,56,56,56,56,56,57,58,56,59,59,59,59,59,60,59,59,61,61,61,62,62,62,61,63,64,64,64,64,64,61,61,54,62,62,61,65],[37,37,37,37,37,37,37,66,66,66,41,41,41,41,41,41,41,41,42,42,42,42,42,42,42,42,43,43,43,43,43,43,43,43,44,44,44,44,44,44,44,44,45,45,45,45,45,45,45,46,47,47,47,47,47,48,47,47,49,49,49,49,49,49,49,49,50,50,50,50,50,67,50,50,51,51,51,51,51,52,51,53,54,54,54,54,54,54,54,54,56,56,56,56,56,56,58,56,59,59,59,59,59,59,59,59,61,61,61,62,62,62,61,63,64,64,64,64,64,61,61,62,62,62,61,65]],"data":[68,69,70,71,72,72,71,73,74,73,75,75,75,75,76,77,78,79,80,80,80,81,80,82,83,80,84,84,84,85,84,86,84,87,88,88,88,88,88,89,88,90,91,91,91,91,91,92,92,93,94,94,94,94,94,95,95,96,97,97,98,97,97,97,97,97,99,99,99,99,99,100,101,99,102,103,103,102,102,103,102,104,97,97,97,97,97,105,97,106,107,107,107,107,107,107,107,108,99,99,99,99,99,109,101,99,110,110,110,111,111,111,110,110,23,64,23,23,23,112,113,114,113,115,116,116],"w":[2048,5485,12397,5156,6985,8448,12288,4096,3620,3986,1974,2523,2889,2157,1938,1938,1938,1938,1901,2157,2523,1974,1974,1865,1865,1938,1792,2523,2523,2669,1792,1974,1974,1755,1792,2523,2523,1792,1792,1792,1792,1755,1792,1792,2523,2669,1792,1792,1792,1792,1792,2194,2523,2669,1792,2011,1792,1792,1792,1792,1974,1938,1755,1901,1792,1792,2157,2523,2523,2669,1792,1792,1792,2157,1792,2048,2048,2048,1792,1792,1792,1974,1792,2523,2523,2669,1792,1792,1792,2011,1792,2523,2889,2669,1792,2011,1792,1792,1792,2523,2523,2669,1792,1792,1792,1974,3364,4498,4717,3328,5083,3584,2669,2596,1792,1792,1792,1792,1792,5120,5778,5961,5156,4717,2742,7387],"h":[31.5,23.25,38.25,36.0,90.0],"mg":[[2,3,5,5],[0,1,42,49],[0,1,119,124],[2,2,7,9],[2,3,125,125],[2,3,4,4],[0,1,106,113],[0,1,98,105],[2,3,6,6],[0,1,66,73],[0,1,74,81],[0,1,82,89],[0,1,90,97],[0,1,34,41],[2,3,0,0],[0,1,0,6],[0,1,26,33],[0,1,50,57],[0,1,58,65],[0,1,10,17],[0,1,18,25],[2,3,3,3],[2,3,1,1],[2,3,2,2]],"hv":[["สรุปการลาปี 2569","","","","","","","","","","มกราคม","","","","","","","","กุมภาพันธ์","","","","","","","","มีนาคม","","","","","","","","เมษายน","","","","","","","","พฤษภาคม","","","","","","","","มิถุนายน","","","","","","","","กรกฎาคม","","","","","","","","สิงหาคม","","","","","","","","กันยายน","","","","","","","","ตุลาคม","","","","","","","","พฤศจิกายน","","","","","","","","ธันวาคม","","","","","","","","รวม 1 ม.ค.- 30 ธ.ค.69","","","","","","","","","","","","","รวม 1 ม.ค.- 30 ธ.ค.69","","","","","",""],["","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","",""],["ลำดับ","รูป","รายชื่อ","ชื่อเล่น","วันเริ่มงาน","อายุงาน","ตำแหน่ง","เงินเดือน","","","มา","ลา","ลา","พัก","ขาด","w","กลับ","สป","มา","ลา","ลา","พัก","ขาด","ใบ","กลับ","สป","มา","ลา","ลา","พัก","ขาด","ใบ","กลับ","สป","มา","ลา","ลา","พัก","ขาด","ใบ","กลับ","สป","มา","ลา","ลา","พัก","ขาด","ใบ","กลับ","สป","มา","ลา","ลา","พัก","ขาด","ใบ","กลับ","สป","กรกฎาคม","ลา","ลา","พัก","ขาด","ใบ","กลับ","สป","มา","ลา","ลา","พัก","ขาด","ใบ","กลับ","สป","มา","ลา","ลา","พัก","ขาด","ใบ","กลับ","สป","มา","ลา","ลา","พัก","ขาด","ใบ","กลับ","สป","มา","ลา","ลา","พัก","ขาด","ใบ","กลับ","สป","มา","ลา","ลา","พัก","ขาด","ใบ","กลับ","สป","มา","ลา 24 ชม.","ลา 240 ชม.","พัก","จำนวนที่ได้","คงเหลือ","ขาด","กลับ","","","","","","ลา 24 ชม.","ลา 240 ชม.","ลาพักผ่อน","จำนวนที่ได้","คงเหลือ","ขาด","หมายเหตุ"],["","","","","","","","เงินเดือน","เบี้ยขยัน","รวมรายได้","สาย","กิจ","ป่วย","ผ่อน","งาน","F-H","ก่อน","","สาย","กิจ","ป่วย","ผ่อน","งาน","ผ่าน","ก่อน","","สาย","กิจ","ป่วย","ผ่อน","งาน","ผ่าน","ก่อน","","สาย","กิจ","ป่วย","ผ่อน","งาน","ผ่าน","ก่อน","","สาย","กิจ","ป่วย","ผ่อน","งาน","ผ่าน","ก่อน","","สาย","กิจ","ป่วย","ผ่อน","งาน","ผ่าน","ก่อน","","สาย","กิจ","ป่วย","ผ่อน","งาน","ผ่าน","ก่อน","","สาย","กิจ","ป่วย","ผ่อน","งาน","ผ่าน","ก่อน","","สาย","กิจ","ป่วย","ผ่อน","งาน","ผ่าน","ก่อน","","สาย","กิจ","ป่วย","ผ่อน","งาน","ผ่าน","ก่อน","","สาย","กิจ","ป่วย","ผ่อน","งาน","ผ่าน","ก่อน","","สาย","กิจ","ป่วย","ผ่อน","งาน","ผ่าน","ก่อน","","สาย","กิจ 3วัน","ป่วย30 วัน","ผ่อน","พักร้อน","พักร้อน","งาน","ก่อน","","","","","","กิจ 3วัน","ป่วย30 วัน","ที่ใช้ไป","พักร้อน/คน","พักร้อน","งาน",""]]};
  var NC = 126, DAY_H = 8, KEYS = ['late', 'personal', 'sick', 'vacation', 'absent', 'pass', 'early', 'sp'];
  var M0 = 10, DC = 106, DG = 110, DH = 111, DP = 119, DV = 125;
  var FONTS = ['AngsanaUPC', 'Angsana New'];
  var XJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
  var H2C_URL = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
  var PDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  var TM = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

  function esc2(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function col(c) { var s = ''; c++; while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function pxW(c) { return Math.round(S.w[c] / 256 * 7 + 5); }   // ความกว้างช่องเป็นพิกเซลแบบ Excel
  function pxH(r) { return Math.round((r < 4 ? S.h[r] : S.h[4]) * 4 / 3); }
  function loadJs(url, ok) { if (ok()) return Promise.resolve(); return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = url; s.onload = res; s.onerror = function () { rej(new Error('โหลดตัวสร้างไฟล์ไม่ได้ — ตรวจอินเทอร์เน็ตแล้วลองใหม่')); }; document.head.appendChild(s); }); }
  function wait(t, s) {
    var b = document.getElementById('hyWait');
    if (!b) { b = document.createElement('div'); b.id = 'hyWait'; b.className = 'busyov'; b.setAttribute('role', 'status'); b.setAttribute('aria-live', 'polite'); document.body.appendChild(b); }
    b.innerHTML = '<div class="busybox"><span class="busysp"></span><div><b>' + esc2(t) + '</b><small>' + esc2(s || 'กรุณารอสักครู่ ไม่ต้องกดซ้ำ') + '</small></div></div>';
  }
  function waitHide() { var b = document.getElementById('hyWait'); if (b) b.remove(); }
  // "x วัน y ชั่วโมง" (8 ชม. = 1 วัน) แบบในไฟล์ · ติดลบ = "เกิน …"
  function dayText(h) {
    h = r2(h); var neg = h < 0; h = Math.abs(h);
    var d = Math.floor((h + 1e-9) / DAY_H), rest = r2(h - d * DAY_H);
    return (neg ? 'เกิน ' : '') + d + ' วัน ' + rest + ' ชั่วโมง';
  }
  function thDate(s) { if (!s) return ''; var p = String(s).slice(0, 10).split('-'); return p.length === 3 ? (+p[2]) + ' ' + TM[+p[1] - 1] + ' ' + String(+p[0] + 543).slice(2) : String(s); }
  function tenure(st, end) {   // อายุงาน ณ วันสิ้นปีของรายงาน (หรือวันนี้ / วันลาออก ที่มาก่อน)
    if (!st) return '';
    var a = String(st).slice(0, 10).split('-').map(Number), b = String(end).slice(0, 10).split('-').map(Number);
    var m = (b[0] - a[0]) * 12 + (b[1] - a[1]) - (b[2] < a[2] ? 1 : 0); if (m < 0) return '';
    var y = Math.floor(m / 12); m = m % 12;
    return (y ? y + ' ปี ' : '') + m + ' เดือน';
  }
  function headVal(r, c, year) {
    var v = S.hv[r][c];
    if (r === 0 && c === 0) return 'สรุปการลาปี ' + (+year + 543);
    if (r === 0 && (c === DC || c === DP)) return 'รวม 1 ม.ค.- 31 ธ.ค.' + String(+year + 543).slice(2);
    if (r === 2 && c >= M0 && c < DC && (c - M0) % 8 === 0) return 'มา';   // ไฟล์เดิมพิมพ์ "กรกฎาคม" ผิดช่องในเดือน ก.ค.
    return v;
  }
  // ---------- แบบจำลองตาราง (ใช้ร่วมกันทั้งหน้าจอ / Excel / PDF) ----------
  function model(d) {
    var year = d.year, rows = [];
    var endY = year + '-12-31', today = d.today || endY, asOf = today < endY ? today : endY;
    d.people.forEach(function (p, i) {
      var r = i + 5, v = [], f = [];
      for (var c = 0; c < NC; c++) { v.push(''); f.push(null); }
      v[0] = i + 1; v[2] = p.fullName || ''; v[3] = p.nickname || ''; v[4] = thDate(p.startDate);
      v[5] = tenure(p.startDate, p.endDate && p.endDate < asOf ? p.endDate : asOf); v[6] = p.position || '';
      var tot = {}; KEYS.forEach(function (k) { tot[k] = 0; });
      for (var mi = 0; mi < 12; mi++) KEYS.forEach(function (k, j) { var x = r2(p.m[mi][k]); if (x) { v[M0 + mi * 8 + j] = x; tot[k] = r2(tot[k] + x); } });
      var sumF = function (j) { var a = []; for (var mi2 = 0; mi2 < 12; mi2++) a.push(col(M0 + mi2 * 8 + j) + r); return a.join('+'); };
      [[DC, 0], [DC + 1, 1], [DC + 2, 2], [DC + 3, 3], [112, 4], [113, 6]].forEach(function (x) { v[x[0]] = tot[KEYS[x[1]]]; f[x[0]] = sumF(x[1]); });
      var ent = p.vacEnt === '' || p.vacEnt == null ? '' : Number(p.vacEnt) || 0;
      v[DG] = ent; v[DH] = r2((ent || 0) - tot.vacation); f[DH] = col(DG) + r + '-' + col(DG - 1) + r;
      v[DP] = tot.personal ? dayText(tot.personal) : ''; v[DP + 1] = tot.sick ? dayText(tot.sick) : ''; v[DP + 2] = tot.vacation ? dayText(tot.vacation) : '';
      v[DP + 3] = ent !== '' ? dayText(ent) : ''; v[DP + 4] = ent !== '' ? dayText(v[DH]) : ''; v[DP + 5] = tot.absent ? dayText(tot.absent) : '';
      v[DV] = [p.status === 'ลาออก' ? 'ลาออก' + (p.endDate ? ' ' + thDate(p.endDate) : '') : '', p.note || ''].filter(String).join(' · ');
      rows.push({ p: p, v: v, f: f });
    });
    return { year: year, rows: rows, fileMonths: d.fileMonths || [] };
  }
  // ---------- ตัวเลขตามรูปแบบของไฟล์ (บัญชี: 0 = "-") ----------
  function decOf(x) { var s = String(r2(x)); var i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; }
  function fmt(v, nfi) {
    if (v === '' || v == null) return '';
    if (typeof v !== 'number') return String(v);
    var nf = S.nf[nfi] || 'General', m;
    if (/^_-\* #,##0/.test(nf)) {
      if (!v) return '-';
      m = nf.match(/#,##0\.?(0*)/); var dp = Math.max(m[1].length, decOf(v));
      return v.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
    }
    if (/^0\.?(0*)$/.test(nf)) { var dp2 = Math.max((nf.split('.')[1] || '').length, decOf(v)); return v.toFixed(dp2); }
    return String(r2(v));
  }
  // ---------- ตาราง HTML (หน้าจอ / หน้า PDF) ----------
  var FONT = null;
  function font() {
    if (FONT) return Promise.resolve(FONT);
    // เครื่องที่มี Angsana (Windows) ใช้ฟอนต์เดียวกับไฟล์ · เครื่องอื่นใช้ Taviraj ขนาดเทียบเท่า (แบบหน้าสต๊อกการ์ด)
    var cv = document.createElement('canvas').getContext('2d'), wt = function (f) { cv.font = f; return cv.measureText('สรุปการลาปี 2569 ABC 0123').width; };
    if (wt('20px "Angsana New", monospace') !== wt('20px monospace')) { FONT = { fam: '"Angsana New","AngsanaUPC"', k: 4 / 3 }; return Promise.resolve(FONT); }
    if (!document.getElementById('lgTavi')) { var l = document.createElement('link'); l.id = 'lgTavi'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Taviraj:wght@400;700&display=swap'; document.head.appendChild(l); }
    FONT = { fam: '"Taviraj"', k: 0.86 };
    return (document.fonts ? Promise.all([document.fonts.load('700 20px "Taviraj"', 'กขค'), document.fonts.load('400 16px "Taviraj"', 'กขค')]).catch(function () {}) : Promise.resolve()).then(function () { return FONT; });
  }
  function bd(ch) { return ch === 'm' ? '2px solid #000' : ch === 't' ? '1px solid #000' : '0'; }
  function css(si, num, s, F) {
    var t = S.st[si] || S.st[23], b = t[8] || '----';
    var ha = t[5] || (num ? 'right' : 'left');
    return 'font-size:' + (t[1] * F.k * s).toFixed(2) + 'px;font-weight:' + (t[2] ? 700 : 400) + ';' + (t[3] ? 'color:#' + t[3] + ';' : '') + (t[4] ? 'background:#' + t[4] + ';' : '')
      + 'text-align:' + ha + ';vertical-align:' + (t[6] === 'middle' ? 'middle' : t[6] === 'top' ? 'top' : 'bottom') + ';'
      + 'border-top:' + bd(b[0]) + ';border-bottom:' + bd(b[1]) + ';border-left:' + bd(b[2]) + ';border-right:' + bd(b[3]) + ';';
  }
  // cols = [ช่องเริ่ม, ช่องจบ) หรือหลายช่วง [[0,4],[10,26]] · rows = รายการแถวข้อมูล (index) · s = ย่อ/ขยาย · photos = { empId: dataURL }
  function tableHtml(M, o) {
    var F = o.F, s = o.s || 1, ph = o.photos || {}, segs = typeof o.cols[0] === 'number' ? [o.cols] : o.cols;
    var W = 0, cg = '<colgroup>', c;
    segs.forEach(function (g) { for (var c3 = g[0]; c3 < g[1]; c3++) { var w = Math.round(pxW(c3) * s); W += w; cg += '<col style="width:' + w + 'px">'; } });
    cg += '</colgroup>';
    var skip = {}, out = '';
    for (var r = 0; r < 4; r++) {
      out += '<tr style="height:' + Math.round(pxH(r) * s) + 'px">';
      for (var si0 = 0; si0 < segs.length; si0++) { var c0 = segs[si0][0], c1 = segs[si0][1]; for (c = c0; c < c1; c++) {
        if (skip[r + '_' + c]) continue;
        var g = null;
        for (var i = 0; i < S.mg.length; i++) { var m = S.mg[i]; if (r >= m[0] && r <= m[1] && c >= m[2] && c <= m[3]) { g = m; break; } }
        var rs = 1, cs = 1, src = c;
        if (g) {
          if (r !== g[0]) continue;
          var a = Math.max(g[2], c0), z = Math.min(g[3], c1 - 1); if (c !== a) continue;
          rs = g[1] - g[0] + 1; cs = z - a + 1; src = g[2];
          for (var rr = g[0]; rr <= g[1]; rr++) for (var cc = a; cc <= z; cc++) if (rr !== r || cc !== c) skip[rr + '_' + cc] = 1;
        }
        var val = headVal(r, src, M.year);
        out += '<td' + (rs > 1 ? ' rowspan="' + rs + '"' : '') + (cs > 1 ? ' colspan="' + cs + '"' : '') + ' style="' + css(S.head[r][src], false, s, F) + '">' + esc2(val) + '</td>';
      } }
      out += '</tr>';
    }
    o.rows.forEach(function (ri) {
      var row = M.rows[ri];
      out += '<tr style="height:' + Math.round(pxH(4) * s) + 'px">';
      var cl = []; segs.forEach(function (g) { for (var c4 = g[0]; c4 < g[1]; c4++) cl.push(c4); });
      cl.forEach(function (c2) {
        var v = row.v[c2], si = S.data[c2], num = typeof v === 'number', inner;
        if (c2 === 1) {
          var src2 = ph[row.p.id];
          inner = src2 ? '<img src="' + src2 + '" alt="" style="display:block;margin:auto;max-width:' + Math.round((pxW(1) - 10) * s) + 'px;max-height:' + Math.round((pxH(4) - 8) * s) + 'px;object-fit:contain">' : '';
          out += '<td style="' + css(si, false, s, F) + 'text-align:center;vertical-align:middle;padding:0">' + inner + '</td>';
          return;
        }
        out += '<td style="' + css(si, num, s, F) + '"' + (c2 === 2 || c2 === DV ? ' title="' + esc2(v) + '"' : '') + '>' + esc2(num ? fmt(v, S.st[si] ? S.st[si][7] : 0) : v) + '</td>';
      });
      out += '</tr>';
    });
    return '<table class="hyt" style="width:' + W + 'px;font-family:' + F.fam + ',serif">' + cg + '<tbody>' + out + '</tbody></table>';
  }
  // ---------- หน้าจอ ----------
  var Z = { s: null };
  try { Z.s = Number(localStorage.getItem('hy_zoom')) || null; } catch (e) {}
  Y.mount = function (box, d, photos) {
    var M = model(d);
    font().then(function (F) {
      var all = M.rows.map(function (x, i) { return i; });
      var draw = function () {
        var s = Z.s || 0.5;
        box.querySelector('.hyzv').textContent = Math.round(s * 100) + '%';
        box.querySelector('.hywrap').innerHTML = all.length ? tableHtml(M, { F: F, s: s, cols: [0, NC], rows: all, photos: photos }) : '<div class="hyempty">ไม่มีพนักงานในปีนี้</div>';
      };
      var fm = M.fileMonths.length ? 'เดือน ' + monthsText(M.fileMonths) + ' ใช้ตัวเลขจากไฟล์สรุปการลาที่นำเข้า · เดือนอื่นคำนวณจากใบลาที่อนุมัติแล้วในระบบ' : 'คำนวณจากใบลาที่อนุมัติแล้วในระบบ';
      box.innerHTML = '<div class="hyinfo">📋 ' + esc2(fm) + ' · ตัวเลขรายเดือน = ชั่วโมง · ช่องรวมแบบ "วัน ชั่วโมง" คิด 8 ชม. = 1 วัน · ' + M.rows.length + ' คน</div>'
        + '<div class="hyzoom noprint" role="group" aria-label="ย่อ / ขยายตาราง"><button class="btn btn-sm btn-line" data-hz="-" aria-label="ย่อ">−</button><span class="hyzv"></span><button class="btn btn-sm btn-line" data-hz="+" aria-label="ขยาย">+</button><button class="btn btn-sm btn-line" data-hz="fit">พอดีจอ</button></div>'
        + '<div class="hywrap"></div>';
      Array.prototype.forEach.call(box.querySelectorAll('[data-hz]'), function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-hz'), s = Z.s || 0.5;
          if (k === 'fit') { var tw = 0; for (var c = 0; c < NC; c++) tw += pxW(c); s = Math.max(0.1, (box.querySelector('.hywrap').clientWidth - 4) / tw); }
          else s = Math.min(1.5, Math.max(0.15, Math.round((s + (k === '+' ? 0.1 : -0.1)) * 100) / 100));
          Z.s = s; try { localStorage.setItem('hy_zoom', String(s)); } catch (e) {}
          draw();
        });
      });
      draw();
    });
  };
  function monthsText(ms) {
    ms = ms.slice().sort(); if (!ms.length) return '';
    var a = ms[0], b = ms[ms.length - 1], th = function (m) { return TM[+m.slice(5, 7) - 1] + ' ' + String(+m.slice(0, 4) + 543).slice(2); };
    return a === b ? th(a) : th(a) + ' – ' + th(b);
  }
  // ---------- Excel (ExcelJS) ตามไฟล์ ----------
  function argb(h) { return 'FF' + h; }
  function xStyle(cell, si, v) {
    var t = S.st[si]; if (!t) return;
    cell.font = { name: FONTS[t[0]], size: t[1], bold: !!t[2], color: t[3] ? { argb: argb(t[3]) } : undefined };
    if (t[4]) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(t[4]) } };
    var al = {}; if (t[5]) al.horizontal = t[5]; if (t[6]) al.vertical = t[6]; cell.alignment = al;
    var nf = S.nf[t[7]] || 'General';
    if (typeof v === 'number' && v % 1) { var m = nf.match(/#,##0\.?(0*)/), dp = decOf(v); if (m && m[1].length < dp) nf = '_-* #,##0.' + '00'.slice(0, dp) + '_-;\\-* #,##0.' + '00'.slice(0, dp) + '_-;_-* "-"??_-;_-@_-'; else if (/^0\.?0*$/.test(nf) && (nf.split('.')[1] || '').length < dp) nf = '0.' + '00'.slice(0, dp); }
    if (nf !== 'General') cell.numFmt = nf;
    var b = t[8] || '----', L = function (ch) { return ch === 'm' ? { style: 'medium', color: { argb: 'FF000000' } } : ch === 't' ? { style: 'thin', color: { argb: 'FF000000' } } : undefined; }, o = {};
    if (L(b[0])) o.top = L(b[0]); if (L(b[1])) o.bottom = L(b[1]); if (L(b[2])) o.left = L(b[2]); if (L(b[3])) o.right = L(b[3]);
    cell.border = o;
  }
  Y.excel = function (d, photos, name) {
    var M = model(d);
    wait('กำลังสร้างไฟล์ Excel…', M.rows.length + ' คน');
    return loadJs(XJS_URL, function () { return !!window.ExcelJS; }).then(function () {
      var wb = new window.ExcelJS.Workbook(), last = 4 + M.rows.length;
      var ws = wb.addWorksheet('สรุปการลาปี ' + (+M.year + 543), {
        views: [{ state: 'frozen', xSplit: 4, ySplit: 4 }],
        pageSetup: { paperSize: 9, orientation: 'landscape', scale: 40, fitToPage: false, pageOrder: 'downThenOver', printArea: 'A1:DV' + Math.max(last, 5), printTitlesRow: '1:4', printTitlesColumn: 'A:D',
          margins: { left: 0.0784722222222222, right: 0, top: 0.275694444444444, bottom: 0, header: 0.511811023622047, footer: 0.511811023622047 } }
      });
      for (var c = 0; c < NC; c++) ws.getColumn(c + 1).width = S.w[c] / 256;
      for (var r = 0; r < 4; r++) {
        var row = ws.getRow(r + 1); row.height = S.h[r];
        for (c = 0; c < NC; c++) { var cell = row.getCell(c + 1), hv = headVal(r, c, M.year); if (hv !== '') cell.value = hv; xStyle(cell, S.head[r][c], hv); }
      }
      S.mg.forEach(function (m) { ws.mergeCells(m[0] + 1, m[2] + 1, m[1] + 1, m[3] + 1); });
      M.rows.forEach(function (x, i) {
        var rn = i + 5, row2 = ws.getRow(rn); row2.height = S.h[4];
        for (var c2 = 0; c2 < NC; c2++) {
          var cell2 = row2.getCell(c2 + 1), v = x.v[c2];
          if (x.f[c2]) cell2.value = { formula: x.f[c2], result: v };
          else if (v !== '' && v != null) cell2.value = v;
          xStyle(cell2, S.data[c2], v);
        }
        var src = photos && photos[x.p.id], mm = String(src || '').match(/^data:image\/(jpeg|jpg|png);base64,(.+)$/);
        if (mm) {
          var img = wb.addImage({ base64: mm[2], extension: mm[1] === 'png' ? 'png' : 'jpeg' }), hpx = 110, wpx = 88;
          ws.addImage(img, { tl: { col: 1 + (pxW(1) - wpx) / 2 / pxW(1), row: rn - 1 + (pxH(4) - hpx) / 2 / pxH(4) }, ext: { width: wpx, height: hpx }, editAs: 'oneCell' });
        }
      });
      return wb.xlsx.writeBuffer();
    }).then(function (buf) {
      var a = document.createElement('a'), url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      a.href = url; a.download = name + '.xlsx'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
      waitHide(); if (typeof toast === 'function') toast('ดาวน์โหลดไฟล์ Excel แล้ว');
    }).catch(function (e) { waitHide(); if (typeof toast === 'function') toast('สร้างไฟล์ Excel ไม่ได้: ' + (e && e.message || e)); });
  };
  // ---------- PDF: เหมือนสั่งพิมพ์ไฟล์ (A4 แนวนอน ย่อ 40% · แถว 1–4 ซ้ำทุกหน้า · ลงก่อนแล้วไปขวา) ----------
  var PT2MM = 25.4 / 72, SCALE = 0.4, ML = 0.0784722222222222 * 25.4, MT = 0.275694444444444 * 25.4;
  function pages(M) {
    var maxW = (297 - ML - 2) / PT2MM / SCALE / 0.75;   // พิกเซลของชีตที่พอดีกระดาษ 1 หน้า
    var maxH = (210 - MT - 4) / PT2MM / SCALE / 0.75, headH = 0;
    for (var r = 0; r < 4; r++) headH += pxH(r);
    var per = Math.max(1, Math.floor((maxH - headH) / pxH(4)));
    var stops = [0]; for (var b = M0; b <= DC; b += 8) stops.push(b); stops.push(114, DP, NC);   // ตัดหน้าตรงขอบเดือน / กลุ่มรวม (ไม่ตัดกลางเดือน)
    var rep = 0; for (var q = 0; q < 4; q++) rep += pxW(q);   // หน้าทางขวามีลำดับ / รูป / ชื่อ / ชื่อเล่น ซ้ำ (A–D) ให้อ่านได้ทุกหน้า
    var slices = [], st = 0;
    while (st < NC) {
      var w = 0, best = null, lim = st ? maxW - rep : maxW;
      for (var i = 0; i < stops.length; i++) {
        var e = stops[i]; if (e <= st) continue;
        w = 0; for (var c = st; c < e; c++) w += pxW(c);
        if (w <= lim || best == null) best = e; else break;
      }
      slices.push([st, best]); st = best;
    }
    var chunks = []; for (var k = 0; k < Math.max(1, M.rows.length); k += per) { var a = []; for (var j = k; j < Math.min(M.rows.length, k + per); j++) a.push(j); chunks.push(a); }
    var out = []; slices.forEach(function (s) { chunks.forEach(function (ch) { out.push({ cols: s[0] ? [[0, 4], s] : [s], rows: ch }); }); });
    return out;
  }
  Y.pdf = function (d, photos, name) {
    var M = model(d), host;
    wait('กำลังสร้างไฟล์ PDF…', 'เตรียมหน้า');
    return Promise.all([loadJs(H2C_URL, function () { return !!window.html2canvas; }), loadJs(PDF_URL, function () { return !!(window.jspdf && window.jspdf.jsPDF); }), font()]).then(function (x) {
      var F = x[2], pg = pages(M), pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' }), n = 0;
      host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-30000px;top:0;background:#fff'; document.body.appendChild(host);
      return pg.reduce(function (p, j) {
        return p.then(function () {
          host.innerHTML = tableHtml(M, { F: F, s: 1, cols: j.cols, rows: j.rows, photos: photos });
          var el = host.firstChild;
          return window.html2canvas(el, { scale: 1.25, backgroundColor: '#ffffff', logging: false }).then(function (cv) {
            if (n) pdf.addPage(); n++;
            var wmm = el.offsetWidth * 0.75 * SCALE * PT2MM, hmm = el.offsetHeight * 0.75 * SCALE * PT2MM;
            pdf.addImage(cv.toDataURL('image/jpeg', 0.8), 'JPEG', ML, MT, wmm, hmm);
            wait('กำลังสร้างไฟล์ PDF…', 'หน้า ' + n + ' / ' + pg.length);
          });
        });
      }, Promise.resolve()).then(function () { pdf.save(name + '.pdf'); });
    }).then(function () { if (host) host.remove(); waitHide(); if (typeof toast === 'function') toast('ดาวน์โหลดไฟล์ PDF แล้ว'); })
      .catch(function (e) { if (host) host.remove(); waitHide(); if (typeof toast === 'function') toast('สร้างไฟล์ PDF ไม่ได้: ' + (e && e.message || e)); });
  };
  Y.model = model; Y.pages = pages;   // ใช้ทดสอบ
})();
