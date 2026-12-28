/* =====================================================================
   운영 연결 (C 안내형 여정 → 실제 사이트 formdot.github.io)
   - 주문은 운영 Firebase(Realtime Database)에 저장. 예전 사이트와 같은 형식이라 예전 주문도 그대로 보여요.
   - 조회: 주문 코드(번호 4자리 + 영문) + 비밀번호 4자리 (이름·연락처는 받지 않음. 예전 주문은 휴대폰 번호)
   - 관리자: 이 사이트의 #/admin (첫 화면 '내 주문 조회' 3초 꾹 · 주소 뒤 #admin)
   ===================================================================== */
(function(){
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDF88SkvjUr3h4n8L04Lzw6cQMIV_haWBE",
  authDomain: "formdot-93d26.firebaseapp.com",
  databaseURL: "https://formdot-93d26-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "formdot-93d26",
  storageBucket: "formdot-93d26.firebasestorage.app",
  messagingSenderId: "968199905568",
  appId: "1:968199905568:web:2bcbd07ca3a6d7ab74b745"
};
const ADMIN_EMAIL = "admin@my3dprint.com";      // Firebase Authentication 관리자 계정 (비밀번호 = PIN 4자리 + 접미사)
const ADMIN_PW_SUFFIX = "-3dprint";
const NTFY_TOPIC = "formdot-biv93la4rq75";
const SITE_URL = location.origin + location.pathname.replace(/index\.html$/, "");
const KAKAO = "https://open.kakao.com/o/s85siVVi";
const MAX_FILE_MB = 50;
FD.DEMO = false; FD.LIVE = true;
FD.kakao = () => `<a class="fd-btn kakao" href="${FD.esc(FD.settings.kakaoUrl)}" target="_blank" rel="noopener">${FD.icon("chat")}<span>카카오톡 오픈채팅</span></a>`
  + (FD.settings.talkUrl ? `<a class="fd-btn talk" href="${FD.esc(FD.settings.talkUrl)}" target="_blank" rel="noopener"><b class="tt">N</b><span>네이버 톡톡</span></a>` : "");
const {esc, won} = FD;

// 사장님 폰 알림 링크(#admin) → 관리자 화면
const adminHash = () => { if (location.hash === "#admin") location.replace("#/admin"); };
adminHash(); addEventListener("hashchange", adminHash);
FD.demoBanner = () => "";

/* ---------- Firebase ---------- */
let _fb = null;
async function fb(){
  if (_fb) return _fb;
  const base = "https://www.gstatic.com/firebasejs/12.0.0/";
  const [A, D, U] = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-database.js"), import(base + "firebase-auth.js")]);
  const app = A.initializeApp(FIREBASE_CONFIG);
  return _fb = {db: D.getDatabase(app), D, auth: U.getAuth(app), U};
}
const timeout = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error("timeout")), ms))]);

/* ---------- 관리자 가격 설정 · 포트폴리오 불러오기 ---------- */
let SITE_SETTINGS = null;
function applySettings(st){
  const S = FD.settings, num = (x, d) => isFinite(+x) && x !== "" && x !== null && x !== undefined ? +x : d;
  if (!st) return;
  for (const k in S.filament) S.filament[k] = num((st.filament || {})[k], S.filament[k]);
  const pr = st.print || {}; S.perMin = num(pr.perMin, S.perMin); S.base = num(pr.base, S.base); S.margin = num(pr.margin, S.margin);
  const ds = st.design || {}; for (const k of ["sketch","idea","modify","pro"]) S.design[k] = num(ds[k], S.design[k]);
  S.baseMin = num(ds.baseMin, S.baseMin); S.stepMin = Math.max(1, num(ds.stepMin, S.stepMin)); S.stepFee = num(ds.stepFee, S.stepFee);
  S.studentRate = Math.min(.9, Math.max(0, num(st.studentRate, S.studentRate)));
  const est = st.est || {};
  FD.COMPLEXITY.forEach(c => { if (c[3] != null) c[3] = num(est[c[0]], c[3]); });
  FD.FEATURES.forEach(f => { if (f[0] !== "etc") f[2] = num(est[f[0]], f[2]); });
  FD.MOD_SCOPE.forEach(m => { if (m[2] != null) m[2] = num(est[m[0]], m[2]); });
  FD.PART_MIN = num(est.part, 30);
  const ct = st.contact || {};
  if (ct.kakao) S.kakaoUrl = ct.kakao; S.talkUrl = ct.talk || ""; S.smartstoreUrl = ct.store || "";
}
const DEFAULTS = JSON.parse(JSON.stringify({S: FD.settings, cx: FD.COMPLEXITY, ft: FD.FEATURES, ms: FD.MOD_SCOPE}));
FD.ready = (async () => {
  try{
    const {db, D} = await timeout(fb(), 6000);
    const v = (await timeout(D.get(D.ref(db, "site")), 6000)).val() || {};
    SITE_SETTINGS = v.settings || null; applySettings(SITE_SETTINGS);
    const pf = Object.values(v.portfolio || {}).sort((a, b) => (a.order || 0) - (b.order || 0));
    if (pf.length) FD.PORTFOLIO = pf.map(p => ({t: p.title || "", d: p.desc || "", img: p.img, svc: "idea", real: true}));
  }catch(e){ console.warn("사이트 설정을 불러오지 못했어요 (기본값으로 계산)", e); }
})();
// 설정·포트폴리오를 불러오면 첫 화면을 다시 그림 (학생 할인율·사례 반영)
FD.ready.then(() => setTimeout(() => { if ((!location.hash || location.hash === "#/") && typeof window.rerender === "function") window.rerender(); }));

/* ---------- 주문 코드 = 번호 4자리 + 영문 3자 (예: 4821-KTP). DB 키는 4자리 그대로 ---------- */
const LK_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ";     // 숫자 없이 영문만 → 앞 4자리 번호와 헷갈리지 않음
const makeCode = () => [...crypto.getRandomValues(new Uint8Array(3))].map(b => LK_CHARS[b % LK_CHARS.length]).join("");
const fullCode = (no, sfx) => sfx ? `${no}-${sfx}` : String(no);
const splitCode = s => { const t = String(s || "").toUpperCase().replace(/[^0-9A-Z]/g, ""); return [t.slice(0, 4), t.slice(4)]; };
const normContact = s => String(s || "").trim().toLowerCase().replace(/[\s\-().]/g, "");
const normCode = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
async function lookupKey(no, contact, code){     // 예전 사이트와 같은 계산
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`formdot|${no}|${normContact(contact)}|${normCode(code)}`));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}
FD.fullCode = fullCode;

/* ---------- 파일 전송 (3MB 조각 · 모델은 gzip · 사진은 2000px JPEG) ---------- */
const toB64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = b => { const s = atob(b), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); return u8; };
async function shrinkImage(file){
  if (!/^image\/(jpeg|png|webp|bmp|heic|heif)$/i.test(file.type)) return null;
  try{
    const bmp = await createImageBitmap(file), k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .85));
    return blob && blob.size < file.size ? {blob, name: file.name.replace(/\.[^.]+$/, "") + ".jpg", mime: "image/jpeg"} : null;
  }catch(e){ return null; }
}
async function submit(d, files, progress){
  const {db, D} = await fb();
  progress("번호 만드는 중…");
  let no = null;
  for (let i = 0; i < 40 && !no; i++){
    const cand = String(crypto.getRandomValues(new Uint16Array(1))[0] % 10000).padStart(4, "0");
    const r = await D.runTransaction(D.ref(db, "orderNos/" + cand), cur => cur === null ? true : undefined);
    if (r.committed) no = cand;
  }
  if (!no) throw new Error("no number");
  const CH = 3 * 1024 * 1024, attachments = []; let idx = 0;
  for (let fi = 0; fi < files.length; fi++){
    const {file, kind} = files[fi];
    progress(`파일 준비 중… (${fi + 1}/${files.length})`);
    let bytes, name = file.name, mime = file.type || "application/octet-stream", gz = false;
    const small = kind === "attach" ? await shrinkImage(file) : null;
    if (small){ bytes = new Uint8Array(await small.blob.arrayBuffer()); name = small.name; mime = small.mime; }
    else if (kind === "model" || (!/^image\//.test(mime) && !/^video\//.test(mime))){ bytes = new Uint8Array(await new Response(file.stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()); gz = true; }
    else bytes = new Uint8Array(await file.arrayBuffer());
    const n = Math.max(1, Math.ceil(bytes.length / CH));
    for (let i = 0; i < n; i++){ progress(`파일 보내는 중… (${fi + 1}/${files.length}) ${Math.round(i / n * 100)}%`); await D.set(D.ref(db, `files/${no}/${idx + i}`), toB64(bytes.subarray(i * CH, (i + 1) * CH))); }
    attachments.push({name, mime, bytes: file.size, start: idx, count: n, gz, kind}); idx += n;
  }
  progress("정보 저장 중…");
  const lk = await lookupKey(no, d.pin, d.lkCode)     // 비밀번호는 저장하지 않고 이 값만 저장;
  await D.set(D.ref(db, "orders/" + no), {lk, lkCode: d.lkCode, mat: d.mat || "", qty: d.qty || 1, no, type: d.type, name: d.name, total: d.total, test: false,
    student: !!d.student, designFee: d.designFee || 0, printMin: d.printMin || 0, weightG: d.weightG || 0, consent: "개인정보 없는 자료 확인",
    sections: d.sections.map(([t, r]) => ({t, rows: r.map(([k, v]) => ({k, v: String(v)}))})), attachments, status: "new", createdAt: D.serverTimestamp()});
  try{ await D.set(D.ref(db, "lookup/" + lk), {status: "new", type: d.typeLabel, total: d.total, createdAt: D.serverTimestamp(), updatedAt: D.serverTimestamp()}); }
  catch(e){ console.warn("조회 정보 저장 실패 (보안규칙 lookup 게시 필요)", e); }
  return no;
}

/* ---------- 주문 내용 → 관리자 형식 ---------- */
const TYPE = {print: "file", sketch: "sketch", idea: "idea", modify: "modify", pro: "pro", group: "group"};
const optName = (f, v) => { const o = (f.options || []).find(x => x[0] === v); return o ? o[1] : v; };
const fieldText = (f, v) => {
  if (v == null || v === "" || (Array.isArray(v) && !v.length)) return "";
  if (f.type === "dims") return v.some(x => +x > 0) ? v.map(x => x || "?").join(" × ") + " mm" : "";
  if (f.type === "checks") return v.map(x => optName(f, x)).join(", ");
  if (f.type === "files") return v.map(x => x.name).join(", ");
  if (["radio","chips","select"].includes(f.type)) return optName(f, v);
  return String(v);
};
const withEtc = (f, v, etc) => { const t = fieldText(f, v); return etc && (Array.isArray(v) ? v.includes("etc") : v === "etc") ? `${t} (${etc})` : t; };
function toOrder(st, c){
  const q = st.quote, S = FD.settings, isP = st.svc === "print", isG = st.svc === "group", stu = st.student, svc = FD.svc(st.svc) || {name: "단체 제작"};
  const rows = [], sec = [];
  if (isP){
    const m = st.model, o = st.opts, mat = FD.OPT_BY_ID.mat.list.find(x => x[0] === o.mat);
    sec.push(["파일 정보", [["파일명", m.name], ["무게", q.g ? q.g.toFixed(1) + "g" : "-"], ["크기", m.dims ? m.dims.map(x => x.toFixed(1)).join(" × ") + " mm" : "-"]]]);
    const set = [["사용 용도", (FD.PURPOSES.find(p => p[0] === o.purpose) || [, "-"])[1] + (o.purpose === "etc" && o.purposeEtc ? ` (${o.purposeEtc})` : "")], ["재료", mat ? mat[1] : o.mat],
      ["색상", o.color === "기타" ? `기타 (${o.colorEtc || "상담"})` : (FD.COLORS.find(x => x.v === o.color) || {}).name || o.color]];
    if (m.sliced) set.push(["출력 설정", "파일에 저장된 설정"]);
    else if (o.adv) set.push(["출력 설정", "상세 설정 (" + Object.entries(o.adv).filter(([k]) => !["mat","color"].includes(k)).map(([k, v]) => `${FD.OPT_BY_ID[k]?.label || k} ${v}`).join(", ") + ")"]);
    else set.push(["튼튼함", FD.QUICK_LABEL.strength[o.strength]], ["품질", FD.QUICK_LABEL.quality[o.quality]], ["서포트", FD.QUICK_LABEL.support[o.support]]);
    set.push(["수량", o.qty + "개"]);
    sec.push(["출력 설정", set]);
    if (FD.checkRows) sec.push(["파일 검사 리포트", FD.checkRows(m)]);
  } else if (isG){
    for (const f of FD.GROUP_FIELDS){ const t = withEtc(f, st.values[f.id], st.values[f.id + "_etc"]); if (t) rows.push([f.label.replace(/ \(.*\)$/, ""), t]); }
    sec.push(["단체 제작", rows]);
  } else {
    for (const step of FD.FLOWS[st.svc]) for (const f of step.fields){ const t = withEtc(f, st.values[f.id], st.values[f.id + "_etc"]); if (t) rows.push([f.label, t]); }
    sec.push(["의뢰 내용", rows]);
  }
  const qrows = [["견적 방식", q.kind === "review" ? "추가 확인 필요" : "자동 견적"]];
  if (q.kind === "review") qrows.push(["확인 사유", q.reasons.join(" / ")]);
  if (!isP && q.minutes != null) qrows.push(["예상 작업 시간", FD.fmtMin(q.minutes)], ["예상 디자인비 (추가 포함)", won(q.est || 0)], ["진행 방식", "의뢰 출력: 기본비 결제 → 디자인 → 추가비 결제 → 파일 전달 → 손님이 파일로 출력 주문"]);
  if (stu) qrows.push(["학생 할인", `${Math.round(S.studentRate * 100)}% (인증 영상 첨부)`]);
  sec.push(["견적", qrows]);
  if (c.memo) sec.push(["요청 사항", [["내용", c.memo]]]);
  const fee = q.total != null ? won(q.total) : "";
  const total = isG ? "단체 견적 · 확인 후 안내" : q.kind === "review" ? `확인 후 안내${fee ? ` (참고 ${fee})` : ""}`
    : isP ? fee + (stu ? " (학생가)" : "")
    : `디자인 기본비 ${fee}${stu ? " (학생가)" : ""} · 추가비 별도`;
  return {type: TYPE[st.svc], typeLabel: isP || isG ? svc.name : "의뢰 출력 · " + svc.name, name: isP ? st.model.name : isG ? `단체 ${st.values.qty}개 · ${(st.values.desc || "").slice(0, 24)}` : (st.values.title || (st.values.desc || "").slice(0, 30) || svc.name),
    total, pin: c.pin, lkCode: makeCode(), student: !!stu, designFee: isP ? 0 : Math.round(q.before || 0),
    printMin: isP ? Math.round(FD.lastPrintMin || 0) : 0, weightG: isP && q.g ? +q.g.toFixed(1) : 0, mat: isP ? st.opts.mat : "", qty: isP ? st.opts.qty : (+st.values.qty || 1), sections: sec};
}
// 출력 시간은 손님에게 안 보이지만 관리자 원가 계산에 필요해서 따로 기억
const _qp = FD.quotePrint;
FD.quotePrint = (model, o, student) => {
  const r = _qp(model, o, student);
  if (model && model.geo && !model.sliced){ ENGINE_OPTV = FD.engineFor(o); FD.lastPrintMin = Math.ceil(estimate(model.geo).min * Math.max(1, parseInt(o.qty) || 1)); }
  else if (model && model.sliced) FD.lastPrintMin = Math.ceil((model.sliced.sec || 0) * Math.max(1, parseInt(o.qty) || 1) / 60);
  return r;
};

/* ---------- 접수 ---------- */
FD.finish = async (st, c, progress = () => {}) => {
  const d = toOrder(st, c), files = [];
  if (st.svc === "print") files.push({file: st.model.file, kind: "model"});
  for (const [id, list] of Object.entries(FD.FILES)) for (const f of list || []) files.push({file: f, kind: /-model$/.test(id) ? "model" : "attach"});
  if (st.student && FD.lastStudent?.file) files.push({file: FD.lastStudent.file, kind: "student"});
  const big = files.find(x => x.kind !== "attach" && x.file.size > MAX_FILE_MB * 1048576);
  if (big){ const e = new Error("big"); e.userMsg = `파일이 너무 커요 (최대 ${MAX_FILE_MB}MB). 줄이거나 오픈채팅으로 보내 주세요.`; throw e; }
  d.no = await submit(d, files, progress);
  for (const k of Object.keys(FD.FILES)) delete FD.FILES[k];
  fetch("https://ntfy.sh/", {method: "POST", body: JSON.stringify({topic: NTFY_TOPIC, title: `FORMDOT 새 ${d.type === "file" ? "주문" : "의뢰"} ${fullCode(d.no, d.lkCode)}`,
    message: [d.typeLabel, d.total, d.student ? "🎓 학생 할인" : ""].filter(Boolean).join(" · "), tags: ["bell"], priority: 4, click: SITE_URL + "#admin"})}).catch(() => {});
  const o = {no: d.no, code: fullCode(d.no, d.lkCode), service: st.svc, title: d.name, status: "new", lkCode: d.lkCode, quote: {kind: st.quote.kind, total: st.quote.total ?? null},
    totalText: d.total, createdAt: Date.now(), updatedAt: Date.now(), customer: {name: "", phone: ""}, log: []};
  FD.store.put(o);       // 이 기기에만 남기는 사본 (완료 화면용, 비밀번호는 저장 안 함)
  return o;
};

/* ---------- 완료 화면 ---------- */
FD.doneHTML = o => { const code = o.code || fullCode(o.no, o.lkCode), req = o.service !== "print", review = o.quote.kind === "review";
  return `<div class="fd-done">
  <div class="fd-done-ic">${FD.icon("check")}</div>
  <h2>${review ? "접수됐어요. 확인 후 금액을 알려 드릴게요." : req ? "의뢰가 접수됐어요" : "주문이 접수됐어요"}</h2>
  <div class="lv-codes"><div><small>주문 코드</small><b>${esc(code)}</b></div>
    <div class="pay"><small>${review ? "결제 금액" : req ? "지금 결제 (디자인 기본비)" : "스마트스토어 결제 금액"}</small><b>${review ? "확인 후 안내" : esc(won(o.quote.total || 0))}</b></div></div>
  <button class="fd-btn" type="button" onclick="FD.copy('FORMDOT 주문 코드 ${esc(code)}')">코드 복사</button>
  <p class="lv-note">결제할 때 옵션에 이 코드를 적어요. 진행 상황은 <b>이 코드 + 방금 정한 비밀번호 4자리</b>로 '주문 조회'에서 봐요. 문자는 보내지 않으니 꼭 캡처하거나 복사해 두세요.</p>
  ${FD.settings.smartstoreUrl && !review ? `<a class="fd-btn primary" href="${esc(FD.settings.smartstoreUrl)}" target="_blank" rel="noopener" style="margin-top:10px">스마트스토어에서 결제하기 →</a><p class="lv-note">수량 = 금액 ÷ 100 (예: ${won(o.quote.total || 0)} → ${Math.round((o.quote.total || 0) / 100)}개)</p>` : ""}
  <ol class="fd-next">${review ? `<li>판매자가 내용을 확인해요</li><li>확정 금액이 <b>'주문 조회'</b> 화면에 나와요 — 가끔 들어와 확인해 주세요</li><li>스마트스토어에서 결제하면 제작을 시작해요 — 옵션에 코드 <b>${esc(code)}</b></li>`
    : req
    ? `<li>스마트스토어에서 <b>디자인 기본비 ${esc(won(o.quote.total || 0))}</b>을 결제해요 — 옵션에 코드 <b>${esc(code)}</b></li>
       <li>디자인을 시작해요. 작업 시간이 기본 1시간을 넘으면 <b>추가 비용</b>이 '주문 조회' 화면에 나오고, 결제하면 마무리해요</li>
       <li>완성된 3D 파일을 받는 방법은 '주문 조회' 화면에 안내해 드려요</li>
       <li>출력이 필요하면 받은 파일로 홈에서 <b>'3D 파일이 있어요'</b> 또는 <b>⚡ 10초 주문</b>으로 출력을 주문해요</li>`
    : `<li>스마트스토어에서 수량 <b>${Math.round((o.quote.total || 0) / 100)}개</b>(금액 ÷ 100)로 결제하고 <b>옵션</b>에 코드 <b>${esc(code)}</b>를 적어 주세요</li><li>결제가 확인되면 제작을 시작해요</li><li>완료되면 발송하고 '주문 조회'가 <b>제작완료</b>로 바뀌어요</li>`}</ol>
  <div class="fd-done-sum">${esc(o.title || "")} · ${esc(o.totalText || "")}</div></div>`; };

/* ---------- 주문 조회 (주문 코드 + 비밀번호 4자리 · 예전 주문은 휴대폰 번호) ---------- */
const ST = [["new", "스마트스토어 결제 대기중", "스마트스토어에서 결제해 주세요. 옵션에 주문 코드를 적어 주시면 바로 확인해요."],
  ["checked", "결제완료 · 요구사항 확인중", "결제가 확인됐어요. 요청하신 내용을 꼼꼼히 확인하고 있어요."],
  ["making", "제작중", "지금 열심히 만들고 있어요."], ["done", "제작완료", "제작이 완료됐어요! 네이버쇼핑에서 배송 현황을 확인해 주세요. 출력 불량·배송 파손은 받은 날부터 7일 안에 사진과 함께 알려 주시면 1회 무료로 다시 만들어 드려요."]];
const linkify = s => esc(s).replace(/https:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`).replace(/\n/g, "<br>");
FD.mountLookup = el => {
  el.innerHTML = `<form class="fd-lk" novalidate>
    <div class="fd-field"><label class="fd-label" for="lkCd">주문 코드</label><input class="fd-in" id="lkCd" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="예: 4821-KTP" style="text-transform:uppercase;letter-spacing:.1em"></div>
    <div class="fd-field"><label class="fd-label" for="lkPh">비밀번호 4자리</label><input class="fd-in" id="lkPh" type="text" inputmode="numeric" autocomplete="off" maxlength="13" placeholder="주문할 때 정한 숫자"><div class="fd-help" style="margin-top:6px">휴대폰 번호로 접수한 예전 주문은 휴대폰 번호를 넣어 주세요.</div></div>
    <button class="fd-btn primary" type="submit">조회하기</button><div class="fd-err" role="alert" hidden></div></form><div class="fd-lk-result"></div>`;
  const f = el.querySelector("form"), er = el.querySelector(".fd-err"), res = el.querySelector(".fd-lk-result"), btn = f.querySelector("button");
  const err = m => { er.textContent = m; er.hidden = !m; };
  f.onsubmit = async e => {
    e.preventDefault(); err(""); res.innerHTML = "";
    const [no, cd] = splitCode(el.querySelector("#lkCd").value), ph = el.querySelector("#lkPh").value;
    if (!/^\d{4}$/.test(no) || cd.length < 3 || normContact(ph).length < 4) return err("주문 코드(예: 4821-KTP)와 비밀번호 4자리를 넣어 주세요.");
    btn.disabled = true; btn.textContent = "조회하는 중…";
    try{
      const {db, D} = await timeout(fb(), 8000);
      const v = (await timeout(D.get(D.ref(db, "lookup/" + await lookupKey(no, ph, cd))), 8000)).val();
      if (!v) return err("주문을 찾을 수 없어요. 주문 코드와 비밀번호를 다시 확인해 주세요. 잊어버렸다면 문의로 알려 주세요.");
      const idx = Math.max(0, ST.findIndex(s => s[0] === v.status)), when = v.updatedAt || v.createdAt;
      const wait = idx === 0 && !v.due && /확인 후 안내/.test(v.total || ""), due = +v.due || (idx === 0 && !wait ? wonNum(v.total) : 0), store = FD.settings.smartstoreUrl;
      const payBox = due ? `<div class="lk-pay"><small>지금 결제할 금액</small><b>${won(due)}</b><p>스마트스토어에서 수량 <b>${Math.ceil(due / 100)}개</b>(금액 ÷ 100)로 결제하고, 옵션에 <b>${esc(fullCode(no, cd))}</b>를 적어 주세요.</p>${store ? `<a class="fd-btn primary" href="${esc(store)}" target="_blank" rel="noopener">스마트스토어에서 결제하기 →</a>` : ""}</div>` : "";
      const note = v.note ? `<div class="lk-note"><small>판매자 안내${v.noteAt ? " · " + new Date(v.noteAt).toLocaleDateString("ko-KR", {month: "long", day: "numeric"}) : ""}</small><p>${linkify(v.note)}</p></div>` : "";
      res.innerHTML = `<div class="fd-status"><div class="fd-st-head"><span class="fd-st-no">${esc(fullCode(no, cd))}</span><span class="fd-badge">${esc(v.type || "")}</span></div>
        <ol class="fd-steps" style="margin-top:14px">${ST.map((s, i) => `<li class="${i < idx ? "past" : i === idx ? "now" : ""}"><i></i><span>${s[1]}</span></li>`).join("")}</ol>
        <p class="fd-st-desc">${wait ? "판매자가 내용을 확인하고 있어요. 금액이 정해지면 이 화면에 나와요. 아직 결제하지 않아도 돼요." : ST[idx][2]}</p>${payBox}${note}<div class="fd-st-meta">${v.total ? esc(v.total) + " · " : ""}${when ? "최근 변경 " + new Date(when).toLocaleString("ko-KR", {month: "long", day: "numeric", hour: "2-digit", minute: "2-digit"}) : ""}</div>
        <div style="margin-top:12px">${FD.kakao("문의하기")}</div></div>`;
    }catch(e2){ console.error(e2); err("지금은 조회할 수 없어요. 잠시 후 다시 시도해 주세요."); }
    finally{ btn.disabled = false; btn.textContent = "조회하기"; }
  };
};

/* ---------- 화면 보강: 관리자 메뉴 대신 카카오 문의, 이 기기 주문 카드, 조회 자동 채움 ---------- */
const PREFILL = "fd_lk_prefill";
const ss = {get(){ try{ return JSON.parse(sessionStorage.getItem(PREFILL) || "null"); }catch(e){ return null; } }, set(v){ try{ sessionStorage.setItem(PREFILL, JSON.stringify(v)); }catch(e){} }};
FD.afterRoute = name => {
  const adm = document.querySelector('.top .r a[href="#/admin"]');
  if (adm){ adm.href = KAKAO; adm.target = "_blank"; adm.rel = "noopener"; adm.className = "kk"; adm.innerHTML = FD.icon("chat") + "문의"; }
  if (name === ""){
    const mine = FD.store.mine().slice(0, 3), hello = document.querySelector(".hello");
    if (mine.length && hello) hello.insertAdjacentHTML("afterend", `<section class="mine" aria-label="이 기기에서 한 주문"><div class="mine-h"><b>이 기기에서 한 주문</b><small>주문 코드를 여기서 다시 볼 수 있어요</small></div>
      ${mine.map(o => `<div class="mine-i"><div><b>${esc(o.code || fullCode(o.no, o.lkCode))}</b> <span>${esc(o.title || "")}</span><small>${new Date(o.createdAt).toLocaleDateString("ko-KR", {month: "long", day: "numeric"})} · ${esc(o.totalText || "")}</small></div>
        <button class="fd-btn sm" data-lk="${esc(o.code || fullCode(o.no, o.lkCode))}">진행 상황</button></div>`).join("")}</section>`);
  }
  if (name === "done"){ const no = location.hash.split("/")[2], o = FD.store.get(no); if (o) ss.set({code: o.code || fullCode(o.no, o.lkCode)}); }
  if (name === "lookup"){ const v = ss.get(); const c = document.getElementById("lkCd"); if (v && c && !c.value){ c.value = v.code || ""; (document.getElementById("lkPh") || {}).focus?.(); } }
};
document.addEventListener("click", e => { const b = e.target.closest("[data-lk]"); if (!b) return; ss.set({code: b.dataset.lk}); location.hash = "#/lookup"; });
// 관리자 들어가기: 첫 화면 '내 주문 조회' 버튼을 3초 꾹 누르기
{
  let timer = null, fired = false, target = null;
  const isAdminKey = el => el && el.matches('a[href="#/lookup"]') && el.textContent.includes("내 주문 조회");
  document.addEventListener("pointerdown", e => {
    const el = e.target.closest("a"); if (!isAdminKey(el)) return;
    fired = false; target = el; clearTimeout(timer);
    timer = setTimeout(() => { fired = true; navigator.vibrate?.(30); location.hash = "#/admin"; }, 3000);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev => document.addEventListener(ev, () => clearTimeout(timer), true));
  document.addEventListener("click", e => { if (fired && e.target.closest("a") === target){ e.preventDefault(); fired = false; } }, true);
  document.addEventListener("contextmenu", e => { if (isAdminKey(e.target.closest("a"))) e.preventDefault(); });
}
// 비밀번호 칸은 숫자만 · 조회 칸에 예전 휴대폰 번호를 넣으면 자동 하이픈 (010-1234-5678)
document.addEventListener("input", e => {
  const t = e.target;
  if (t.classList.contains("fd-pin")){ const v = t.value.replace(/\D/g, "").slice(0, 4); if (v !== t.value) t.value = v; return; }
  if (t.id !== "lkPh") return;
  const d = t.value.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 4){ if (d !== t.value) t.value = d; return; }
  const f = d.length < 4 ? d : d.length < 8 ? `${d.slice(0, 3)}-${d.slice(3)}` : d.length < 11 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  if (f !== t.value) t.value = f;
});

/* =====================================================================
   관리자 (Firebase 인증: 관리자 계정만 주문을 읽고 바꿀 수 있어요)
   ===================================================================== */
const STATUS = [["new","💳 스마트스토어 결제 대기중"],["checked","✅ 결제완료 · 요구사항 확인중"],["making","🖨 제작중"],["done","📦 제작완료"]];
const stLabel = s => (STATUS.find(x => x[0] === s) || STATUS[0])[1];
const TYPE_LABEL = {file: "📦 3D 파일", sketch: "✏️ 손그림", idea: "💡 아이디어", modify: "🔧 모델 수정", pro: "📐 전문 모델링", group: "👥 단체 제작"};
const valsOf = x => x ? (Array.isArray(x) ? x : Object.values(x)) : [];
const rowsOf = o => valsOf(o.sections).flatMap(s => valsOf(s.rows));
const wonNum = s => +(String(s || "").match(/[\d,]+(?=원)/g) || ["0"]).slice(-1)[0].replace(/,/g, "");
const codeOf = o => fullCode(o.no, o.lkCode);
const fmtDate = t => t ? new Date(t).toLocaleString("ko-KR", {month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"}) : "";
const kb = b => b > 1048576 ? (b / 1048576).toFixed(1) + "MB" : Math.ceil((b || 0) / 1024) + "KB";
const matLabel = k => { const it = FD.OPT_BY_ID.mat.list.find(x => x[0] === k); return it ? it[1] : k; };
const matKeyOf = o => o.mat || (() => { const row = rowsOf(o).find(r => r.k === "재료"); const it = row && FD.OPT_BY_ID.mat.list.find(x => x[1] === String(row.v).trim()); return it ? it[0] : "PLA"; })();
const phoneOf = o => String(o.contact || (rowsOf(o).find(r => r.k === "연락처") || {}).v || "").replace(/[^\d+]/g, "");
const attachmentsOf = o => o.attachments ? valsOf(o.attachments) : (o.type || "file") !== "file" && !o.chunks ? [] : [{name: o.name, start: 0, count: o.chunks || 1, gz: true, bytes: o.fileBytes || 0, kind: "model"}];
function costParts(mat, g, m){
  const S = FD.settings, perG = (S.filament[mat] || 18000) / 1000;
  const material = perG * g, machine = S.perMin * m, base = S.base, cost = material + machine + base;
  return {material, machine, base, cost, perG};
}
function costHtml(mat, g, m, paid, design){
  const c = costParts(mat, g, m), profit = paid - c.cost;
  const r = (k, v, cls = "") => `<div class="${cls}"><span>${k}</span><b>${won(v)}</b></div>`;
  return `<details class="ad-box"><summary>💰 원가 · 남는 돈 <b class="${profit < 0 ? "neg" : "pos"}">${profit < 0 ? "−" : "+"}${won(Math.abs(profit))}</b></summary><div class="ad-cost">
    ${r(`재료비 (${esc(matLabel(mat))} ${(+g).toFixed(1)}g × ${c.perG.toFixed(1)}원)`, c.material)}${r(`기계 사용료 (${Math.round(m)}분 × ${FD.settings.perMin}원)`, c.machine)}${r("기본비 (준비·포장)", c.base)}
    ${r("출력 원가 합계", c.cost, "sum")}${design ? r("디자인비 (작업 시간 몫)", design) : ""}${r("손님이 내는 금액", paid, "sum")}${r("남는 돈 (받는 금액 − 출력 원가)", profit, "sum " + (profit < 0 ? "neg" : "pos"))}</div>
    <p class="ad-note">출력 원가 = 가격식에서 마진(×${FD.settings.margin})을 곱하기 전 금액.${design ? " 디자인비는 사장님 작업 시간 값이라 원가에 넣지 않았어요." : ""}</p></details>`;
}
const SMS_TPL = [
  ["got", "접수 확인", o => `[FORMDOT] 주문 코드 ${codeOf(o)} 접수됐어요.\n진행 상황: ${SITE_URL} → 주문 조회 (주문 코드 + 휴대폰 번호)`],
  ["pay", "결제 안내", o => { const t0 = o.quote ? o.quote.total : o.total, n0 = Math.ceil(wonNum(t0) / 100), t = n0 ? t0 : "○○원", n = n0 || "○○"; return `[FORMDOT] ${codeOf(o)} 금액은 ${t}이에요. 스마트스토어 맞춤제작 결제 상품에서 수량 ${n}개(금액÷100)로 결제하고, 옵션에 주문 코드 ${codeOf(o)}를 적어 주세요.${FD.settings.smartstoreUrl ? "\n" + FD.settings.smartstoreUrl : ""}`; }],
  ["extra", "추가 비용 (의뢰)", o => `[FORMDOT] ${codeOf(o)} 디자인 작업이 길어져 추가 비용 ${o.quote ? o.quote.total : "○○원"}이 생겼어요. 스마트스토어에서 결제할 때 옵션에 ${codeOf(o)}-추가 라고 적어 주세요.`],
  ["file", "파일 전달 (의뢰)", o => `[FORMDOT] ${codeOf(o)} 완성된 3D 파일을 보내 드렸어요. 출력이 필요하면 ${SITE_URL} 에서 '3D 파일이 있어요' 또는 '10초 주문'으로 이 파일을 올려 주문해 주세요.`],
  ["making", "제작 시작", o => `[FORMDOT] ${codeOf(o)} 제작을 시작했어요. 완성되면 다시 알려 드릴게요.`],
  ["done", "제작 완료", o => `[FORMDOT] ${codeOf(o)} 제작이 끝나 발송했어요. 네이버쇼핑에서 배송 현황을 확인해 주세요. 감사합니다!`],
  ["code", "주문 코드 다시", o => `[FORMDOT] 주문 코드는 ${codeOf(o)}예요. ${SITE_URL} → 주문 조회 (코드 + 휴대폰 번호)`]
];
const smsHref = (ph, body) => `sms:${ph}${/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? "&" : "?"}body=${encodeURIComponent(body)}`;
function smsHtml(o){
  const ph = phoneOf(o); if (!/^01\d{8,9}$/.test(ph)) return "";
  const def = {new: "got", checked: "pay", making: "making", done: "done"}[o.status || "new"] || "got";
  const body = SMS_TPL.find(x => x[0] === def)[2](o);
  return `<details class="ad-box sms" data-no="${esc(o.no)}"><summary>💬 문자 보내기 <span class="ad-note">${esc(ph.replace(/(\d{3})(\d{3,4})(\d{4})/, "$1-$2-$3"))}</span></summary>
    <div class="ad-tpl">${SMS_TPL.map(([k, t]) => `<button type="button" data-tpl="${k}" class="${k === def ? "on" : ""}">${t}</button>`).join("")}</div>
    <textarea class="fd-in sms-body" rows="3" aria-label="문자 내용">${esc(body)}</textarea>
    <div class="ad-row"><a class="fd-btn primary sm sms-go" href="${esc(smsHref(ph, body))}">문자 앱 열기</a><button type="button" class="fd-btn sm" data-act="smsCopy">내용 복사</button></div>
    <p class="ad-note">휴대폰에서 누르면 문자 앱이 이 내용으로 열려요. 보내기만 누르면 돼요. (사장님 번호로 발송 · 무료)</p></details>`;
}
// 손님 연락처가 없으므로, 안내는 손님의 '주문 조회' 화면에 올려요
const NOTE_TPL = [
  ["확인 요청", o => `확인할 내용이 있어요. 주문 코드 ${codeOf(o)}와 함께 문의로 알려 주세요: `],
  ["추가 비용", () => "디자인 작업이 길어져 추가 비용이 생겼어요. 위 금액을 결제해 주시면 마무리할게요."],
  ["파일 전달", () => `3D 파일이 완성됐어요. 아래 링크에서 받아 주세요. 출력이 필요하면 첫 화면의 '⚡ 10초 주문'에 이 파일을 올려 주세요.\n(파일 링크)`],
  ["일정 안내", () => "제작이 조금 늦어지고 있어요. ○월 ○일까지 보내 드릴게요."]
];
function noteHtml(o){
  if (!o.lk) return "";
  const no = esc(o.no);
  return `<details class="ad-box note" data-no="${no}"${/확인 후 안내/.test(o.total || "") && !o.quote ? " open" : ""}><summary>📢 손님 조회 화면에 안내 올리기${o.due || o.note ? ' <span class="ad-note">올린 안내 있음</span>' : ""}</summary>
    <label class="ad-lb">지금 결제할 금액 (원)<input class="fd-in" type="number" inputmode="numeric" min="0" step="100" data-n="due" value="${esc(o.due || "")}" placeholder="없으면 비워 두기"></label>
    <div class="ad-tpl">${NOTE_TPL.map(([t], i) => `<button type="button" data-ntpl="${i}">${t}</button>`).join("")}</div>
    <textarea class="fd-in" rows="3" maxlength="1000" data-n="note" placeholder="손님에게 보일 안내" aria-label="손님에게 보일 안내">${esc(o.note || "")}</textarea>
    <div class="ad-row"><button type="button" class="fd-btn primary sm" data-act="note" data-no="${no}">조회 화면에 올리기</button></div>
    <p class="ad-note">손님에게 알림은 가지 않아요. 손님이 주문 조회를 열면 보여요. 비우고 올리면 지워지고, 결제할 금액은 주문 단계를 바꾸면 사라져요. 급하면 스마트스토어 주문의 톡톡으로 알려 주세요.</p></details>`;
}
// 이미 낸 디자인 기본비를 빼고 지금 더 낼 돈
const dueAfterQuote = (o, total) => Math.max(0, wonNum(total) - ((o.status || "new") === "new" ? 0 : /^디자인 기본비/.test(o.total || "") ? wonNum(o.total) : o.quote ? wonNum(o.quote.total) : 0));
function calcHtml(o){
  const q = o.quote || {}, no = esc(o.no);
  return `<details class="ad-box"${q.total ? "" : " open"}><summary>🧮 견적 계산기 <span class="ad-note">실제 디자인 시간과 출력 결과를 넣으면 최종 금액</span></summary>
    <div class="ad-calc" data-no="${no}">
      <label>디자인 시간 (분)<input class="fd-in" type="number" min="0" step="5" data-c="dmin" value="${q.dmin ?? FD.settings.baseMin}"></label>
      <label>출력 무게 (g, 전체)<input class="fd-in" type="number" min="0" step="0.1" data-c="g" value="${q.g ?? ""}"></label>
      <label>출력 시간 (분, 전체)<input class="fd-in" type="number" min="0" step="1" data-c="m" value="${q.m ?? ""}"></label>
      <label>재료<select class="fd-in" data-c="mat">${FD.MATS.map(m => `<option value="${m.v}"${(q.mat || "PLA") === m.v ? " selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label>
      <label class="chk"><input type="checkbox" data-c="stu"${(q.stu ?? o.student) ? " checked" : ""}> 학생 할인 ${Math.round(FD.settings.studentRate * 100)}%</label>
    </div><div class="ad-out" id="calc-${no}"></div>
    <div class="ad-row"><button class="fd-btn primary sm" data-act="quote" data-no="${no}">이 견적 저장</button><button class="fd-btn sm" data-act="quoteCopy" data-no="${no}">안내 문구 복사</button></div></details>`;
}
function priceGuideHtml(open){
  const S = FD.settings, pla = S.filament.PLA || 18000, ex = (pla / 1000 * 4.7 + S.perMin * 17 + S.base) * S.margin;
  return `<details class="ad-box"${open ? " open" : ""}><summary>💡 가격 계산 방법</summary><div class="ad-guide">
    <h4>📦 3D 파일 출력 (자동)</h4><p class="ad-f">출력비 = (재료비 + 기계 사용료 + 기본비) × ${S.margin} → 100원 단위 올림</p>
    <ul><li><b>재료비</b> = 필라멘트 1kg 가격 ÷ 1000 × 예상 무게(g) — PLA ${won(pla)}/kg이면 1g ${(pla / 1000).toFixed(1)}원</li>
      <li><b>기계 사용료</b> = 예상 출력 시간(분) × ${S.perMin}원</li><li><b>기본비</b> = ${won(S.base)} (준비·포장)</li>
      <li><b>× ${S.margin}</b> = 마진. 이걸 곱하기 전 금액이 '출력 원가'예요</li>
      <li>무게·시간은 파일 모양과 재료·튼튼함·품질·서포트 설정으로 계산해요. 슬라이싱한 파일이면 파일 속 값을 그대로 써요</li></ul>
    <p class="ad-note">예) 30×30×25mm PLA, 4.7g·17분 → <b>${won(FD.c100(ex))}</b></p>
    <h4>✏️ 의뢰 출력</h4><ul><li>손님은 먼저 <b>디자인 기본비</b>만 결제: 손그림 ${won(S.design.sketch)} · 아이디어 ${won(S.design.idea)} · 모델 수정 ${won(S.design.modify)} · 전문 모델링 ${won(S.design.pro)}</li>
      <li>기본 ${S.baseMin}분 포함, 넘으면 <b>${S.stepMin}분마다 ${won(S.stepFee)}</b> 추가 → 디자인 후 '견적 계산기'에 실제 시간을 넣고 저장하면 추가 비용이 손님 조회 화면에 나와요</li>
      <li>완성 파일을 보내면 손님이 그 파일로 '3D 파일이 있어요'에서 출력 주문 → 출력비는 위 자동 계산</li></ul>
    <h4>🎓 학생 할인</h4><p>모든 금액에서 ${Math.round(S.studentRate * 100)}% 할인. 학생증 5초 이상 영상으로 확인해요 (이름·얼굴은 가리고 찍도록 안내).</p></div></details>`;
}
const EST_ITEMS = [["simple", "난이도: 단순"], ["normal", "난이도: 보통"], ["complex", "난이도: 복잡"], ["screw", "기능: 나사·볼트 구멍"], ["fit", "기능: 끼움·맞물림"], ["hinge", "기능: 힌지·움직이는 부분"],
  ["text", "기능: 글자·로고 각인"], ["multi", "기능: 여러 부품 조립"], ["exact", "기능: 치수 정확히"], ["part", "전문 모델링: 부품 1개 늘 때마다"], ["scale", "모델 수정: 크기 조정만"], ["hole", "모델 수정: 구멍·부분 추가/삭제"], ["shape", "모델 수정: 형태 일부 변경"]];
const estNow = k => k === "part" ? (FD.PART_MIN ?? 30) : (FD.COMPLEXITY.find(c => c[0] === k) || [])[3] ?? (FD.FEATURES.find(f => f[0] === k) || [])[2] ?? (FD.MOD_SCOPE.find(m => m[0] === k) || [])[2];

let admin = {user: null, orders: {}, unsub: null, tab: "orders", filt: {q: "", type: "all", st: "all"}, el: null};
FD.mountAdmin = async el => {
  admin.el = el;
  el.innerHTML = `<p class="ad-note" style="text-align:center;padding:40px 0">관리자 화면을 여는 중…</p>`;
  try{
    const {auth, U} = await timeout(fb(), 8000);
    U.onAuthStateChanged(auth, u => { admin.user = u && u.email === ADMIN_EMAIL ? u : null; if (location.hash.startsWith("#/admin")) drawAdmin(); });
  }catch(e){ el.innerHTML = `<p class="fd-err">서버에 연결하지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.</p>`; }
};
function drawAdmin(){
  const el = admin.el; if (!el || !document.body.contains(el)) return;
  if (!admin.user){
    el.innerHTML = `<div class="ad-pin"><h2>관리자 비밀번호</h2><div class="ad-dots" id="adDots"><i></i><i></i><i></i><i></i></div><p class="fd-err" id="adMsg" role="alert"></p>
      <div class="ad-keys">${[1,2,3,4,5,6,7,8,9].map(n => `<button type="button" data-k="${n}">${n}</button>`).join("")}<button type="button" data-k="close" class="sm">닫기</button><button type="button" data-k="0">0</button><button type="button" data-k="back" class="sm">←</button></div></div>`;
    let pin = "", busy = false;
    const dots = () => [...el.querySelectorAll("#adDots i")].forEach((d, i) => d.classList.toggle("on", i < pin.length));
    const key = async k => {
      if (busy) return;
      if (k === "close"){ location.hash = "#/"; return; }
      if (k === "back"){ pin = pin.slice(0, -1); return dots(); }
      if (!/^\d$/.test(k) || pin.length >= 4) return;
      pin += k; dots(); el.querySelector("#adMsg").textContent = "";
      if (pin.length < 4) return;
      busy = true; el.querySelector("#adMsg").textContent = "확인 중…";
      try{ const {auth, U} = await fb(); await U.signInWithEmailAndPassword(auth, ADMIN_EMAIL, pin + ADMIN_PW_SUFFIX); }
      catch(e){ el.querySelector("#adMsg").textContent = e.code === "auth/too-many-requests" ? "시도가 너무 많아요. 잠시 후 다시 해 주세요." : "비밀번호가 틀렸어요."; pin = ""; dots(); }
      busy = false;
    };
    el.querySelector(".ad-keys").onclick = e => { const b = e.target.closest("button"); if (b) key(b.dataset.k); };
    el.onkeydown = null;
    document.onkeydown = e => { if (!location.hash.startsWith("#/admin") || admin.user) return; if (/^\d$/.test(e.key)) key(e.key); else if (e.key === "Backspace") key("back"); };
    return;
  }
  if (!admin.unsub) subscribeOrders();
  el.innerHTML = `<div class="ad"><div class="ad-top"><h1>관리자</h1><button class="fd-btn ghost sm" id="adOut">로그아웃</button></div>
    <nav class="ad-tabs">${[["orders","📋 주문 관리"],["settings","💰 가격 설정"]].map(([k, t]) => `<button data-tab="${k}" class="${admin.tab === k ? "on" : ""}">${t}</button>`).join("")}</nav>
    <div id="adBody"></div></div>`;
  el.querySelector("#adOut").onclick = async () => { const {auth, U} = await fb(); if (admin.unsub){ admin.unsub(); admin.unsub = null; } admin.orders = {}; await U.signOut(auth); location.hash = "#/"; };
  el.querySelector(".ad-tabs").onclick = e => { const b = e.target.closest("[data-tab]"); if (b){ admin.tab = b.dataset.tab; drawAdmin(); } };
  admin.tab === "orders" ? drawOrders() : drawSettings();
}
async function subscribeOrders(){
  const {db, D} = await fb();
  admin.unsub = D.onValue(D.ref(db, "orders"), snap => { admin.orders = snap.val() || {}; if (admin.tab === "orders" && document.getElementById("adList")) drawList(); },
    err => { const b = document.getElementById("adList"); if (b) b.innerHTML = `<p class="fd-err">주문을 불러오지 못했어요: ${esc(err.code || err.message)}</p>`; });
}
function drawOrders(){
  const f = admin.filt;
  document.getElementById("adBody").innerHTML = `<div class="ad-kpis" id="adSum"></div>${priceGuideHtml(false)}
    <div class="ad-tools"><input class="fd-in" type="search" id="adQ" placeholder="주문 코드·내용 검색" value="${esc(f.q)}">
      <select class="fd-in" id="adType"><option value="all">모든 종류</option>${Object.entries(TYPE_LABEL).map(([k, t]) => `<option value="${k}"${f.type === k ? " selected" : ""}>${t}</option>`).join("")}</select></div>
    <div class="ad-seg" id="adSt">${[["all","전체"],["open","결제 대기·확인중"],["making","제작중"],["done","제작완료"],["test","테스트"]].map(([k, t]) => `<button data-v="${k}" class="${f.st === k ? "on" : ""}">${t}</button>`).join("")}</div>
    <p class="ad-note" id="adCount"></p><div id="adList"><p class="ad-note">불러오는 중…</p></div>`;
  document.getElementById("adQ").oninput = e => { f.q = e.target.value; drawList(); };
  document.getElementById("adType").onchange = e => { f.type = e.target.value; drawList(); };
  document.getElementById("adSt").onclick = e => { const b = e.target.closest("[data-v]"); if (!b) return; f.st = b.dataset.v; document.querySelectorAll("#adSt button").forEach(x => x.classList.toggle("on", x === b)); drawList(); };
  drawList();
}
function drawList(){
  const all = Object.values(admin.orders).filter(o => o && o.no).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)), f = admin.filt;
  const real = all.filter(o => !o.test), now = new Date();
  const month = real.filter(o => { const d = new Date(o.createdAt || 0); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); });
  const money = month.reduce((a, o) => a + (o.quote ? wonNum(o.quote.total) : o.type === "file" ? wonNum(o.total) : 0), 0);
  const tile = (n, l) => `<div class="ad-kpi"><small>${l}</small><b>${n}</b></div>`;
  document.getElementById("adSum").innerHTML = tile(real.filter(o => ["new","checked"].includes(o.status || "new")).length + "건", "결제 대기·확인중")
    + tile(real.filter(o => o.status === "making").length + "건", "제작중") + tile(month.length + "건", `${now.getMonth() + 1}월 주문`) + tile(won(money), `${now.getMonth() + 1}월 금액`);
  const q = f.q.trim().toLowerCase();
  const list = all.filter(o => {
    const st = o.status || "new";
    if (f.type !== "all" && (o.type || "file") !== f.type) return false;
    if (f.st === "open" && !["new","checked"].includes(st)) return false;
    if (["making","done"].includes(f.st) && st !== f.st) return false;
    if (f.st === "test" && !o.test) return false;
    if (q && ![codeOf(o), o.name, o.contact, ...rowsOf(o).map(r => r.v)].join(" ").toLowerCase().includes(q)) return false;
    return true;
  });
  document.getElementById("adCount").textContent = `전체 ${all.length}건 중 ${list.length}건`;
  document.getElementById("adList").innerHTML = list.length ? list.map(cardHtml).join("") : `<p class="ad-note" style="text-align:center;padding:24px 0">${all.length ? "조건에 맞는 주문이 없어요." : "아직 들어온 주문이 없어요."}</p>`;
  list.filter(o => (o.type || "file") !== "file").forEach(o => calcCompute(o.no));
}
function cardHtml(o){
  const st = o.status || "new", type = o.type || "file", no = esc(o.no);
  const hide = ["연락처", "이름", "개인정보 수집·이용"];
  const body = valsOf(o.sections).map(s => `<div class="ad-sec"><b>${esc(s.t)}</b>${valsOf(s.rows).filter(r => !hide.includes(r.k)).map(r => `<div><span>${esc(r.k)}</span> ${esc(r.v)}</div>`).join("")}</div>`).join("");
  const who = rowsOf(o).filter(r => r.k === "이름" || r.k === "연락처").map(r => `${esc(r.k)}: <b>${esc(r.v)}</b>`).join(" · ") || (o.contact ? `연락처: <b>${esc(o.contact)}</b>` : "");
  const atts = attachmentsOf(o);
  return `<div class="ad-card${st === "done" ? " done" : ""}">
    <div class="ad-head"><span class="ad-code">${esc(codeOf(o))}</span><span class="fd-badge">${TYPE_LABEL[type] || esc(type)}</span>${o.student ? '<span class="fd-badge warn">🎓 학생</span>' : ""}${o.test ? '<span class="fd-badge">테스트</span>' : ""}<span class="ad-date">${fmtDate(o.createdAt)}</span></div>
    <div class="ad-title">${esc(o.name || "")}</div>${who ? `<div class="ad-who">📞 ${who}</div>` : ""}
    <div class="ad-total">표시 금액 <b>${esc(o.total || "")}</b>${o.quote ? ` · 확정 <b>${esc(o.quote.total)}</b>` : ""}</div>
    ${o.printMin ? `<div class="ad-note">⏱ 예상 출력 ${FD.fmtMin(o.printMin)} · 예상 무게 ${o.weightG}g (관리자만 보여요)</div>` : ""}
    ${type === "file" && (o.weightG || o.printMin) ? costHtml(matKeyOf(o), o.weightG || 0, o.printMin || 0, wonNum(o.quote ? o.quote.total : o.total)) : ""}
    ${type !== "file" && o.quote && (o.quote.g || o.quote.m) ? costHtml(o.quote.mat || "PLA", o.quote.g || 0, o.quote.m || 0, wonNum(o.quote.total), o.quote.design) : ""}
    <details class="ad-box"><summary>📄 주문 내용</summary>${body}</details>
    ${atts.length ? `<div class="ad-files">${atts.map((a, i) => a.deleted ? `<button class="fd-btn sm" disabled>${esc(a.name)} (삭제됨)</button>` : `<button class="fd-btn sm" data-act="dl" data-i="${i}" data-no="${no}">⬇ ${a.kind === "student" ? "🎓 " : ""}${esc(a.name)} (${kb(a.bytes)})</button>`).join("")}</div>` : ""}
    ${type !== "file" ? calcHtml(o) : ""}
    ${noteHtml(o)}
    ${smsHtml(o)}
    <div class="ad-row"><select class="fd-in ad-status" data-no="${no}" aria-label="주문 단계">${STATUS.map(([v, l]) => `<option value="${v}"${v === st ? " selected" : ""}>${l}</option>`).join("")}</select>
      <button class="fd-btn sm danger" data-act="del" data-no="${no}">삭제</button></div></div>`;
}
function calcCompute(no){
  const box = document.querySelector(`.ad-calc[data-no="${no}"]`); if (!box) return null;
  const v = c => box.querySelector(`[data-c="${c}"]`), o = admin.orders[no], S = FD.settings;
  const dmin = Math.max(0, +v("dmin").value || 0), g = Math.max(0, +v("g").value || 0), m = Math.max(0, +v("m").value || 0), mat = v("mat").value, stu = v("stu").checked;
  const design = FD.designFee(o.type, dmin), print = (g || m) ? FD.c100(FD.printPrice(mat, g, m)) : 0, sub = design + print, final = FD.c100(stu ? sub * (1 - S.studentRate) : sub);
  const text = `디자인비 ${won(design)} (${dmin}분) + 출력비 ${won(print)} (${matLabel(mat)} ${g}g · ${m}분)` + (stu ? ` − 학생 할인 ${Math.round(S.studentRate * 100)}%` : "");
  const pc = (g || m) ? costParts(mat, g, m).cost : 0;
  document.getElementById("calc-" + no).innerHTML = `${esc(text)}<br><b class="ad-big">합계 ${won(final)}</b>` + (pc ? `<div class="ad-note">출력 원가 ${won(pc)} · 남는 돈 ${won(final - pc)}</div>` : "");
  return {dmin, g, m, mat, stu, design: Math.round(design), print: Math.round(print), total: won(final), text};
}
async function loadAttachment(no, a){
  const {db, D} = await fb(), parts = [];
  for (let k = a.start; k < a.start + a.count; k++) parts.push(fromB64((await D.get(D.ref(db, `files/${no}/${k}`))).val() || ""));
  const raw = new Blob(parts), blob = a.gz ? await new Response(raw.stream().pipeThrough(new DecompressionStream("gzip"))).blob() : raw;
  return a.mime ? new Blob([blob], {type: a.mime}) : blob;
}
document.addEventListener("input", e => {
  const g = e.target.closest(".ad-calc"); if (g) return calcCompute(g.dataset.no);
  const box = e.target.closest(".sms"); if (box && e.target.classList.contains("sms-body")) box.querySelector(".sms-go").href = smsHref(phoneOf(admin.orders[box.dataset.no]), e.target.value);
});
document.addEventListener("change", async e => {
  const g = e.target.closest(".ad-calc"); if (g) return calcCompute(g.dataset.no);
  if (!e.target.classList.contains("ad-status")) return;
  const no = e.target.dataset.no, o = admin.orders[no], v = e.target.value;
  try{ const {db, D} = await fb(); const up = {[`orders/${no}/status`]: v, [`orders/${no}/due`]: null}; if (o && o.lk){ up[`lookup/${o.lk}/due`] = null; up[`lookup/${o.lk}/status`] = v; up[`lookup/${o.lk}/updatedAt`] = D.serverTimestamp(); }
    await D.update(D.ref(db), up); FD.toast("단계를 바꿨어요: " + stLabel(v).replace(/^\S+ /, "")); }
  catch(err){ FD.toast("바꾸지 못했어요: " + (err.code || err.message)); }
});
document.addEventListener("click", async e => {
  const sm = e.target.closest(".sms");
  if (sm){ const o = admin.orders[sm.dataset.no], ta = sm.querySelector(".sms-body"), t = e.target.closest("[data-tpl]");
    if (t){ sm.querySelectorAll("[data-tpl]").forEach(x => x.classList.toggle("on", x === t)); ta.value = SMS_TPL.find(x => x[0] === t.dataset.tpl)[2](o); sm.querySelector(".sms-go").href = smsHref(phoneOf(o), ta.value); return; }
    if (e.target.closest('[data-act="smsCopy"]')) return FD.copy(ta.value); }
  const nt = e.target.closest("[data-ntpl]");
  if (nt){ const bx = nt.closest(".note"); bx.querySelector('[data-n="note"]').value = NOTE_TPL[+nt.dataset.ntpl][1](admin.orders[bx.dataset.no]); return; }
  const b = e.target.closest(".ad [data-act]"); if (!b) return;
  const no = b.dataset.no, o = admin.orders[no], act = b.dataset.act;
  try{
    const {db, D} = await fb();
    if (act === "dl"){ const a = attachmentsOf(o)[+b.dataset.i], label = b.textContent; b.disabled = true; b.textContent = "받는 중…";
      try{ const blob = await loadAttachment(no, a), url = URL.createObjectURL(blob), x = document.createElement("a"); x.href = url; x.download = `${no}_${a.name}`; x.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); }
      finally{ b.disabled = false; b.textContent = label; } }
    else if (act === "quote"){ const r = calcCompute(no); const due = dueAfterQuote(o, r.total) || null, up = {[`orders/${no}/quote`]: r, [`orders/${no}/due`]: due};
      if (o.lk) Object.assign(up, {[`lookup/${o.lk}/total`]: r.total, [`lookup/${o.lk}/due`]: due, [`lookup/${o.lk}/updatedAt`]: D.serverTimestamp()});
      await D.update(D.ref(db), up); FD.toast(`견적을 저장했어요${o.lk ? (due ? ` · 조회 화면에 결제할 금액 ${won(due)}` : " · 더 받을 금액 없음") : ""}`); }
    else if (act === "note"){ const bx = b.closest(".note"), due = Math.ceil(Math.max(0, +bx.querySelector('[data-n="due"]').value || 0) / 100) * 100 || null, note = bx.querySelector('[data-n="note"]').value.trim() || null;
      const up = {[`orders/${no}/due`]: due, [`orders/${no}/note`]: note, [`lookup/${o.lk}/due`]: due, [`lookup/${o.lk}/note`]: note, [`lookup/${o.lk}/noteAt`]: note ? D.serverTimestamp() : null, [`lookup/${o.lk}/updatedAt`]: D.serverTimestamp()};
      if (due && (o.status || "new") === "new"){ up[`orders/${no}/quote/total`] = won(due); up[`lookup/${o.lk}/total`] = won(due); }   // 결제 전이면 이 금액이 확정 금액
      await D.update(D.ref(db), up); FD.toast(due || note ? "조회 화면에 올렸어요" : "조회 화면에서 지웠어요"); }
    else if (act === "quoteCopy"){ const r = calcCompute(no); FD.copy(`[FORMDOT] ${codeOf(o)} 견적 안내\n${r.text}\n합계 ${r.total}\n스마트스토어에서 결제할 때 옵션에 주문 코드 ${codeOf(o)}를 적어 주세요.`); }
    else if (act === "del"){ if (b.dataset.sure !== "1"){ b.dataset.sure = "1"; b.textContent = "한 번 더 누르면 삭제"; setTimeout(() => { b.dataset.sure = ""; b.textContent = "삭제"; }, 4000); return; }
      await D.update(D.ref(db), {[`orders/${no}`]: null, [`files/${no}`]: null, [`orderNos/${no}`]: null, ...(o.lk ? {[`lookup/${o.lk}`]: null} : {})}); FD.toast("삭제했어요"); }
  }catch(err){ console.error(err); FD.toast("실패했어요: " + (err.code || err.message)); }
});
function drawSettings(){
  const S = FD.settings;
  const f = (id, label, val, unit, step = 1) => `<label class="ad-set"><span>${label}</span><input class="fd-in" type="number" id="${id}" value="${val}" step="${step}" min="0"><em>${unit}</em></label>`;
  document.getElementById("adBody").innerHTML = priceGuideHtml(true) + `
    <div class="ad-card"><h3>🧵 필라멘트 1kg 가격</h3><p class="ad-note">1g 재료비 = 이 가격 ÷ 1000</p>${FD.MATS.map(m => f("st-fil-" + m.v, m.name, S.filament[m.v], "원", 100)).join("")}</div>
    <div class="ad-card"><h3>🖨 출력비</h3><p class="ad-note">출력비 = (재료비 + 분당 기계비 × 출력 분 + 기본비) × 마진 배율</p>${f("st-perMin", "분당 기계비", S.perMin, "원", .1)}${f("st-base", "기본비 (주문 1건)", S.base, "원", 100)}${f("st-margin", "마진 배율", S.margin, "배", .05)}</div>
    <div class="ad-card"><h3>✏️ 의뢰 출력 — 디자인 기본비</h3><p class="ad-note">손님이 의뢰할 때 먼저 결제하는 금액이에요.</p>${f("st-sketch", "손그림·도면", S.design.sketch, "원", 500)}${f("st-idea", "아이디어", S.design.idea, "원", 500)}${f("st-modify", "기존 모델 수정", S.design.modify, "원", 500)}${f("st-pro", "전문 3D 모델링", S.design.pro, "원", 500)}
      ${f("st-baseMin", "기본에 포함된 시간", S.baseMin, "분", 10)}${f("st-stepMin", "초과 시 단위", S.stepMin, "분", 5)}${f("st-stepFee", "단위마다 추가 금액", S.stepFee, "원", 100)}</div>
    <div class="ad-card"><h3>⏱ 의뢰 예상 시간 기준</h3><p class="ad-note">손님 화면의 '예상 추가 비용'에 써요. 실제 청구는 작업 후 견적 계산기로 정해요.</p>${EST_ITEMS.map(([k, l]) => f("st-est-" + k, l, estNow(k), "분", 5)).join("")}</div>
    <div class="ad-card"><h3>🎓 학생 할인</h3>${f("st-stu", "할인율", Math.round(S.studentRate * 100), "%")}</div>
    <div class="ad-card"><h3>🔗 링크</h3><p class="ad-note">비워 두면 그 버튼은 손님 화면에 안 나와요.</p>
      <label class="ad-link">카카오톡 오픈채팅<input class="fd-in" id="st-kakao" type="url" value="${esc(S.kakaoUrl || "")}"></label>
      <label class="ad-link">네이버 톡톡 주소<input class="fd-in" id="st-talk" type="url" placeholder="https://talk.naver.com/..." value="${esc(S.talkUrl || "")}"></label>
      <label class="ad-link">스마트스토어 결제 상품 주소 (1개 = 100원)<input class="fd-in" id="st-store" type="url" placeholder="https://smartstore.naver.com/.../products/..." value="${esc(S.smartstoreUrl || "")}"></label></div>
    <div class="ad-save"><button class="fd-btn primary" id="stSave">저장하기</button><button class="fd-btn ghost" id="stReset">기본값으로</button><span class="ad-note" id="stMsg"></span></div>`;
  document.getElementById("stReset").onclick = () => {
    Object.assign(S, JSON.parse(JSON.stringify(DEFAULTS.S)));
    FD.COMPLEXITY.forEach((c, i) => c[3] = DEFAULTS.cx[i][3]); FD.FEATURES.forEach((x, i) => x[2] = DEFAULTS.ft[i][2]); FD.MOD_SCOPE.forEach((m, i) => m[2] = DEFAULTS.ms[i][2]); FD.PART_MIN = 30;
    drawSettings(); document.getElementById("stMsg").textContent = "기본값으로 바꿨어요. 저장을 눌러야 적용돼요.";
  };
  document.getElementById("stSave").onclick = async () => {
    const v = id => +document.getElementById(id).value;
    const s = {filament: Object.fromEntries(FD.MATS.map(m => [m.v, v("st-fil-" + m.v)])), print: {perMin: v("st-perMin"), base: v("st-base"), margin: v("st-margin")},
      design: {sketch: v("st-sketch"), idea: v("st-idea"), modify: v("st-modify"), pro: v("st-pro"), baseMin: v("st-baseMin"), stepMin: Math.max(1, v("st-stepMin")), stepFee: v("st-stepFee")},
      est: Object.fromEntries(EST_ITEMS.map(([k]) => [k, v("st-est-" + k)])), studentRate: Math.min(90, Math.max(0, v("st-stu"))) / 100,
      contact: {kakao: document.getElementById("st-kakao").value.trim(), talk: document.getElementById("st-talk").value.trim(), store: document.getElementById("st-store").value.trim()}};
    if (Object.values(s.contact).some(u => u && !/^https:\/\//.test(u))){ document.getElementById("stMsg").textContent = "링크는 https:// 로 시작해야 해요."; return; }
    const m = document.getElementById("stMsg"); m.textContent = "저장 중…";
    try{ const {db, D} = await fb(); await D.set(D.ref(db, "site/settings"), s); applySettings(s); m.textContent = "저장했어요. 손님 화면에 바로 적용돼요."; FD.toast("💰 가격 설정을 저장했어요"); }
    catch(err){ m.textContent = "저장 실패: " + (err.code || err.message); }
  };
}
// 관리자 화면에서 다른 화면으로 가면 주문 구독 정리
addEventListener("hashchange", () => { if (!location.hash.startsWith("#/admin") && admin.unsub){ admin.unsub(); admin.unsub = null; } });
})();
