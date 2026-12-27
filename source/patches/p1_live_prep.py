D = '/home/user/formdot-site/src/'
def rep(fn, a, b):
    s = open(D + fn).read(); assert s.count(a) == 1, (fn, s.count(a), a[:80]); open(D + fn, 'w').write(s.replace(a, b))

# core: 실제 모드 준비 (주문 사본 저장, 첨부 파일 접근, 학생 영상)
rep('core.js', "  remove(no){ this.save(this.all().filter(o => o.no !== no)); },",
 "  remove(no){ this.save(this.all().filter(o => o.no !== no)); },\n  put(o){ const list = this.all().filter(x => x.no !== o.no); list.unshift(o); this.save(list); const my = LS.get(\"fdr_my\", []); LS.set(\"fdr_my\", [o.no, ...my.filter(n => n !== o.no)].slice(0, 20)); },")
rep('core.js', "const FILES = {};      // 화면에서 고른 파일 (데모: 이름·크기만 저장)", "const FILES = FD.FILES = {};      // 화면에서 고른 파일 (데모: 이름·크기만 저장 · 실제 모드: 함께 전송)")
rep('core.js', "  const S = {on: false, ok: false};", "  const S = FD.lastStudent = {on: false, ok: false, file: null};")
rep('core.js', "    const sec = await FD.videoSeconds(f); S.ok = sec == null || sec >= FD.settings.studentMinSec;", "    const sec = await FD.videoSeconds(f); S.ok = sec == null || sec >= FD.settings.studentMinSec; S.file = S.ok ? f : null;")

# 시안 C: 접수를 기다렸다가 완료 화면으로
rep('concept-c-guided.html', '''    if (q.kind === "contact"){ const c = FD.validate($("#cf"), FD.CONTACT.slice(0, 2), "cc"); if (!c || !FD.checkConsent("cc")) return; st.quote = FD.calc(st);
      const o = FD.finish(st, c); J = null; location.hash = "#/done/" + o.no; return; }''',
'''    if (q.kind === "contact"){ const c = FD.validate($("#cf"), FD.CONTACT.slice(0, 2), "cc"); if (!c || !FD.checkConsent("cc")) return; st.quote = FD.calc(st);
      nx.disabled = true; nx.textContent = "접수하는 중…";
      Promise.resolve().then(() => FD.finish(st, c, msg => nx.textContent = msg)).then(o => { J = null; location.hash = "#/done/" + o.no; })
        .catch(err => { console.error(err); nx.disabled = false; nx.textContent = "다시 시도하기"; FD.toast(err.userMsg || "접수하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); });
      return; }''')
# 학생 할인 강조
rep('concept-c-guided.html', '''      <button class="fd-btn primary big" id="start">시작하기 · 약 1분</button>''',
 '''      <button class="fd-btn primary big" id="start">시작하기 · 약 1분</button>
      <button class="stu-pill" id="stuPill" type="button">🎓 학생이면 모든 금액 <b>${Math.round(FD.settings.studentRate * 100)}% 할인</b></button>''')
rep('concept-c-guided.html', '''  $("#start").onclick = () => startJourney();''',
 '''  $("#start").onclick = () => startJourney();
  $("#stuPill").onclick = () => { FD.toast(`주문 마지막 단계에서 학생증이 보이는 ${FD.settings.studentMinSec}초 영상을 올리면 할인돼요`); setTimeout(() => startJourney(), 900); };''')
rep('concept-c-guided.html', '''      <div class="ghost-row" style="justify-content:flex-start"><button class="fd-btn ghost sm" id="cp">견적 복사</button>''',
 '''      ${!st.student && st.quote.total ? `<div class="stu-tip">🎓 학생이면 <b>${won(st.quote.total * (1 - FD.settings.studentRate))}</b> · ${Math.round(FD.settings.studentRate * 100)}% 할인 <small>(다음 단계에서 학생 인증)</small></div>` : ""}
      <div class="ghost-row" style="justify-content:flex-start"><button class="fd-btn ghost sm" id="cp">견적 복사</button>''')
rep('concept-c-guided.html', '''.page{max-width:560px;margin:0 auto;padding:20px 20px 80px}''',
 '''.stu-pill{display:inline-flex;gap:6px;align-items:center;margin-top:14px;padding:11px 18px;border-radius:99px;border:1.5px solid #f2c94c;background:#fff8e1;color:#7a5600;font:700 15px var(--fd-font);cursor:pointer}
.stu-pill b{color:#b07800}
.stu-tip{margin-top:12px;padding:11px 14px;border-radius:14px;background:#fff8e1;border:1px solid #f2d27a;color:#6b4c00;font-size:14px}.stu-tip b{color:#9a6a00}.stu-tip small{display:block;margin-top:2px;opacity:.8}
.fd-stu{border-color:#f2d27a;background:#fffbea}
.page{max-width:560px;margin:0 auto;padding:20px 20px 80px}''')
# 화면 바뀔 때 운영용 보강 훅, 조회 안내 문구
rep('concept-c-guided.html', 'addEventListener("hashchange", route); route();\n</script>',
 'const go = window.rerender = () => { route(); FD.afterRoute && FD.afterRoute(location.hash.split("/")[1] || ""); };\naddEventListener("hashchange", go); go();\n</script>')
rep('concept-c-guided.html', '<p class="why" style="color:var(--fd-muted)">주문번호와 휴대폰 번호를 넣으면 인증번호를 보내 드려요.</p>',
 '<p class="why" style="color:var(--fd-muted)">${FD.LIVE ? "주문 코드(예: 4821-KTP)와 휴대폰 번호를 넣어 주세요." : "주문번호와 휴대폰 번호를 넣으면 인증번호를 보내 드려요."}</p>')
print("p1 ok")
