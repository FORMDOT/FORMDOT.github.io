"""이름·휴대폰 번호를 받지 않는 주문 방식 (주문 코드 + 비밀번호 4자리)"""
import os
S = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src')
def patch(name, reps):
    p = os.path.join(S, name); s = open(p, encoding='utf-8').read()
    for a, b, n in reps:
        assert s.count(a) == n, (name, s.count(a), a[:90])
        s = s.replace(a, b)
    open(p, 'w', encoding='utf-8').write(s)

# ---------------- core.js ----------------
patch('core.js', [
 ('''  {id: "name", label: "이름", type: "text", req: true, ph: "홍길동", auto: "name"},
  {id: "phone", label: "휴대폰 번호", type: "tel", req: true, ph: "010-1234-5678", def: "010-", help: "주문 조회와 진행 안내 문자에 써요."},''',
  '''  {id: "pin", label: "주문 비밀번호 (숫자 4자리)", type: "pin", req: true, ph: "숫자 4자리", help: "주문 조회할 때 주문 코드와 함께 써요. 생일이나 전화번호 뒷자리는 피해 주세요."},''', 1),
 ('''  else if (f.type === "textarea") c = ''',
  '''  else if (f.type === "pin") c = `<input class="fd-in fd-pin" id="${id}" type="text" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="${esc(f.ph || "")}" value="${esc(v)}">`;
  else if (f.type === "textarea") c = ''', 1),
 ('''    else if (f.type === "dims" && x.some(''', '''    else if (f.type === "pin" && !/^\\d{4}$/.test(x)) msg = "숫자 4자리로 정해 주세요.";
    else if (f.type === "dims" && x.some(''', 1),
 ('확인이 끝나면 확정 금액을 문자·사이트로 알려 드려요.', "확인이 끝나면 확정 금액이 '주문 조회' 화면에 나와요.", 1),
 ('''학생증이 보이게 ${FD.settings.studentMinSec}초 이상 찍은 영상을 올려 주세요. 판매자만 봐요.''',
  '''학생증을 ${FD.settings.studentMinSec}초 이상 찍은 영상을 올려 주세요. <b>얼굴 사진·이름·생년월일·학번·바코드는 손이나 종이로 가리고</b>, 학생증인 것만 보이면 돼요. 판매자만 봐요.''', 1),
 ('''<span><b>[필수]</b> 개인정보 수집·이용 동의 <small>이름·휴대폰 번호·첨부 파일 / 주문 처리·안내 목적 / 주문 완료 후 1년 보관</small></span></label><div class="fd-err" id="${p}-consent-err" hidden>동의해야 주문할 수 있어요.</div>`;''',
  '''<span><b>[필수]</b> 올린 자료와 글에 얼굴·연락처·주소·학교처럼 <b>누군지 알 수 있는 정보</b>가 없어요 <small>이름·전화번호는 받지 않아요. 새길 글자에 이름이 꼭 필요하면 성을 빼고 적거나 별명으로 적어 주세요.</small></span></label><div class="fd-err" id="${p}-consent-err" hidden>확인하고 체크해 주세요.</div>
  <p class="fd-minor">미성년자는 보호자와 상의하고 주문해 주세요. · <a href="#/privacy">개인정보 처리방침</a></p>`;''', 1),
])

# ---------------- 화면 틀 ----------------
patch('concept-c-guided.html', [
 ('{kind: "contact", who: "주문자 정보", title: "연락받을 정보를 알려 주세요", why: "회원가입은 필요 없어요. 휴대폰 번호는 주문 조회 인증과 진행 안내에만 써요."}',
  '{kind: "contact", who: "마지막 단계", title: "주문 비밀번호를 정해 주세요", why: "회원가입도, 이름·전화번호도 필요 없어요. 진행 상황과 안내는 \'주문 조회\'에서 봐요."}', 1),
 ("'내 주문 조회'에서 주문 코드와 휴대폰 번호를 넣으면 진행 상황이 보여요. 같은 기기라면", "'내 주문 조회'에서 주문 코드와 주문할 때 정한 비밀번호 4자리를 넣으면 진행 상황, 결제할 금액, 판매자 안내가 보여요. 문자는 따로 보내지 않아요. 같은 기기라면", 1),
 ('      <details><summary>언제 받을 수 있나요?</summary>', '''      <details><summary>이름이나 전화번호를 안 넣어도 되나요?</summary><p>네. 사이트는 이름·전화번호를 받지 않아요. 배송받을 정보는 네이버 스마트스토어에서 결제할 때만 입력해요. 미성년자는 보호자와 상의하고 주문해 주세요.</p></details>
      <details><summary>언제 받을 수 있나요?</summary>''', 1),
 ('<small class="who">학생이 직접 운영하는 3D 프린팅·모델링 브랜드</small>', '<small class="who">학생이 직접 운영하는 3D 프린팅·모델링 브랜드</small><a href="#/privacy">개인정보 처리방침</a>', 1),
 ('학생증이 보이는 ${FD.settings.studentMinSec}초 영상을 올리면 할인돼요', '학생증 ${FD.settings.studentMinSec}초 영상(이름·얼굴은 가리기)을 올리면 할인돼요', 1),
 ('파일 하나 올리고, 연락처만 넣고 바로 주문', '파일 하나 올리고, 비밀번호만 정하고 바로 주문', 1),
 ('반 명패 25개, 이름은 각각 달라요', '반 번호표 25개, 번호는 1~25번', 1),
 ('보고 <b>따로 견적</b>을 문자로 보내 드려요.', "보고 <b>따로 견적</b>을 내서 '주문 조회' 화면에 올려 드려요.", 1),
 ('<h2 class="sec-t" style="margin-top:26px">연락처</h2>', '<h2 class="sec-t" style="margin-top:26px">주문 비밀번호</h2>', 1),
 ('에서 주문 코드와 휴대폰 번호로 바로 볼 수 있어요.</p></main>`;\n}', '''에서 주문 코드와 비밀번호 4자리로 바로 볼 수 있어요. 비밀번호를 잊었다면 주문 코드를 알려 주세요.</p></main>`;
}
/* ---------- 개인정보 처리방침 ---------- */
function privacy(){
  $("#app").innerHTML = topBar() + `<main class="page prv"><h1>개인정보 처리방침</h1>
    <p>FORMDOT.은 주문할 때 <b>이름·전화번호·주소·이메일을 받지 않아요.</b> 나이와 상관없이 모든 손님이 같아요.</p>
    <h2>사이트에 저장하는 것</h2><ul>
      <li><b>주문 내용</b> — 주문 코드, 고른 옵션, 적은 요청, 금액, 진행 단계, 접수 시간</li>
      <li><b>올린 파일</b> — 3D 파일, 참고 사진·그림</li>
      <li><b>주문 비밀번호</b> — 숫자를 그대로 저장하지 않고, 주문 코드와 섞어 바꾼 값만 저장해요</li>
      <li><b>학생 할인을 고른 경우</b> — 학생증 영상. 얼굴 사진·이름·생년월일·학번·바코드를 가리고 올려 주세요</li></ul>
    <h2>쓰는 곳과 보관 기간</h2><p>견적, 제작, 주문 조회, 학생 할인 확인에만 써요. 주문 완료 후 1년까지 보관하고 삭제해요. 그 전에 지우고 싶으면 주문 코드를 알려 주세요.</p>
    <h2>사진이나 글에 개인정보가 들어 있으면</h2><p>얼굴·이름·연락처·학교처럼 누군지 알 수 있는 정보는 올리지 말아 주세요. 실수로 올렸다면 알려 주세요. 확인하는 대로 지울게요.</p>
    <h2>이용하는 외부 서비스</h2><ul>
      <li><b>Google Firebase</b> — 주문 내용과 파일을 저장해요 (싱가포르 서버). 글꼴도 Google에서 불러와요. 접속할 때 IP 주소 같은 기본 접속 정보가 Google에 전달될 수 있어요</li>
      <li><b>ntfy</b> — 새 주문이 들어오면 주문 코드·종류·금액만 판매자에게 알려요</li>
      <li><b>네이버 스마트스토어</b> — 결제와 배송. 받는 분 이름·주소·연락처는 네이버에서 입력하고, 판매자는 배송과 주문 처리에만 써요</li>
      <li><b>카카오톡 오픈채팅·네이버 톡톡</b> — 직접 문의할 때만 써요</li></ul>
    <h2>이 기기에 남는 것</h2><p>주문 코드와 주문 요약이 이 브라우저에 저장돼서 첫 화면에 보여요. 브라우저의 사이트 데이터를 지우면 없어져요.</p>
    <h2>예전 주문</h2><p>2026년 12월 28일까지 이름·휴대폰 번호로 접수한 주문은 그 정보를 주문 처리에만 쓰고, 주문 완료 후 1년까지 보관하고 삭제해요.</p>
    <h2>문의</h2><p>개인정보를 보거나 고치거나 지우고 싶으면 아래로 알려 주세요. 개인정보 침해 상담은 국번 없이 118(개인정보침해신고센터)에서 받을 수 있어요.</p>
    <div class="contact-row">${FD.kakao("문의하기")}</div><p class="prv-d">시행일: 2026년 12월 28일</p></main>`;
}''', 1),
 ('  if (name === "contact") return contact();', '  if (name === "contact") return contact();\n  if (name === "privacy") return privacy();', 1),
 ('"주문 코드(예: 4821-KTP)와 휴대폰 번호를 넣어 주세요."', '"주문 코드(예: 4821-KTP)와 주문할 때 정한 비밀번호 4자리를 넣어 주세요."', 1),
])

# ---------------- live.js ----------------
patch('live.js', [
 ('주문 코드(번호 4자리 + 영문) + 휴대폰 번호 (무료 방식 ①)', '주문 코드(번호 4자리 + 영문) + 비밀번호 4자리 (이름·연락처는 받지 않음. 예전 주문은 휴대폰 번호)', 1),
 ('await lookupKey(no, d.contact, d.lkCode)', 'await lookupKey(no, d.pin, d.lkCode)     // 비밀번호는 저장하지 않고 이 값만 저장', 1),
 ('total: d.total, contact: d.contact, test: false,', 'total: d.total, test: false,', 1),
 ('consent: "개인정보 수집·이용 동의",', 'consent: "개인정보 없는 자료 확인",', 1),
 ('''  sec.push(["주문자", [["이름", c.name], ["연락처", c.phone], ...(c.memo ? [["요청 사항", c.memo]] : []), ["개인정보 수집·이용", "동의함"]]]);\n''', '', 1),
 ('total, contact: c.phone, lkCode: makeCode()', 'total, pin: c.pin, lkCode: makeCode()', 1),
 ('customer: {name: c.name, phone: ""}, log: []};', 'customer: {name: "", phone: ""}, log: []};', 1),
 ('(완료 화면용, 연락처는 저장 안 함)', '(완료 화면용, 비밀번호는 저장 안 함)', 1),
 ('이 코드 하나로 결제(스마트스토어 옵션)와 주문 조회를 해요. 캡처하거나 복사해 두세요. 판매자가 문자로도 보내 드려요.',
  "결제할 때 옵션에 이 코드를 적어요. 진행 상황은 <b>이 코드 + 방금 정한 비밀번호 4자리</b>로 '주문 조회'에서 봐요. 문자는 보내지 않으니 꼭 캡처하거나 복사해 두세요.", 1),
 ('<li>확정 금액을 문자로 알려 드려요</li>', "<li>확정 금액이 <b>'주문 조회'</b> 화면에 나와요 — 가끔 들어와 확인해 주세요</li>", 1),
 ('<b>추가 비용</b>을 문자로 알려 드리고, 결제하면 마무리해요', "<b>추가 비용</b>이 '주문 조회' 화면에 나오고, 결제하면 마무리해요", 1),
 ('<li>완성된 3D 파일을 보내 드려요</li>', "<li>완성된 3D 파일을 받는 방법은 '주문 조회' 화면에 안내해 드려요</li>", 1),
 ('<li>완료되면 발송하고 문자로 알려 드려요</li>', "<li>완료되면 발송하고 '주문 조회'가 <b>제작완료</b>로 바뀌어요</li>", 1),
 ('/* ---------- 주문 조회 (주문 코드 + 휴대폰 번호) ---------- */', '/* ---------- 주문 조회 (주문 코드 + 비밀번호 4자리 · 예전 주문은 휴대폰 번호) ---------- */', 1),
 ('''<label class="fd-label" for="lkPh">휴대폰 번호</label><input class="fd-in" id="lkPh" type="tel" inputmode="tel" autocomplete="tel" placeholder="010-1234-5678" value="010-"></div>''',
  '''<label class="fd-label" for="lkPh">비밀번호 4자리</label><input class="fd-in" id="lkPh" type="text" inputmode="numeric" autocomplete="off" maxlength="13" placeholder="주문할 때 정한 숫자"><div class="fd-help" style="margin-top:6px">휴대폰 번호로 접수한 예전 주문은 휴대폰 번호를 넣어 주세요.</div></div>''', 1),
 ('와 휴대폰 번호를 넣어 주세요.");', '와 비밀번호 4자리를 넣어 주세요.");', 1),
 ('주문 코드와 휴대폰 번호를 다시 확인해 주세요. 코드를 잃어버렸다면 오픈채팅으로 알려 주세요.', '주문 코드와 비밀번호를 다시 확인해 주세요. 잊어버렸다면 문의로 알려 주세요.', 1),
 ('''      const idx = Math.max(0, ST.findIndex(s => s[0] === v.status)), when = v.updatedAt || v.createdAt;''',
  '''      const idx = Math.max(0, ST.findIndex(s => s[0] === v.status)), when = v.updatedAt || v.createdAt;
      const wait = idx === 0 && !v.due && /확인 후 안내/.test(v.total || ""), due = +v.due || (idx === 0 && !wait ? wonNum(v.total) : 0), store = FD.settings.smartstoreUrl;
      const payBox = due ? `<div class="lk-pay"><small>지금 결제할 금액</small><b>${won(due)}</b><p>스마트스토어에서 수량 <b>${Math.ceil(due / 100)}개</b>(금액 ÷ 100)로 결제하고, 옵션에 <b>${esc(fullCode(no, cd))}</b>를 적어 주세요.</p>${store ? `<a class="fd-btn primary" href="${esc(store)}" target="_blank" rel="noopener">스마트스토어에서 결제하기 →</a>` : ""}</div>` : "";
      const note = v.note ? `<div class="lk-note"><small>판매자 안내${v.noteAt ? " · " + new Date(v.noteAt).toLocaleDateString("ko-KR", {month: "long", day: "numeric"}) : ""}</small><p>${linkify(v.note)}</p></div>` : "";''', 1),
 ('<p class="fd-st-desc">${ST[idx][2]}</p>', '<p class="fd-st-desc">${wait ? "판매자가 내용을 확인하고 있어요. 금액이 정해지면 이 화면에 나와요. 아직 결제하지 않아도 돼요." : ST[idx][2]}</p>${payBox}${note}', 1),
 ('FD.mountLookup = el => {', 'const linkify = s => esc(s).replace(/https:\\/\\/[^\\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`).replace(/\\n/g, "<br>");\nFD.mountLookup = el => {', 1),
 ('''// 휴대폰 번호 자동 하이픈 (010-1234-5678)
document.addEventListener("input", e => {
  const t = e.target; if (t.type !== "tel") return;
  const d = t.value.replace(/\\D/g, "").slice(0, 11);
''', '''// 비밀번호 칸은 숫자만 · 조회 칸에 예전 휴대폰 번호를 넣으면 자동 하이픈 (010-1234-5678)
document.addEventListener("input", e => {
  const t = e.target;
  if (t.classList.contains("fd-pin")){ const v = t.value.replace(/\\D/g, "").slice(0, 4); if (v !== t.value) t.value = v; return; }
  if (t.id !== "lkPh") return;
  const d = t.value.replace(/\\D/g, "").slice(0, 11);
  if (d.length <= 4){ if (d !== t.value) t.value = d; return; }
''', 1),
 # 관리자
 ('진행 상황: ${SITE_URL} → 주문 조회 (코드 + 휴대폰 번호)', '진행 상황: ${SITE_URL} → 주문 조회 (주문 코드 + 휴대폰 번호)', 1),
 ('function calcHtml(o){', '''// 손님 연락처가 없으므로, 안내는 손님의 '주문 조회' 화면에 올려요
const NOTE_TPL = [
  ["확인 요청", o => `확인할 내용이 있어요. 주문 코드 ${codeOf(o)}와 함께 문의로 알려 주세요: `],
  ["추가 비용", () => "디자인 작업이 길어져 추가 비용이 생겼어요. 위 금액을 결제해 주시면 마무리할게요."],
  ["파일 전달", () => `3D 파일이 완성됐어요. 아래 링크에서 받아 주세요. 출력이 필요하면 첫 화면의 '⚡ 10초 주문'에 이 파일을 올려 주세요.\\n(파일 링크)`],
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
function calcHtml(o){''', 1),
 ('넣고 추가 비용을 문자로 안내</li>', "넣고 저장하면 추가 비용이 손님 조회 화면에 나와요</li>", 1),
 ('학생증이 보이는 5초 이상 영상으로 확인해요.', '학생증 5초 이상 영상으로 확인해요 (이름·얼굴은 가리고 찍도록 안내).', 1),
 ('placeholder="코드·이름·연락처·내용 검색"', 'placeholder="주문 코드·내용 검색"', 1),
 ('    ${smsHtml(o)}\n', '    ${noteHtml(o)}\n    ${smsHtml(o)}\n', 1),
 ('o.weightG || 0, o.printMin || 0, wonNum(o.total)) : ""}', 'o.weightG || 0, o.printMin || 0, wonNum(o.quote ? o.quote.total : o.total)) : ""}', 1),
 ('''const up = {[`orders/${no}/status`]: v}; if (o && o.lk){''', '''const up = {[`orders/${no}/status`]: v, [`orders/${no}/due`]: null}; if (o && o.lk){ up[`lookup/${o.lk}/due`] = null;''', 1),
 ('''await D.set(D.ref(db, `orders/${no}/quote`), r); if (o.lk) await D.update(D.ref(db, `lookup/${o.lk}`), {total: r.total, updatedAt: D.serverTimestamp()}); FD.toast("견적을 저장했어요"); }''',
  '''const due = dueAfterQuote(o, r.total) || null, up = {[`orders/${no}/quote`]: r, [`orders/${no}/due`]: due};
      if (o.lk) Object.assign(up, {[`lookup/${o.lk}/total`]: r.total, [`lookup/${o.lk}/due`]: due, [`lookup/${o.lk}/updatedAt`]: D.serverTimestamp()});
      await D.update(D.ref(db), up); FD.toast(`견적을 저장했어요${o.lk ? (due ? ` · 조회 화면에 결제할 금액 ${won(due)}` : " · 더 받을 금액 없음") : ""}`); }
    else if (act === "note"){ const bx = b.closest(".note"), due = Math.ceil(Math.max(0, +bx.querySelector('[data-n="due"]').value || 0) / 100) * 100 || null, note = bx.querySelector('[data-n="note"]').value.trim() || null;
      const up = {[`orders/${no}/due`]: due, [`orders/${no}/note`]: note, [`lookup/${o.lk}/due`]: due, [`lookup/${o.lk}/note`]: note, [`lookup/${o.lk}/noteAt`]: note ? D.serverTimestamp() : null, [`lookup/${o.lk}/updatedAt`]: D.serverTimestamp()};
      if (due && (o.status || "new") === "new"){ up[`orders/${no}/quote/total`] = won(due); up[`lookup/${o.lk}/total`] = won(due); }   // 결제 전이면 이 금액이 확정 금액
      await D.update(D.ref(db), up); FD.toast(due || note ? "조회 화면에 올렸어요" : "조회 화면에서 지웠어요"); }''', 1),
 ('''  const b = e.target.closest(".ad [data-act]"); if (!b) return;''', '''  const nt = e.target.closest("[data-ntpl]");
  if (nt){ const bx = nt.closest(".note"); bx.querySelector('[data-n="note"]').value = NOTE_TPL[+nt.dataset.ntpl][1](admin.orders[bx.dataset.no]); return; }
  const b = e.target.closest(".ad [data-act]"); if (!b) return;''', 1),
])

# ---------------- live.css ----------------
with open(os.path.join(S, 'live.css'), 'a', encoding='utf-8') as f: f.write('''
/* 비밀번호 4자리 · 조회 화면 안내 · 개인정보 처리방침 */
.fd-pin{letter-spacing:.3em;font-size:20px;font-weight:700}.fd-pin::placeholder{letter-spacing:0;font-size:16px;font-weight:400}
.fd-minor{margin:10px 2px 0;font-size:13px;color:var(--fd-muted)}.fd-minor a,.brand-foot a,.lk-note a{color:var(--fd-accent-text)}
.brand-foot a{font-size:13px;padding:10px;margin-top:2px}
.lk-pay{margin:14px 0;padding:16px;border-radius:14px;border:1px solid var(--fd-accent);background:rgba(41,98,255,.12)}
.lk-pay small,.lk-note small{color:var(--fd-muted);font-size:13px}.lk-pay>b{display:block;font-size:26px;margin:2px 0 6px}.lk-pay p{margin:0 0 12px;font-size:14px}.lk-pay p:last-child{margin:0}
.lk-note{margin:14px 0;padding:14px 16px;border-radius:14px;border:1px solid var(--fd-line)}.lk-note p{margin:4px 0 0;font-size:15px;overflow-wrap:anywhere}
.ad-lb{display:block;font-size:13px;color:var(--fd-muted);margin:10px 0}.ad-lb .fd-in{margin-top:4px}
.prv h2{font-size:17px;margin:26px 0 6px}.prv p,.prv li{font-size:15px;line-height:1.7}.prv ul{margin:0;padding-left:20px}.prv-d{color:var(--fd-muted);margin-top:18px}
''')
