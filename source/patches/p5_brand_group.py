D = '/home/user/formdot-site/src/'
def rep(fn, a, b, cnt=1):
    s = open(D + fn).read(); assert s.count(a) == cnt, (fn, s.count(a), a[:80]); open(D + fn, 'w').write(s.replace(a, b))

# ---------- 1. 브랜드: FORMDOT. (마침표만 파랑) ----------
s = open(D + 'core.js').read()
i = s.index("FD.WORD = '"); j = s.index("';\n", i) + 3
s = s[:i] + "FD.WORD = '<span class=\"fd-logo-word\" aria-label=\"FORMDOT\">FORMDOT<i>.</i></span>';\n" + s[j:]
open(D + 'core.js', 'w').write(s)

# ---------- 5. 색상: 뱀부랩 공식 색상 모두 ----------
rep('engine.js', '["기타","기타 (주문 시 상담)"]', '["기타","뱀부랩 다른 색 (직접 입력)"]')
rep('engine.js', '재료에 따라 없는 색상은 주문 확인 후 연락드려요.', '뱀부랩(Bambu Lab) 공식 필라멘트 색상은 모두 가능해요. 목록에 없으면 \'뱀부랩 다른 색\'에 색 이름을 적어 주세요.')
rep('core.js', '  if (o.color === "기타") reasons.push("기타 색상 — 가능한 색상을 확인한 뒤 안내해요.");\n', '')
C = 'concept-c-guided.html'
rep(C, 'placeholder="원하는 색을 적어 주세요 (예: 민트, 금색)"', 'placeholder="뱀부랩 색 이름을 적어 주세요 (예: 민트 그린, 골드)"')
rep(C, '<p class="why" style="margin-top:14px">고른 색: ', '<p class="why" style="margin-top:6px">뱀부랩(Bambu Lab) 공식 필라멘트 색상은 모두 가능해요.</p><p class="why" style="margin-top:14px">고른 색: ')

# ---------- 1. 슬로건 + 첫 화면 문구·FAQ 바로잡기 ----------
rep(C, '''      <div class="bubble">안녕하세요! 무엇을 만들어 드릴까요? 🙂</div>''', '''      <p class="slogan">아이디어를 형태로.</p>
      <div class="bubble">안녕하세요! 무엇을 만들어 드릴까요? 🙂</div>''')
rep(C, '''<a class="fd-btn ghost sm quick-btn" href="#/quick">⚡ 10초 주문 · 파일 올리고 바로</a></div></section>''',
 '''<a class="fd-btn ghost sm quick-btn" href="#/quick">⚡ 10초 주문 · 파일 올리고 바로</a><a class="fd-btn ghost sm" href="#/group">👥 단체 제작 · 10개 이상</a></div></section>''')
rep(C, '''      <details><summary>결제는 어떻게 하나요?</summary><p>네이버 스마트스토어에서 해요. 주문번호를 옵션에 적어 주시면 돼요.</p></details>
      <details><summary>주문은 어떻게 확인하나요?</summary><p>주문번호와 휴대폰 번호를 넣으면 인증번호가 와요. 인증하면 진행 상황을 볼 수 있어요.</p></details></div>
    <div style="margin-top:24px">${FD.kakao("카카오톡 오픈채팅 문의")}</div></main>`;''',
 '''      <details><summary>결제는 어떻게 하나요?</summary><p>네이버 스마트스토어의 맞춤제작 결제 상품(1개 = 100원)으로 해요. 금액 ÷ 100을 수량으로 넣고, 옵션에 주문 코드(예: 4821-KTP)를 적어 주세요. 예) 3,600원 → 수량 36개</p></details>
      <details><summary>주문은 어떻게 확인하나요?</summary><p>'내 주문 조회'에서 주문 코드와 휴대폰 번호를 넣으면 진행 상황이 보여요. 같은 기기라면 첫 화면에도 최근 주문이 보여요.</p></details>
      <details><summary>언제 받을 수 있나요?</summary><p>보통 결제 후 2~5일 안에 만들어 보내요. 크기·수량·디자인 의뢰에 따라 달라지면 미리 알려 드려요.</p></details>
      <details><summary>출력물이 잘못 나오면요?</summary><p>출력 불량이나 배송 중 파손은 받은 날부터 7일 안에 사진과 함께 알려 주세요. 1회 무료로 다시 만들어 드려요.</p></details>
      <details><summary>파일에 문제가 있으면요?</summary><p>파일을 올리면 벽 두께·오버행·서포트·파일 오류·크기를 자동으로 검사해 리포트로 보여 드려요. 문제가 있으면 출력 전에 고칠 방법을 안내해요.</p></details>
      <details><summary>단체로 많이 만들고 싶어요</summary><p>반·동아리·행사용으로 10개 이상이면 '👥 단체 제작'으로 접수해 주세요. 수량과 일정을 보고 따로 견적을 드려요.</p></details></div>
    <div style="margin-top:24px" class="contact-row">${FD.kakao("문의하기")}</div>
    <footer class="brand-foot"><b>FORMDOT<i>.</i></b><span>아이디어를 형태로.</span><small>형태의 시작, 상상을 현실로.</small><small class="who">학생이 직접 운영하는 3D 프린팅·모델링 브랜드</small></footer></main>`;''')
rep(C, '''<a href="#/admin">관리자</a></nav>''', '''<a href="#/contact">문의</a></nav>''')

# ---------- 4. 단체 제작 화면 + 문의 화면 ----------
GROUP = r'''
/* ---------- 단체 제작 (10개 이상): 내용을 받고 따로 견적 ---------- */
FD.GROUP_FIELDS = [
  {id: "gtype", label: "어떤 단체인가요?", type: "chips", req: true, options: [["class","반·학급"],["club","동아리"],["school","학교·학원"],["company","회사·단체"],["event","행사·기념품"],["etc","기타"]]},
  {id: "qty", label: "몇 개 만들까요?", type: "number", req: true, min: 10, max: 10000, def: 10, help: "10개 이상부터 단체 제작이에요."},
  {id: "desc", label: "무엇을 만들까요?", type: "textarea", req: true, ph: "예) 동아리 이름이 들어간 키링 30개 / 반 명패 25개, 이름은 각각 달라요"},
  {id: "model", label: "3D 파일 (있으면)", type: "files", accept: ".stl,.3mf,.step,.stp,.obj", help: "STL·3MF·STEP·OBJ"},
  {id: "ref", label: "참고 사진·그림 (선택)", type: "files", accept: "image/*,.pdf", help: "사진·그림·PDF · 여러 장 가능"},
  {id: "mat", label: "재료", type: "select", def: "consult", options: [["consult","상담 후 결정"], ...FD.MATS.map(m => [m.v, m.name])]},
  {id: "color", label: "색상 (선택)", type: "text", ph: "예) 흰색 20개 + 파랑 10개 · 뱀부랩 색상 모두 가능"},
  {id: "date", label: "받고 싶은 날짜 (선택)", type: "text", ph: "예) 3월 15일까지"},
  {id: "budget", label: "예산 (선택)", type: "text", ph: "예) 개당 2,000원 이내"}
];
let GS = null;
function group(){
  GS = GS || {svc: "group", values: {}, opts: {}, student: false, model: null};
  const st = GS;
  $("#app").innerHTML = topBar() + `<main class="page grp"><h1>👥 단체 제작</h1><p class="why" style="color:var(--fd-muted)">반·동아리·행사용으로 10개 이상 만들 때 접수해 주세요. 수량과 일정을 보고 <b>따로 견적</b>을 문자로 보내 드려요. 접수만 하고 주문하지 않아도 괜찮아요.</p>
    <form id="gf" novalidate>${FD.formHTML(FD.GROUP_FIELDS, "g", st.values)}</form>
    <h2 class="sec-t" style="margin-top:26px">연락처</h2><form id="gcf" novalidate>${FD.formHTML(FD.CONTACT.slice(0, 2), "gc")}</form>${FD.studentHTML("gc")}${FD.consentHTML("gc")}
    <button class="fd-btn primary big" id="ggo" style="margin-top:14px">단체 제작 접수하기</button></main>`;
  FD.bindForm($("#gf")); FD.bindForm($("#gcf")); FD.bindStudent("gc", on => st.student = on);
  $("#ggo").onclick = () => {
    const v = FD.validate($("#gf"), FD.GROUP_FIELDS, "g"); if (!v) return;
    if ((parseInt(v.qty) || 0) < 10){ FD.toast("단체 제작은 10개 이상부터예요. 10개 미만은 일반 주문으로 해 주세요."); return $("#g-qty").focus(); }
    const c = FD.validate($("#gcf"), FD.CONTACT.slice(0, 2), "gc"); if (!c || !FD.checkConsent("gc")) return;
    st.values = v; st.quote = {kind: "review", total: null, reasons: [`단체 제작 ${v.qty}개 — 수량·일정 확인 후 견적`], lines: [], notes: []};
    const b = $("#ggo"); b.disabled = true; b.textContent = "접수하는 중…";
    Promise.resolve().then(() => FD.finish(st, c, m => b.textContent = m)).then(o => { GS = null; location.hash = "#/done/" + o.no; })
      .catch(err => { console.error(err); b.disabled = false; b.textContent = "다시 시도하기"; FD.toast(err.userMsg || "접수하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); });
  };
}
function contact(){
  $("#app").innerHTML = topBar() + `<main class="page"><h1>문의하기</h1><p class="why" style="color:var(--fd-muted)">편한 곳으로 물어봐 주세요. 학생이 직접 운영해서 수업이 있는 평일 낮에는 답이 조금 늦을 수 있어요. 저녁과 주말에도 확인해요.</p>
    <div class="contact-row" style="margin-top:18px">${FD.kakao("카카오톡 오픈채팅")}</div>
    <p class="why" style="margin-top:18px">주문한 내용이 궁금하면 <a href="#/lookup">주문 조회</a>에서 주문 코드와 휴대폰 번호로 바로 볼 수 있어요.</p></main>`;
}
function route(){'''
rep(C, '\nfunction route(){', GROUP)
rep(C, '''  if (name === "quick") return quick();''', '''  if (name === "quick") return quick();
  if (name === "group") return group();
  if (name === "contact") return contact();''')
rep(C, ".stu-pill{", ".slogan{margin:0 0 14px;font-weight:800;font-size:15px;letter-spacing:-.01em;color:var(--fd-muted)}.slogan i,.brand-foot i{font-style:normal;color:var(--fd-accent)}\n.brand-foot{display:grid;gap:4px;text-align:center;margin:56px 0 10px;padding-top:28px;border-top:1px solid var(--fd-line)}.brand-foot b{font-size:22px;letter-spacing:.08em;font-weight:900}.brand-foot span{font-weight:700}.brand-foot small{color:var(--fd-muted);font-size:13px}\n.contact-row{display:grid;gap:8px}\n.stu-pill{")

# 사이트 제목
print("p5 ok")
