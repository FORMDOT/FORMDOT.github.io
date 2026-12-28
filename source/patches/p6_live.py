D = '/home/user/formdot-site/src/'
def rep(fn, a, b, cnt=1):
    s = open(D + fn).read(); assert s.count(a) == cnt, (fn, s.count(a), a[:80]); open(D + fn, 'w').write(s.replace(a, b))
L = 'live.js'
# 링크 설정 (카카오·톡톡·스마트스토어) 읽기
rep(L, '''  FD.PART_MIN = num(est.part, 30);
}''', '''  FD.PART_MIN = num(est.part, 30);
  const ct = st.contact || {};
  if (ct.kakao) S.kakaoUrl = ct.kakao; S.talkUrl = ct.talk || ""; S.smartstoreUrl = ct.store || "";
}''')
# 문의 버튼 = 카카오 + 네이버 톡톡(주소가 있으면)
rep(L, '''FD.DEMO = false; FD.LIVE = true;''', '''FD.DEMO = false; FD.LIVE = true;
FD.kakao = () => `<a class="fd-btn kakao" href="${FD.esc(FD.settings.kakaoUrl)}" target="_blank" rel="noopener">${FD.icon("chat")}<span>카카오톡 오픈채팅</span></a>`
  + (FD.settings.talkUrl ? `<a class="fd-btn talk" href="${FD.esc(FD.settings.talkUrl)}" target="_blank" rel="noopener"><b class="tt">N</b><span>네이버 톡톡</span></a>` : "");''')
# 단체 제작 주문 형식
rep(L, '''const TYPE = {print: "file", sketch: "sketch", idea: "idea", modify: "modify", pro: "pro"};''', '''const TYPE = {print: "file", sketch: "sketch", idea: "idea", modify: "modify", pro: "pro", group: "group"};''')
rep(L, '''  const q = st.quote, S = FD.settings, isP = st.svc === "print", stu = st.student, svc = FD.svc(st.svc);''', '''  const q = st.quote, S = FD.settings, isP = st.svc === "print", isG = st.svc === "group", stu = st.student, svc = FD.svc(st.svc) || {name: "단체 제작"};''')
rep(L, '''    sec.push(["출력 설정", set]);
  } else {''', '''    sec.push(["출력 설정", set]);
    if (FD.checkRows) sec.push(["파일 검사 리포트", FD.checkRows(m)]);
  } else if (isG){
    for (const f of FD.GROUP_FIELDS){ const t = withEtc(f, st.values[f.id], st.values[f.id + "_etc"]); if (t) rows.push([f.label.replace(/ \\(.*\\)$/, ""), t]); }
    sec.push(["단체 제작", rows]);
  } else {''')
rep(L, '''  const total = q.kind === "review" ? `확인 후 안내${fee ? ` (참고 ${fee})` : ""}`''', '''  const total = isG ? "단체 견적 · 확인 후 안내" : q.kind === "review" ? `확인 후 안내${fee ? ` (참고 ${fee})` : ""}`''')
rep(L, '''typeLabel: isP ? svc.name : "의뢰 출력 · " + svc.name, name: isP ? st.model.name : (st.values.title''', '''typeLabel: isP || isG ? svc.name : "의뢰 출력 · " + svc.name, name: isP ? st.model.name : isG ? `단체 ${st.values.qty}개 · ${(st.values.desc || "").slice(0, 24)}` : (st.values.title''')
# 완료 화면: 확인 후 안내(단체 포함)를 먼저, 스마트스토어 링크
rep(L, '''  <ol class="fd-next">${req
    ? `<li>스마트스토어에서''', '''  ${FD.settings.smartstoreUrl && !review ? `<a class="fd-btn primary" href="${esc(FD.settings.smartstoreUrl)}" target="_blank" rel="noopener" style="margin-top:10px">스마트스토어에서 결제하기 →</a><p class="lv-note">수량 = 금액 ÷ 100 (예: ${won(o.quote.total || 0)} → ${Math.round((o.quote.total || 0) / 100)}개)</p>` : ""}
  <ol class="fd-next">${review ? `<li>판매자가 내용을 확인해요</li><li>확정 금액을 문자로 알려 드려요</li><li>스마트스토어에서 결제하면 제작을 시작해요 — 옵션에 코드 <b>${esc(code)}</b></li>`
    : req
    ? `<li>스마트스토어에서''')
rep(L, '''    : review ? `<li>판매자가 내용을 확인해요</li><li>확정 금액을 문자로 알려 드려요</li><li>스마트스토어에서 결제하면 제작을 시작해요 — 옵션에 코드 <b>${esc(code)}</b></li>`
    : `<li>스마트스토어에서 결제할 때''', '''    : `<li>스마트스토어에서 결제할 때''')
rep(L, '''<li>스마트스토어에서 결제할 때 <b>옵션</b>에 코드 <b>${esc(code)}</b>를 적어 주세요</li>''', '''<li>스마트스토어에서 수량 <b>${Math.round((o.quote.total || 0) / 100)}개</b>(금액 ÷ 100)로 결제하고 <b>옵션</b>에 코드 <b>${esc(code)}</b>를 적어 주세요</li>''')
rep(L, '''["done", "제작완료", "제작이 완료됐어요! 네이버쇼핑에서 배송 현황을 확인해 주세요."]];''', '''["done", "제작완료", "제작이 완료됐어요! 네이버쇼핑에서 배송 현황을 확인해 주세요. 출력 불량·배송 파손은 받은 날부터 7일 안에 사진과 함께 알려 주시면 1회 무료로 다시 만들어 드려요."]];''')
rep(L, '''const TYPE_LABEL = {file: "📦 3D 파일", sketch: "✏️ 손그림", idea: "💡 아이디어", modify: "🔧 모델 수정", pro: "📐 전문 모델링"};''', '''const TYPE_LABEL = {file: "📦 3D 파일", sketch: "✏️ 손그림", idea: "💡 아이디어", modify: "🔧 모델 수정", pro: "📐 전문 모델링", group: "👥 단체 제작"};''')
# 결제 안내 문자: 수량 안내
rep(L, '''["pay", "결제 안내", o => `[FORMDOT] ${codeOf(o)} 금액은 ${o.quote ? o.quote.total : o.total}이에요. 스마트스토어에서 결제할 때 옵션에 주문 코드 ${codeOf(o)}를 적어 주세요.`],''',
 '''["pay", "결제 안내", o => { const t = o.quote ? o.quote.total : o.total, n = Math.ceil(wonNum(t) / 100); return `[FORMDOT] ${codeOf(o)} 금액은 ${t}이에요. 스마트스토어 맞춤제작 결제 상품에서 수량 ${n}개(금액÷100)로 결제하고, 옵션에 주문 코드 ${codeOf(o)}를 적어 주세요.${FD.settings.smartstoreUrl ? "\\n" + FD.settings.smartstoreUrl : ""}`; }],''')
# 관리자 설정: 링크 카드
rep(L, '''    <div class="ad-card"><h3>🎓 학생 할인</h3>${f("st-stu", "할인율", Math.round(S.studentRate * 100), "%")}</div>''', '''    <div class="ad-card"><h3>🎓 학생 할인</h3>${f("st-stu", "할인율", Math.round(S.studentRate * 100), "%")}</div>
    <div class="ad-card"><h3>🔗 링크</h3><p class="ad-note">비워 두면 그 버튼은 손님 화면에 안 나와요.</p>
      <label class="ad-link">카카오톡 오픈채팅<input class="fd-in" id="st-kakao" type="url" value="${esc(S.kakaoUrl || "")}"></label>
      <label class="ad-link">네이버 톡톡 주소<input class="fd-in" id="st-talk" type="url" placeholder="https://talk.naver.com/..." value="${esc(S.talkUrl || "")}"></label>
      <label class="ad-link">스마트스토어 결제 상품 주소 (1개 = 100원)<input class="fd-in" id="st-store" type="url" placeholder="https://smartstore.naver.com/.../products/..." value="${esc(S.smartstoreUrl || "")}"></label></div>''')
rep(L, '''studentRate: Math.min(90, Math.max(0, v("st-stu"))) / 100};''', '''studentRate: Math.min(90, Math.max(0, v("st-stu"))) / 100,
      contact: {kakao: document.getElementById("st-kakao").value.trim(), talk: document.getElementById("st-talk").value.trim(), store: document.getElementById("st-store").value.trim()}};
    if (Object.values(s.contact).some(u => u && !/^https:\\/\\//.test(u))){ document.getElementById("stMsg").textContent = "링크는 https:// 로 시작해야 해요."; return; }''')
open(D + 'live.css', 'a').write('''.fd-btn.talk{background:#03C75A;border-color:#03C75A;color:#fff}.fd-btn .tt{font:900 15px/1 var(--fd-font);background:#fff;color:#03C75A;border-radius:5px;padding:2px 5px}
.ad-link{display:grid;gap:4px;font-size:13px;color:var(--fd-muted);margin:8px 0}
''')
print("p6 ok")
