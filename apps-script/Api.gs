// ==================== API สำหรับหน้าเว็บบน GitHub Pages ====================
//
// หน้าเว็บจริงอยู่ที่ https://em-o-cha.github.io/Department/ (repo Em-O-Cha/Department, ไฟล์ index.html)
// เพื่อไม่ให้มีแถบ "แอปพลิเคชันนี้สร้างโดยผู้ใช้ Google Apps Script" — หน้านั้นเรียกฟังก์ชันที่นี่ผ่าน POST
//   body (text/plain): {"fn": "login", "args": ["HR", "รหัสผ่าน"]}
//   ตอบกลับ: {"ok": true, "val": ...} หรือ {"ok": false, "err": "ข้อความ"}
// เรียกได้เฉพาะฟังก์ชันในรายการด้านล่าง · การตรวจรหัส/ตั๋ว/ล็อก อยู่ในตัวฟังก์ชันเองเหมือนเดิม
var APP_PAGE_URL = 'https://em-o-cha.github.io/Department/';

function apiFunctions_() {
  return {
    getDepartments: getDepartments, deptTranslate: deptTranslate, login: login, logout: logout, getDepartmentHome: getDepartmentHome, salesInfo: salesInfo, scLoad: scLoad, scSave: scSave, scDelete: scDelete, scUpload: scUpload, scVideoStart: scVideoStart, scVideoChunk: scVideoChunk, scRemovePhoto: scRemovePhoto, scPhotos: scPhotos, scSaveSettings: scSaveSettings, scLog: scLog, itInfo: itInfo, itTicketCheck: itTicketCheck, itMasterLoad: itMasterLoad, itMasterSave: itMasterSave,
    deptSetPasswordWithCode: deptSetPasswordWithCode, changeMyPassword: changeMyPassword,
    getAdminStatus: getAdminStatus, adminSendEmailCode: adminSendEmailCode, adminSetPasswordWithEmailCode: adminSetPasswordWithEmailCode,
    adminLogin: adminLogin, adminChangePassword: adminChangePassword, adminOverview: adminOverview, adminPwLog: adminPwLog,
    adminIssueDeptCode: adminIssueDeptCode, adminCancelDeptCode: adminCancelDeptCode, adminUnlockDept: adminUnlockDept,
    adminSetDeptLinks: adminSetDeptLinks, adminDbStatus: adminDbStatus, adminSetDb: adminSetDb, adminBackupStatus: adminBackupStatus, adminBackupShare: adminBackupShare,
    // แบบสอบถามความพึงพอใจ (Survey.gs) — surveyInfo / surveySubmit เปิดสาธารณะ, ผลดูได้เฉพาะผู้ดูแล
    surveyInfo: surveyInfo, surveySubmit: surveySubmit, adminSurveyList: adminSurveyList, adminSurveySet: adminSurveySet, adminSurveyDelete: adminSurveyDelete,
    // ลงทะเบียนรับสติ๊กเกอร์ LINE พนักงาน (StkStaff.gs) — stkStaff* สาธารณะ, itStk* เฉพาะการ์ด IT
    stkStaffInfo: stkStaffInfo, stkStaffSubmit: stkStaffSubmit, itStkList: itStkList, itStkMark: itStkMark, itStkSet: itStkSet, itStkDelete: itStkDelete,
    // จัดซื้อ & สต๊อก (Purchasing.gs)
    purLoad: purLoad, purMoves: purMoves, purReport: purReport, purStockReport: purStockReport, purPriceReport: purPriceReport,
    purSaveVendor: purSaveVendor, purImportVendors: purImportVendors, purSaveMaterial: purSaveMaterial, purSavePrice: purSavePrice, purDeletePrice: purDeletePrice, purPriceHistory: purPriceHistory,
    purSaveDoc: purSaveDoc, purSaveMove: purSaveMove, purDeleteMove: purDeleteMove,
    purUploadFile: purUploadFile, purRemoveFile: purRemoveFile, purLog: purLog,
    // ตรวจ 3 ทาง / เปรียบเทียบราคา / บริหารคู่ค้า (PurchasingPlus.gs)
    purDeleteDoc: purDeleteDoc, purSaveInvoice: purSaveInvoice, purDeleteInvoice: purDeleteInvoice,
    purSaveRfq: purSaveRfq, purDeleteRfq: purDeleteRfq, purSaveQuote: purSaveQuote, purDeleteQuote: purDeleteQuote, purDecideRfq: purDecideRfq,
    purVendorMetrics: purVendorMetrics, purSaveEval: purSaveEval, purDeleteEval: purDeleteEval, purVendorReport: purVendorReport,
    // ความปลอดภัยและสิ่งแวดล้อม (She.gs)
    sheLoad: sheLoad, sheChecks: sheChecks, sheSaveCheck: sheSaveCheck, sheDeleteCheck: sheDeleteCheck, sheSaveFinding: sheSaveFinding, sheDeleteFinding: sheDeleteFinding, sheMergeFindings: sheMergeFindings,
    sheSaveIncident: sheSaveIncident, sheSaveAbnormal: sheSaveAbnormal, sheDeleteAbnormal: sheDeleteAbnormal, sheDeleteIncident: sheDeleteIncident, sheUploadFile: sheUploadFile, sheRemoveFile: sheRemoveFile,
    sheSaveArea: sheSaveArea, sheSaveSettings: sheSaveSettings, sheMonthReport: sheMonthReport, sheFindingReport: sheFindingReport,
    sheDashboard: sheDashboard, sheLog: sheLog, shePhotos: shePhotos,
    // เซ็นรับทราบรายงานสิ่งผิดปกติทาง LINE (SheLine.gs, 2/12/69) · sheAbView = หน้าเอกสารสาธารณะ (ลิงก์มีลายเซ็นดิจิทัล)
    sheLineInfo: sheLineInfo, sheSetLineToken: sheSetLineToken, sheAbSavePerson: sheAbSavePerson, sheAbRegCode: sheAbRegCode, sheAbUnlink: sheAbUnlink, sheAbChangePerson: sheAbChangePerson, sheAbReset: sheAbReset, sheAbSheSig: sheAbSheSig, sheAbSaveSig: sheAbSaveSig, sheAbSigImgs: sheAbSigImgs, sheAbSend: sheAbSend, sheAbSeen: sheAbSeen, sheAbView: sheAbView,
    // ฝ่ายบุคคล (Hr.gs)
    hrLoad: hrLoad, hrPhotos: hrPhotos, hrSaveEmp: hrSaveEmp, hrDeleteEmp: hrDeleteEmp, hrSaveDoc: hrSaveDoc, hrSaveLeave: hrSaveLeave,
    hrSaveTraining: hrSaveTraining, hrSaveDisc: hrSaveDisc, hrDeleteRow: hrDeleteRow, hrUploadFile: hrUploadFile, hrRemoveFile: hrRemoveFile,
    hrSaveSettings: hrSaveSettings, hrDailyLoad: hrDailyLoad, hrDailySave: hrDailySave, hrDailySaveRoles: hrDailySaveRoles, hrDailySendLine: hrDailySendLine, hrDailyLineInfo: hrDailyLineInfo, hrDailyLineTest: hrDailyLineTest, hrLeaves: hrLeaves, hrLeaveYear: hrLeaveYear, hrEvalLoad: hrEvalLoad, hrEvalSave: hrEvalSave, hrEvalSetApprover: hrEvalSetApprover, hrEvalSaveResult: hrEvalSaveResult, hrEvalUpload: hrEvalUpload, hrEvalRemoveFile: hrEvalRemoveFile, hrLog: hrLog, hrDashboard: hrDashboard, hrDecideLeave: hrDecideLeave,
    hrFormInfo: hrFormInfo, hrSetLineToken: hrSetLineToken, accCompare: accCompare, hrDailyRoleMap: hrDailyRoleMap, hrDailySaveWhy: hrDailySaveWhy, hrDailySetWhy: hrDailySetWhy, hrDailyLateOkList: hrDailyLateOkList, hrTimeManual: hrTimeManual, accMonthly: accMonthly, exLoad: exLoad, exCheck: exCheck, exSave: exSave, exUpdate: exUpdate, exDelete: exDelete, exMakeFiles: exMakeFiles, exSendLine: exSendLine, apLoad: apLoad, accBudgetLoad: accBudgetLoad, accBudgetSave: accBudgetSave, accBudgetDelete: accBudgetDelete, accPurPos: accPurPos, accPurPoFile: accPurPoFile, accPurPoSetStatus: accPurPoSetStatus, apSetSheet: apSetSheet, apSaveSettings: apSaveSettings, apSaveBill: apSaveBill, apDeleteBill: apDeleteBill, apReceivePo: apReceivePo, apClosePo: apClosePo, apMoveBill: apMoveBill, apSaveVendor: apSaveVendor, apDeleteVendor: apDeleteVendor, apImportVendors: apImportVendors, apImportBills: apImportBills, sheMonthly: sheMonthly, sheSaveMonthly: sheSaveMonthly, sheDeleteMonthly: sheDeleteMonthly, sheMonthlyPhoto: sheMonthlyPhoto, sheDocs: sheDocs, sheUploadDoc: sheUploadDoc, sheUpdateDoc: sheUpdateDoc, sheDeleteDoc: sheDeleteDoc, sheDeleteDocs: sheDeleteDocs, sheRenameDocRoot: sheRenameDocRoot, sheDocYears: sheDocYears, sheDocCats: sheDocCats, sheDocRoots: sheDocRoots, apIncome: apIncome, apAiRead: apAiRead, apSetAiKey: apSetAiKey, apAiStatus: apAiStatus, hrApproverCode: hrApproverCode, hrNotifyInfo: hrNotifyInfo, hrNotifyCode: hrNotifyCode, hrNotifySave: hrNotifySave, hrNotifyRemove: hrNotifyRemove, hrNotifyTest: hrNotifyTest, hrNotifySetToken: hrNotifySetToken, hrNotifyCheckToken: hrNotifyCheckToken, hrNotifyDiag: hrNotifyDiag, hrApproverList: hrApproverList, hrRemoveApprover: hrRemoveApprover, hrFormNewKey: hrFormNewKey, hrLineTest: hrLineTest,
    // แบบฟอร์มขอลาของพนักงาน (HrPublic.gs) — ใช้รหัสแบบฟอร์มแทนตั๋ว
    hrTimeInit: hrTimeInit, hrTimeList: hrTimeList, hrTimeSave: hrTimeSave, hrTimeEdit: hrTimeEdit, hrTimeDelete: hrTimeDelete, hrClockInfo: hrClockInfo, hrClockStamp: hrClockStamp, hrClockMyPhoto: hrClockMyPhoto, hrClockMyTime: hrClockMyTime, hrClockMe: hrClockMe, hrClockPerf: hrClockPerf, hrClockInit: hrClockInit, hrClockEnroll: hrClockEnroll, hrClockTest: hrClockTest, hrClockPunch: hrClockPunch, hrClockNotify: hrClockNotify, hrClockVisit: hrClockVisit, hrClockFail: hrClockFail, hrClockLog: hrClockLog, hrClockFailList: hrClockFailList, hrClockAdmin: hrClockAdmin, hrClockSave: hrClockSave, hrClockSaveSched: hrClockSaveSched, hrClockDeleteSched: hrClockDeleteSched, hrClockSetLiff: hrClockSetLiff, hrClockReset: hrClockReset, hrClockPhoto: hrClockPhoto, hrJobs: hrJobs, hrSaveJob: hrSaveJob, hrDeleteJob: hrDeleteJob, logLoad: logLoad, logSaveItem: logSaveItem, logSaveMins: logSaveMins, logDeleteItem: logDeleteItem, logSaveMove: logSaveMove, logDeleteMove: logDeleteMove, logImport: logImport, logSaveSettings: logSaveSettings, logLog: logLog,
    mktLoad: mktLoad, mktImportSales: mktImportSales, mktUploadSrc: mktUploadSrc, mktSrcFile: mktSrcFile, mktDeleteContract: mktDeleteContract, mktSavePromo: mktSavePromo, mktDeletePromo: mktDeletePromo, mktImportCosts: mktImportCosts, mktSaveCost: mktSaveCost, mktDeleteCosts: mktDeleteCosts, mktSaveCostSet: mktSaveCostSet, mktLinkCosts: mktLinkCosts, mktMergeCamps: mktMergeCamps, mktUnmergeCamp: mktUnmergeCamp, mktImportPosts: mktImportPosts, mktDeletePosts: mktDeletePosts, mktKolSync: mktKolSync, mktLog: mktLog, mktDailyLoad: mktDailyLoad, mktPromo711: mktPromo711, mktImportDaily: mktImportDaily, mktDeleteDaily: mktDeleteDaily, mktSaveTCamp: mktSaveTCamp, mktDeleteTCamp: mktDeleteTCamp,
    gdLoad: gdLoad, gdSaveJob: gdSaveJob, gdDeleteJob: gdDeleteJob, gdUploadFile: gdUploadFile, gdRemoveFile: gdRemoveFile, gdSaveSettings: gdSaveSettings, gdLog: gdLog, mntLoad: mntLoad, mntLog: mntLog, mntSaveSettings: mntSaveSettings, mntSaveRepair: mntSaveRepair, mntDeleteRepair: mntDeleteRepair, mntUploadPhoto: mntUploadPhoto, mntRemovePhoto: mntRemovePhoto, mntSaveMachine: mntSaveMachine, mntDeleteMachine: mntDeleteMachine, mntMachinePhoto: mntMachinePhoto, mntSavePm: mntSavePm, mntDeletePm: mntDeletePm, mntDonePm: mntDonePm, mntDeletePmLog: mntDeletePmLog, mntSavePart: mntSavePart, mntDeletePart: mntDeletePart, mntMovePart: mntMovePart, mntDeleteMove: mntDeleteMove, mntDashboard: mntDashboard, mntLineInfo: mntLineInfo, mntSetToken: mntSetToken, mntNewCode: mntNewCode, mntUseGroup: mntUseGroup, mntLineTest: mntLineTest, mntSetLiff: mntSetLiff, mntNewFormKey: mntNewFormKey, mntResendLine: mntResendLine, mntSendPmDue: mntSendPmDue, mntFormInit: mntFormInit, mntTechCode: mntTechCode, mntRemoveTech: mntRemoveTech, mntFormMineLine: mntFormMineLine, mntFormSubmit: mntFormSubmit, mntFormMine: mntFormMine, mntFormConfirm: mntFormConfirm, mntTechView: mntTechView, mntTechUpdate: mntTechUpdate,
    hrFormInit: hrFormInit, hrFormFind: hrFormFind, hrFormPhotos: hrFormPhotos, hrFormBalance: hrFormBalance, hrFormSubmit: hrFormSubmit, hrLiffLoad: hrLiffLoad, hrLiffView: hrLiffView, hrLiffStatus: hrLiffStatus, hrLiffInfo: hrLiffInfo, hrLiffDecide: hrLiffDecide, hrSetLiff: hrSetLiff, hrFormUpload: hrFormUpload, hrAckAttach: hrAckAttach,
    // ฝ่ายบัญชี — รายงานรับออเดอร์ 7-11 (Acc.gs)
    accLoad: accLoad, accProductImgs: accProductImgs, accProductImgAlpha: accProductImgAlpha, cpLoad: cpLoad, cpSetSheet: cpSetSheet, cpPreview: cpPreview, cpSave: cpSave, cpSaveMap: cpSaveMap, cpUpdateLine: cpUpdateLine, cpSplitLine: cpSplitLine, cpRebuild: cpRebuild, cpSendLine: cpSendLine, cpSendMoveLine: cpSendMoveLine, cpSendMovesLine: cpSendMovesLine, cpMakeImportFiles: cpMakeImportFiles, cpMonthFiles: cpMonthFiles, cpAllFiles: cpAllFiles, acc711Preview: acc711Preview, acc711Save: acc711Save, acc711DeleteImport: acc711DeleteImport, acc711Report: acc711Report,
    acc711Pdf: acc711Pdf, acc711SendLine: acc711SendLine, accLineTest: accLineTest, accLineOaInfo: accLineOaInfo, accSwitchOa: accSwitchOa, accLineDiag: accLineDiag, deptPerfLog: deptPerfLog, accSaveMap: accSaveMap, accUploadProductImage: accUploadProductImage, accDashboard: accDashboard,
    // ฝ่ายประกันคุณภาพ — ข้อร้องเรียนลูกค้า (Qa.gs)
    qaLoad: qaLoad, qaSave: qaSave, qaDelete: qaDelete, qaUploadFile: qaUploadFile, qaVideoStart: qaVideoStart, qaVideoChunk: qaVideoChunk, qaRemoveFile: qaRemoveFile, qaSaveSettings: qaSaveSettings,
    qaLog: qaLog, qaDashboard: qaDashboard, qaSaveTest: qaSaveTest, qaDeleteTest: qaDeleteTest, qaSaveNewProd: qaSaveNewProd, qaDeleteNewProd: qaDeleteNewProd,
    // ฝ่ายผลิต (Prod.gs)
    rdLoad: rdLoad, rdSaveProduct: rdSaveProduct, rdDeleteProduct: rdDeleteProduct, rdSavePartner: rdSavePartner, rdDeletePartner: rdDeletePartner,
    rdSaveSettings: rdSaveSettings, rdLog: rdLog, rdDashboard: rdDashboard,
    rdSaveTrial: rdSaveTrial, rdDeleteTrial: rdDeleteTrial, rdUploadTrialPhoto: rdUploadTrialPhoto, rdRemoveTrialPhoto: rdRemoveTrialPhoto, costLoad: costLoad, costPurPrices: costPurPrices, rdSaveCost: rdSaveCost, rdDeleteCost: rdDeleteCost, rdUploadCostPhoto: rdUploadCostPhoto, rdRemoveCostPhoto: rdRemoveCostPhoto,
    prdLoad: prdLoad, prdSaveProduct: prdSaveProduct, prdSavePlans: prdSavePlans, prdImportYield: prdImportYield, prdDeletePlan: prdDeletePlan, prdSaveBreakdown: prdSaveBreakdown, prdUploadBdPhoto: prdUploadBdPhoto, prdRemoveBdPhoto: prdRemoveBdPhoto,
    prdDeleteBreakdown: prdDeleteBreakdown, prdSaveReport: prdSaveReport, prdUploadPhoto: prdUploadPhoto, prdRemovePhoto: prdRemovePhoto,
    prdSaveSettings: prdSaveSettings, prdSetWorkDate: prdSetWorkDate, prdLog: prdLog, prdDashboard: prdDashboard, prdSendLine: prdSendLine, prdLinePreview: prdLinePreview, prdLineTest: prdLineTest, prdSetLineToken: prdSetLineToken,
    purPoInfo: purPoInfo, purPoSetToken: purPoSetToken, purPoTest: purPoTest, purPoApproverCode: purPoApproverCode, purPoRemoveApprover: purPoRemoveApprover, purPoSaveSig: purPoSaveSig, purPoSigs: purPoSigs, purPoFile: purPoFile, purPoSend: purPoSend, purPoList: purPoList, purPoSeen: purPoSeen, purPoConfirm: purPoConfirm, purPoUseGroup: purPoUseGroup, purPoDelete: purPoDelete, purPoNewCode: purPoNewCode, purPeakInfo: purPeakInfo, purPeakSave: purPeakSave, purPeakTest: purPeakTest, purPeakList: purPeakList, purPeakGet: purPeakGet, purPeakPdf: purPeakPdf, purPeakSetVendor: purPeakSetVendor, prdUseAccBot: prdUseAccBot,
    // ผู้บริหาร (Executive.gs)
    execOverview: execOverview, execDashboard: execDashboard, execPart: execPart, execVerify: execVerify, deptVerify: deptVerify
  };
}

function lineFreshEvents_(events) {
  var c = CacheService.getScriptCache();
  return events.filter(function (ev) {
    if (ev && ev.deliveryContext && ev.deliveryContext.isRedelivery) return false;
    var id = ev && ev.webhookEventId;
    if (!id) return true;
    if (c.get('lev_' + id)) return false;
    c.put('lev_' + id, '1', 21600);
    return true;
  });
}
function doPost(e) {
  var out;
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (Array.isArray(req.events)) {
      // LINE ส่งเหตุการณ์ซ้ำ (redelivery) เพราะเว็บแอปตอบกลับเป็น redirect → ข้ามเหตุการณ์ที่เคยทำแล้ว ไม่ให้ตอบ/ทำซ้ำ
      req.events = lineFreshEvents_(req.events);   // Webhook ของ LINE OA: ฝ่ายบัญชี (Acc.gs) แยกด้วย destination ไม่ใช่ = ฝ่ายบุคคล (HrPublic.gs)
      // แจ้งเตือน LINE ส่วนตัวของฝ่ายบุคคล (HrNotify.gs): คำสั่ง รับแจ้งเตือน / ยกเลิกรับแจ้งเตือน จากบอทที่ใช้ส่ง (ส่งต่อมาจากระบบอื่นได้)
      var hrnMine = hrnIsMyBot_(req.destination);
      if (req.events.some(function (x) { return x && x.message && x.message.type === 'text' && /^(รับแจ้งเตือน|ยกเลิกรับแจ้งเตือน)/.test(String(x.message.text || '').trim()); }))
        hrnLog_({ ev: 'webhook', toNotifyBot: hrnMine, note: hrnMine ? '' : 'คำสั่งมาจากบอทตัวอื่น (ไม่ใช่ OA ที่เลือกใช้ส่งแจ้งเตือน)' });
      if (hrnMine) {
        req.events = req.events.filter(function (x) { return !hrnLineEv_(x); });
        if (!req.events.length || !hrnShared_(req.destination)) { hrnTick_(); return ContentService.createTextOutput('OK'); }
      }
      // ฝ่ายจัดซื้อ (PurPoApprove.gs) ใช้บอทของตัวเอง — ขออนุมัติ PO
      if (purIsMyBot_(req.destination)) { purLineWebhook_(req.events); return ContentService.createTextOutput('OK'); }
      // ฝ่ายช่าง (MntLine.gs) ใช้ LINE OA ของตัวเอง — แจ้งซ่อม / รับงาน / ตรวจรับ
      if (mntIsMyBot_(req.destination)) { mntLineWebhook_(req.events); return ContentService.createTextOutput('OK'); }
      // ฝ่ายความปลอดภัย (SheLine.gs) ใช้ LINE OA ของตัวเอง — เซ็นรับทราบรายงานสิ่งผิดปกติ
      if (sheIsMyBot_(req.destination)) { sheLineWebhook_(req.events); return ContentService.createTextOutput('OK'); }
      var isAcc = accIsMyBot_(req.destination), isPrd = prdIsMyBot_(req.destination);
      if (isAcc || isPrd) accSeenGroups_(req.events);   // จำกลุ่มที่บอทเห็นล่าสุด (ใช้หา Group ID ตอนเปลี่ยน OA)
      if (req.events.length) accDiagLog_({ ev: 'webhook', acc: isAcc, prd: isPrd, types: req.events.map(function (x) { return x.type + (x.source ? '/' + x.source.type : ''); }).join(',') });
      // ฝ่ายผลิต (Prod.gs) ใช้ OA ของตัวเอง หรือใช้ OA เดียวกับฝ่ายบัญชีก็ได้ (แยกด้วยคำว่า "ผลิต" ในคำสั่ง)
      // ฝ่ายบุคคล (HrDaily.gs) ส่งเช็คพนักงานผ่านบอทฝ่ายบัญชีเข้ากลุ่มเดียวกับฝ่ายบัญชี — ไม่มีคำสั่งผูกกลุ่มของตัวเอง
      if (isPrd && !isAcc) prdLineWebhook_(req.events);
      else if (isAcc && isPrd) { prdLineWebhook_(req.events.filter(prdIsCommand_), true); accLineWebhook_(req.events.filter(function (x) { return !prdIsCommand_(x); })); }
      else if (isAcc) accLineWebhook_(req.events);
      else hrLineWebhook_(req.events);
      hrnTick_();
      return ContentService.createTextOutput('OK');
    }
    var fns = apiFunctions_(), fn = String(req.fn || '');
    if (!Object.prototype.hasOwnProperty.call(fns, fn)) throw new Error('ไม่รองรับคำสั่งนี้');
    var args = Array.isArray(req.args) ? req.args.slice(0, 8) : [];
    RC_IN_CALL_ = true;   // การแก้ข้อมูลในคำสั่งนี้ถูกจดทีละแท็บ (DeptDb.gs dbMarkTab_)
    try { rcTouch_(fn, args); } catch (e2) {}   // คำสั่งแก้ข้อมูล → ผลที่เก็บไว้ของแผนกนั้นหมดอายุ (RespCache.gs)
    try { perfStart_(fn); dbTrackStart_(!rcIsRead_(fn)); } catch (e4) {}
    out = { ok: true, val: respCall_(fn, fns[fn], args) };   // คำสั่งอ่าน: ใช้ผลที่เก็บไว้ถ้ามี
    try { dbTrackEnd_(); if (fn !== 'deptPerfLog') perfEnd_(); } catch (e5) {}
    try { rcTouch_(fn, args); } catch (e3) {}
    RC_IN_CALL_ = false;
    hrnTick_();   // ส่งการ์ดวันเกิดพนักงานวันละครั้งหลังเวลาที่ตั้ง (HrNotify.gs) — ปกติอ่าน cache อย่างเดียว
    if (fn !== 'hrClockPunch') hrnqFlush_();
    if (fn !== 'hrClockPunch') try { hrWhyLvOnce_(); } catch (e) {}   // การ์ดลงเวลาที่ค้าง > 15 วินาที ส่งจากคำสั่งใดก็ได้ของระบบ (ปกติอ่าน cache อย่างเดียว) — ไม่ทำในคำสั่งลงเวลาเพื่อให้ตอบมือถือเร็ว
    if (fn !== 'hrClockPunch') try { zRmToyOnce_(); } catch (e) {}   // ชั่วคราว 12/12/69 (ZTmpRm.gs)
  } catch (err) {
    out = { ok: false, err: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
