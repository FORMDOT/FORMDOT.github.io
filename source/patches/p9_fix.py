"""요청 사항 저장 · 작은 화면 메뉴 · 파일 없는 주문의 빈 파일 버튼"""
import os
S = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src')
p = os.path.join(S, 'live.js'); s = open(p, encoding='utf-8').read()
for a, b in [
 ('  const fee = q.total != null ? won(q.total) : "";', '  if (c.memo) sec.push(["요청 사항", [["내용", c.memo]]]);\n  const fee = q.total != null ? won(q.total) : "";'),
 ('valsOf(o.attachments) : [{name', 'valsOf(o.attachments) : (o.type || "file") !== "file" && !o.chunks ? [] : [{name'),
]:
    assert s.count(a) == 1, a; s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s)
with open(os.path.join(S, 'live.css'), 'a', encoding='utf-8') as f: f.write('''.top .r a{white-space:nowrap}
@media (max-width:385px){.top .r{gap:0}.top .r a{padding-left:7px;padding-right:7px;font-size:13px}}
''')
