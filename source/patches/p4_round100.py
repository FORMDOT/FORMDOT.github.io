D = '/home/user/formdot-site/src/'
def rep(fn, a, b):
    s = open(D + fn).read(); assert s.count(a) == 1, (fn, s.count(a), a[:70]); open(D + fn, 'w').write(s.replace(a, b))
# 손님에게 보이는 금액은 모두 100원 단위 올림 (스마트스토어 1개=100원 결제용)
rep('core.js', 'FD.printPrice = (mat, g, m) => {', 'const c100 = FD.c100 = n => Math.ceil(Math.round(n) / 100) * 100;   // 100원 단위 올림\nFD.printPrice = (mat, g, m) => {')
rep('core.js', '''  const total = FD.printPrice(o.mat, g, min);
  const final = student ? total * (1 - S.studentRate) : total;''', '''  const total = c100(FD.printPrice(o.mat, g, min));
  const final = student ? c100(total * (1 - S.studentRate)) : total;''')
rep('core.js', '''  const lines = [{label: `디자인 기본비 (${fmtMin(S.baseMin)} 포함)`, amount: base * k}];
  if (fee > base) lines.push({label: `예상 추가 비용 (예상 작업 ${fmtMin(min)}, 나중에 결제)`, amount: (fee - base) * k});''', '''  const now = c100(base * k), est = Math.max(now, c100(fee * k));
  const lines = [{label: `디자인 기본비 (${fmtMin(S.baseMin)} 포함)`, amount: now}];
  if (est > now) lines.push({label: `예상 추가 비용 (예상 작업 ${fmtMin(min)}, 나중에 결제)`, amount: est - now});''')
rep('core.js', '${won(S.stepFee * k)}의 추가 비용', '${won(c100(S.stepFee * k))}의 추가 비용')
rep('core.js', 'payNow: true, total: base * k, est: fee * k,', 'payNow: true, total: now, est,')
rep('concept-c-guided.html', '<b>${won(st.quote.total * (1 - FD.settings.studentRate))}</b>', '<b>${won(FD.c100(st.quote.before * (1 - FD.settings.studentRate)))}</b>')
rep('live.js', 'const design = FD.designFee(o.type, dmin), print = (g || m) ? FD.printPrice(mat, g, m) : 0, sub = design + print, final = stu ? sub * (1 - S.studentRate) : sub;',
 'const design = FD.designFee(o.type, dmin), print = (g || m) ? FD.c100(FD.printPrice(mat, g, m)) : 0, sub = design + print, final = FD.c100(stu ? sub * (1 - S.studentRate) : sub);')
rep('live.js', '<p class="ad-f">출력비 = (재료비 + 기계 사용료 + 기본비) × ${S.margin}</p>', '<p class="ad-f">출력비 = (재료비 + 기계 사용료 + 기본비) × ${S.margin} → 100원 단위 올림</p>')
rep('live.js', '4.7g·17분 → <b>${won(ex)}</b>', '4.7g·17분 → <b>${won(FD.c100(ex))}</b>')
rep('live.js', '<li>모든 금액에서', '<li>모든 금액에서') if False else None
print("p4 ok")
