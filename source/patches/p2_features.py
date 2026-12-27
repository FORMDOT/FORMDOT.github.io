D = '/home/user/formdot-site/src/'
S = {}
def load(fn):
    if fn not in S: S[fn] = open(D + fn).read()
def rep(fn, a, b, cnt=1):
    load(fn); s = S[fn]; assert s.count(a) == cnt, (fn, s.count(a), a[:90]); S[fn] = s.replace(a, b)
def app(fn, t): load(fn); S[fn] += t

# ---------- 의뢰 출력: 지금은 디자인 기본비만 ----------
rep('core.js', '''  const fee = FD.designFee(svc, min);
  const final = student ? fee * (1 - S.studentRate) : fee;
  const lines = [{label: `디자인비 (예상 작업 ${fmtMin(min)})`, amount: fee}];
  if (student) lines.push({label: `학생 할인 ${Math.round(S.studentRate * 100)}%`, amount: final - fee});
  if (v.output !== "file") notes.push("출력비는 모델이 완성되면 3D 프린팅과 같은 계산식으로 자동 계산해 따로 안내해요.");
  notes.push(`디자인비는 기본 ${S.baseMin / 60}시간 포함, 넘으면 ${S.stepMin}분마다 ${won(S.stepFee)}이 더해져요.`);
  return {kind: reasons.length ? "review" : "auto", total: final, before: fee, minutes: min, lines, reasons, notes};''',
'''  // 의뢰 출력: 지금은 디자인 기본비(1시간 포함)만 결제 → 디자인 후 시간이 넘으면 추가 비용 → 완성 파일로 'STL 파일이 있어요' 출력 주문
  const fee = FD.designFee(svc, min), base = S.design[svc] || 0, k = student ? 1 - S.studentRate : 1;
  const lines = [{label: `디자인 기본비 (${fmtMin(S.baseMin)} 포함)`, amount: base * k}];
  if (fee > base) lines.push({label: `예상 추가 비용 (예상 작업 ${fmtMin(min)}, 나중에 결제)`, amount: (fee - base) * k});
  if (student) lines.push({label: `학생 할인 ${Math.round(S.studentRate * 100)}% 적용`, amount: 0});
  notes.push(`디자인 시간이 ${fmtMin(S.baseMin)}을 넘으면 ${S.stepMin}분마다 ${won(S.stepFee * k)}의 추가 비용이 생길 수 있어요. 추가 비용은 디자인이 끝난 뒤 알려 드리고 따로 결제해요.`);
  notes.push("출력비는 여기 포함되지 않아요. 완성 파일을 보내 드리면 그 파일로 'STL 파일이 있어요'에서 출력을 주문해요.");
  return {kind: reasons.length ? "review" : "auto", payNow: true, total: base * k, est: fee * k, before: base, minutes: min, lines, reasons, notes};''')
rep('core.js', '''    <div class="fd-q-head"><span class="fd-badge ${review ? "warn" : "ok"}">${review ? "추가 확인 필요" : "자동 견적"}</span>${review ? "" : '<span class="fd-q-kind">예상 금액</span>'}</div>''',
'''    <div class="fd-q-head"><span class="fd-badge ${review ? "warn" : "ok"}">${review ? "추가 확인 필요" : "자동 견적"}</span>${review ? "" : `<span class="fd-q-kind">${q.payNow ? "지금 결제할 디자인 기본비" : "예상 금액"}</span>`}</div>''')
rep('core.js', '''    <p class="fd-q-note">${review ? "" : "예상 금액이에요. 실제 출력 조건 확인 후 달라질 수 있어요. "}결제는 네이버 스마트스토어에서 해요.</p></div>`;''',
'''    <p class="fd-q-note">${review ? "" : q.payNow ? "" : "예상 금액이에요. 실제 출력 조건 확인 후 달라질 수 있어요. "}결제는 네이버 스마트스토어에서 해요.</p></div>`;''')
load('core.js')
for t in [", F.output, F.qty, F.mat]}", ", F.output, F.qty]}"]:
    S['core.js'] = S['core.js'].replace(t, t.replace(" F.output,", ""))
assert "F.output," not in S['core.js']
rep('core.js', '''["exact","치수를 정확히 맞춰야 함",30]];''', '''["exact","치수를 정확히 맞춰야 함",30],["etc","기타",0]];''')

# ---------- '기타' → 직접 입력칸 ----------
rep('core.js', '''FD.fieldHTML = (f, p, val) => {''', '''const hasEtc = f => (f.options || []).some(o => o[0] === "etc");
FD.fieldHTML = (f, p, val, etcVal) => {''')
rep('core.js', '''  return `<div class="fd-field" data-fid="${f.id}" data-type="${f.type}">''', '''  const on = Array.isArray(v) ? v.includes("etc") : v === "etc";
  if (hasEtc(f)) c += `<input class="fd-in fd-etc" id="${id}-etc" maxlength="100" placeholder="직접 입력해 주세요" value="${esc(etcVal || "")}"${on ? "" : " hidden"} aria-label="${esc(f.label)} 직접 입력">`;
  return `<div class="fd-field" data-fid="${f.id}" data-type="${f.type}">''')
rep('core.js', '''FD.formHTML = (fields, p, vals = {}) => fields.map(f => FD.fieldHTML(f, p, vals[f.id])).join("");''', '''FD.formHTML = (fields, p, vals = {}) => fields.map(f => FD.fieldHTML(f, p, vals[f.id], vals[f.id + "_etc"])).join("");''')
rep('core.js', '''    clearErr(fld); onChange && onChange();
  });''', '''    const etc = fld.querySelector(".fd-etc");
    if (etc){ const show = !!fld.querySelector('.fd-opt.on[data-v="etc"]'); etc.hidden = !show; if (show && b.dataset.v === "etc") etc.focus(); }
    clearErr(fld); onChange && onChange();
  });''')
rep('core.js', '''    else if (f.type === "files") v[f.id] = (FILES[id] || []).map(x => ({name: x.name, size: x.size}));
    else v[f.id] = el.value.trim();
  }''', '''    else if (f.type === "files") v[f.id] = (FILES[id] || []).map(x => ({name: x.name, size: x.size}));
    else v[f.id] = el.value.trim();
    if (hasEtc(f)){ const e = document.getElementById(id + "-etc"); v[f.id + "_etc"] = e ? e.value.trim() : ""; }   // '기타' 직접 입력
  }''')
rep('core.js', '''    else if (f.type === "dims" && x.some(n => n && (+n <= 0 || +n > FD.settings.maxSize))) msg = `한 변은 1~${FD.settings.maxSize}mm로 적어 주세요.`;''',
'''    else if (f.type === "dims" && x.some(n => n && (+n <= 0 || +n > FD.settings.maxSize))) msg = `한 변은 1~${FD.settings.maxSize}mm로 적어 주세요.`;
    else if (hasEtc(f) && (Array.isArray(x) ? x.includes("etc") : x === "etc") && !v[f.id + "_etc"]) msg = "기타 내용을 직접 적어 주세요.";''')

# ---------- 크기는 모두 선택, 전문 모델링 부품 시간 설정 ----------
rep('core.js', '''      F.dims(true), {id: "tol"''', '''      F.dims(false), {id: "tol"''')
rep('core.js', '''  if (svc === "pro" && !(v.dims && v.dims.some(x => +x > 0))) reasons.push("전문 모델링은 치수가 필요해요. 치수가 없으면 담당자가 확인해요.");\n''', '')
rep('core.js', '''    if (svc === "pro") min += Math.max(0, (parseInt(v.parts) || 1) - 1) * 30;''', '''    if (svc === "pro") min += Math.max(0, (parseInt(v.parts) || 1) - 1) * (FD.PART_MIN ?? 30);''')

# ---------- 전화번호 010- 기본 ----------
rep('core.js', '''  {id: "phone", label: "휴대폰 번호", type: "tel", req: true, ph: "010-1234-5678", help: "주문 조회 인증과 진행 안내에 써요."},''',
'''  {id: "phone", label: "휴대폰 번호", type: "tel", req: true, ph: "010-1234-5678", def: "010-", help: "주문 조회와 진행 안내 문자에 써요."},''')

# ---------- 재료 설명 ----------
rep('core.js', '''FD.COLORS = OPT_BY_ID.color.list.map''', '''// 재료 설명 (손님용 · 운영 사이트 상세 도움말 기준)
FD.MAT_DESC = {
  "PLA": "가장 많이 쓰는 기본 재료예요. 출력이 깔끔하고 저렴해요. 열에 약해 약 55℃ 이상(한여름 차 안 등)에서는 휘어질 수 있어요. 소품·장식·생활용품에 추천해요.",
  "PLA-Matte": "PLA와 같은 성질에 빛 반사가 적은 무광이에요. 층 줄무늬가 덜 보여 고급스러워요. 피규어·인테리어 소품에 좋아요.",
  "PLA-Silk": "비단처럼 반짝이는 광택이 나요. 장식품·선물용으로 예뻐요. 조금 덜 단단하고 천천히 출력해요.",
  "PETG": "PLA보다 질기고 잘 안 부러져요. 물과 열(약 70℃)에도 강해서 욕실·주방용품, 실용 부품에 좋아요.",
  "ABS": "열(약 90℃)과 충격에 강하고 단단해요. 자동차 실내 부품, 기계 부품처럼 튼튼해야 하는 곳에 써요.",
  "ASA": "ABS처럼 튼튼하고 햇빛(자외선)에도 색이 잘 안 바래요. 베란다·실외에 두는 물건에 추천해요.",
  "TPU": "고무처럼 말랑하고 휘어져요. 범퍼, 패킹, 미끄럼 방지, 휴대폰 케이스 등에 써요. 출력이 느려 가격이 올라가요.",
  "PLA-CF": "탄소섬유가 섞여 가볍고 단단하며 무광 질감이에요. 브래킷·지그·드론 부품처럼 휘면 안 되는 부품에 좋아요.",
  "PETG-CF": "PETG에 탄소섬유를 더해 질기면서도 단단해요. 열과 물에 강한 기능성 부품에 좋아요."
};
FD.COLORS = OPT_BY_ID.color.list.map''')
rep('core.js', '''        ${cfg.beginner !== false ? '<div class="fd-help" style="margin-top:6px">잘 모르겠으면 PLA Basic이 가장 무난해요.</div>' : ""}</div>''',
'''        <div class="fd-help fd-matdesc" style="margin-top:8px">${esc(FD.MAT_DESC[o.mat] || "")}</div>
        ${cfg.beginner !== false ? '<div class="fd-help" style="margin-top:2px">잘 모르겠으면 PLA Basic이 가장 무난해요.</div>' : ""}</div>''')

# ---------- 안내형 여정 화면 ----------
C = 'concept-c-guided.html'
rep(C, '''    {kind: "qty", who: "출력", title: "몇 개 만들까요?", why: ""});''', '''    {kind: "tune", who: "출력", title: "튼튼함과 품질을 골라 주세요", why: "모르면 '표준' 그대로 두면 돼요. 튼튼하고 고울수록 시간이 걸려 가격이 조금 올라가요."},
    {kind: "qty", who: "출력", title: "몇 개 만들까요?", why: ""});''')
TUNE = '''  else if (q.kind === "tune"){ const segs = [["strength","튼튼함",{light:"장식품·가벼운 소품",normal:"대부분의 물건",strong:"힘·무게를 받는 부품"}],["quality","표면 품질",{fast:"빠르고 저렴하게",normal:"깔끔한 기본",fine:"매끈하게 (오래 걸림)"}]];
    st.quote = FD.calc(st);
    body = segs.map(([k, t, d]) => `<div class="fd-field"><div class="fd-label">${t}</div><div class="choices tune">${Object.entries(FD.QUICK_LABEL[k]).map(([v, l]) => `<button class="choice${st.opts[k] === v ? " on" : ""}" data-tune="${k}" data-v="${v}" style="min-height:58px"><span><b>${l}${FD.helpBtn(k, v)}</b><small>${d[v]}</small></span></button>`).join("")}</div></div>`).join("")
      + `<p class="why">지금 설정 예상 금액: <b>${st.quote.kind === "auto" ? won(st.quote.total) : "확인 후 안내"}</b></p>
      <details class="fd-adv"><summary>숙련자용 상세 설정 <small>레이어·벽·인필·서포트</small></summary><div id="advbox"></div></details>`; }
'''
rep(C, '''  else if (q.kind === "qty") body =''', TUNE + '''  else if (q.kind === "qty") body =''')
rep(C, '''
      <details class="fd-adv" style="background:#fff"><summary>숙련자용 상세 설정 <small>레이어·벽·인필·서포트</small></summary><div id="advbox"></div></details>`;''', '''`;''')
rep(C, '''  if (q.kind === "color"){ $$("[data-col]").forEach(b => b.onclick = () => { st.opts.color = b.dataset.col; drawQ(); }); FD.mountPrintOptions($("#advbox"), st, () => {}, {expert: true}); }''',
'''  if (q.kind === "color"){ $$("[data-col]").forEach(b => b.onclick = () => { st.opts.color = b.dataset.col; drawQ(); }); const e = $("#colEtc"); if (e) e.oninput = () => st.opts.colorEtc = e.value.trim(); }
  if (q.kind === "tune"){ $$("[data-tune]").forEach(b => b.onclick = () => { st.opts[b.dataset.tune] = b.dataset.v; st.opts.adv = null; drawQ(); }); FD.mountPrintOptions($("#advbox"), st, () => {}, {expert: true}); }''')
rep(C, '''${FD.PURPOSES.map(([k, t]) => `<button class="fd-opt${st.opts.purpose === k ? " on" : ""}" data-pp="${k}"><b>${t}</b></button>`).join("")}</div><p class="why" id="adv" style="margin-top:16px">${esc(st.advice || "")}</p>`;''',
'''${FD.PURPOSES.map(([k, t]) => `<button class="fd-opt${st.opts.purpose === k ? " on" : ""}" data-pp="${k}"><b>${t}</b></button>`).join("")}</div>${FD.helpAll("purpose")}<input class="fd-in fd-etc" id="ppEtc" maxlength="100" placeholder="어디에 쓰실지 직접 적어 주세요" value="${esc(st.opts.purposeEtc || "")}"${st.opts.purpose === "etc" ? "" : " hidden"}><p class="why" id="adv" style="margin-top:16px">${esc(st.advice || "")}</p>`;''')
rep(C, '''<p class="why" style="margin-top:14px">고른 색: <b>${esc(FD.COLORS.find(c => c.v === st.opts.color).name)}</b></p>''', '''<p class="why" style="margin-top:14px">고른 색: <b>${esc(FD.COLORS.find(c => c.v === st.opts.color).name)}</b></p>${st.opts.color === "기타" ? `<input class="fd-in fd-etc" id="colEtc" maxlength="60" placeholder="원하는 색을 적어 주세요 (예: 민트, 금색)" value="${esc(st.opts.colorEtc || "")}">` : ""}''')
rep(C, '''  if (q.kind === "purpose") $$("[data-pp]").forEach(b => b.onclick = () => { st.opts.purpose = b.dataset.pp; const a = FD.purposeAdvice(st.opts.purpose); st.advice = a ? a.msg : ""; if (a?.strength) st.opts.strength = a.strength; drawQ(); });''',
'''  if (q.kind === "purpose"){ $$("[data-pp]").forEach(b => b.onclick = () => { st.opts.purpose = b.dataset.pp; const a = FD.purposeAdvice(st.opts.purpose); st.advice = a ? a.msg : ""; if (a?.strength) st.opts.strength = a.strength; drawQ(); if (st.opts.purpose === "etc") $("#ppEtc").focus(); });
    $("#ppEtc").oninput = e => st.opts.purposeEtc = e.target.value.trim(); }''')
rep(C, '''    if (q.kind === "field"){ const v = FD.validate($("#ff"), [q.f], "c"); if (!v) return; Object.assign(st.values, v); }''',
'''    if (q.kind === "purpose" && st.opts.purpose === "etc" && !st.opts.purposeEtc){ FD.toast("어디에 쓰실지 적어 주세요"); return $("#ppEtc").focus(); }
    if (q.kind === "color" && st.opts.color === "기타" && !st.opts.colorEtc){ FD.toast("원하는 색을 적어 주세요"); return $("#colEtc").focus(); }
    if (q.kind === "field"){ const v = FD.validate($("#ff"), [q.f], "c"); if (!v) return; Object.assign(st.values, v); }''')
rep(C, '''body = `<form id="ff" novalidate>${FD.fieldHTML({...q.f, label: q.f.label}, "c", st.values[q.f.id])}</form>`;''', '''body = `<form id="ff" novalidate>${FD.fieldHTML({...q.f, label: q.f.label}, "c", st.values[q.f.id], st.values[q.f.id + "_etc"])}</form>`;''')
rep(C, '''["색상", st.opts.color, "color"], ["수량", st.opts.qty + "개", "qty"]]''', '''["색상", st.opts.color === "기타" ? `기타 (${st.opts.colorEtc || ""})` : st.opts.color, "color"], ["튼튼함·품질", st.opts.adv ? "상세 설정" : `${FD.QUICK_LABEL.strength[st.opts.strength]} · ${FD.QUICK_LABEL.quality[st.opts.quality]}`, "tune"], ["수량", st.opts.qty + "개", "qty"]]''')
rep(C, '''title: f.label + (f.req ? "" : " (선택)")''', '''title: f.label + (f.req || /\\(선택\\)/.test(f.label) ? "" : " (선택)")''')
# 재료: ? 버튼 + 고르면 자세한 설명
rep(C, '''<span><b>${m.name}${m.v === rec ? ' <span class="fd-badge ok">추천</span>' : ""}</b><small>${FD.MAT_SHORT[m.v]}</small></span></button>`).join("")}</div>`; }''',
'''<span><b>${m.name}${m.v === rec ? ' <span class="fd-badge ok">추천</span>' : ""}${FD.helpBtn("mat", m.v)}</b><small>${FD.MAT_SHORT[m.v]}</small>${st.opts.mat === m.v ? `<small class="mat-long">${FD.MAT_DESC[m.v] || ""}</small>` : ""}</span></button>`).join("")}</div>
    <p class="why" style="margin-top:12px"><span class="fd-q" aria-hidden="true">?</span> 를 누르면 재료별 설명과 쓰임새 예시가 나와요. 색상은 다음 단계에서 골라요.</p>`; }''')
# 10초 주문
rep(C, '''<button class="fd-btn ghost sm" id="expert">숙련자: 파일 바로 올리기</button>''', '''<a class="fd-btn ghost sm quick-btn" href="#/quick">⚡ 10초 주문 · 파일 올리고 바로</a>''')
rep(C, '''  $("#expert").onclick = () => startJourney({hasFile: "yes", fileUse: "print"}) ;\n''', '')
QUICK = r'''
/* ---------- 10초 주문: 파일 하나 올리고, 연락처만 넣고 바로 주문 ---------- */
let QS = null;
function quick(){
  QS = QS || FD.session("print"); const st = QS;
  $("#app").innerHTML = topBar() + `<main class="page qk"><h1>⚡ 10초 주문</h1><p class="why" style="color:var(--fd-muted)">파일만 올리면 기본 설정(PLA Basic · 흰색 · 표준)으로 바로 견적이 나와요. 바꾸고 싶으면 '옵션 바꾸기'를 눌러요.</p>
    <label class="fd-drop" id="qup" tabindex="0">${FD.icon("upload")}<span><b>${st.model && !st.model.error ? "다른 파일로 바꾸기" : "3D 파일 올리기"}</b><small>STL · 3MF · G-code · 최대 ${FD.settings.maxSize}mm</small></span><input type="file" accept=".stl,.3mf,.gcode,.gco,.g" hidden></label>
    <div id="qmi">${FD.modelInfo(st.model)}</div><div class="view" ${st.model?.geo ? "" : "hidden"} style="height:200px"><canvas></canvas></div>
    <details class="fd-adv qk-opt"><summary>옵션 바꾸기 <small id="qsum"></small></summary><div id="qpo"></div></details>
    <div id="qq" style="margin:14px 0"></div>
    <form id="qcf" novalidate>${FD.formHTML(FD.CONTACT.slice(0, 2), "qc")}</form>${FD.studentHTML("qc")}${FD.consentHTML("qc")}
    <button class="fd-btn primary big" id="qgo" style="margin-top:14px">주문 접수하기</button></main>`;
  const v = new FD.Viewer($(".qk .view canvas")); if (st.model?.geo){ v.setModel(st.model.geo); v.setColor(st.opts.color); }
  const upd = () => { st.quote = FD.calc(st); $("#qq").innerHTML = st.model ? FD.quoteHTML(st.quote) : "";
    $("#qsum").textContent = `${FD.MATS.find(m => m.v === st.opts.mat).name} · ${st.opts.color} · ${st.opts.adv ? "상세 설정" : FD.QUICK_LABEL.strength[st.opts.strength] + "/" + FD.QUICK_LABEL.quality[st.opts.quality]} · ${st.opts.qty}개`; };
  FD.bindModelDrop($("#qup"), $("#qup input"), st, r => { if (r === "busy") return; $("#qmi").innerHTML = FD.modelInfo(st.model); $(".qk .view").hidden = !st.model.geo; v.draw(); $("#qup b").textContent = "다른 파일로 바꾸기"; upd(); }, v);
  FD.mountPrintOptions($("#qpo"), st, () => { v.setColor(st.opts.color); upd(); });
  FD.bindForm($("#qcf")); FD.bindStudent("qc", on => { st.student = on; upd(); });
  $("#qgo").onclick = () => {
    if (!st.model) return FD.toast("3D 파일을 올려 주세요");
    if (FD.calc(st).kind === "reject") return FD.toast(FD.calc(st).reasons[0]);
    const c = FD.validate($("#qcf"), FD.CONTACT.slice(0, 2), "qc"); if (!c || !FD.checkConsent("qc")) return;
    const b = $("#qgo"); b.disabled = true; b.textContent = "접수하는 중…"; st.quote = FD.calc(st);
    Promise.resolve().then(() => FD.finish(st, c, m => b.textContent = m)).then(o => { QS = null; location.hash = "#/done/" + o.no; })
      .catch(err => { console.error(err); b.disabled = false; b.textContent = "다시 시도하기"; FD.toast(err.userMsg || "접수하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); });
  };
  upd();
}
function route(){'''
rep(C, '''
function route(){''', QUICK)
rep(C, '''  if (name === "q") return drawQ();''', '''  if (name === "q") return drawQ();
  if (name === "quick") return quick();''')
rep(C, ".stu-pill{", ".fd-etc{margin-top:10px}\n.choice .mat-long{display:block;margin-top:6px;line-height:1.55;color:var(--fd-text);opacity:.85}\n.choices.tune{grid-template-columns:repeat(3,1fr)}@media(max-width:520px){.choices.tune{grid-template-columns:1fr}}\n.qk .fd-drop{padding:22px}\n.stu-pill{")
rep(C, '''.q .fd-field{margin-bottom:22px}''', '''.q .fd-field{margin-bottom:22px}
/* 질문 제목·설명이 위에 이미 있으니 칸 안의 같은 제목·설명은 숨김 */
#ff .fd-field>.fd-label,#ff .fd-field>.fd-help{display:none}''')

for fn, s in S.items(): open(D + fn, 'w').write(s)
print("p2 ok")
