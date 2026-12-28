#!/usr/bin/env python3
"""FORMDOT 운영 사이트 조립: src/ → dist/index.html (+ 로고·아이콘)"""
import os, shutil
R = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(R, 'src'); OUT = os.environ.get('FD_OUT', os.path.join(R, 'dist'))
rd = lambda f: open(os.path.join(S, f), encoding='utf-8').read()
html = rd('concept-c-guided.html')
head = '''<title>FORMDOT. · 아이디어를 형태로.</title>
<meta name="description" content="형태의 시작, 상상을 현실로. 3D 파일이 없어도 몇 가지만 답하면 견적이 바로 나와요. 3D 프린팅 · 3D 모델링 · 단체 제작 · 학생 15% 할인.">
<meta property="og:type" content="website"><meta property="og:title" content="FORMDOT. · 아이디어를 형태로.">
<meta property="og:description" content="형태의 시작, 상상을 현실로. 몇 가지만 답하면 견적이 바로 나와요.">
<meta property="og:image" content="https://formdot.github.io/og.png"><meta property="og:url" content="https://formdot.github.io/">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="manifest" href="manifest.webmanifest">'''
html = html.replace('<title>FORMDOT · C 안내형 여정</title>', head)
html = html.replace('<meta name="theme-color" content="#f5f6f8">', '<meta name="theme-color" content="#0b0c0e">')
css = '<style>\n' + rd('core.css') + '\n</style>'
html = html.replace('<!--@@CORE_CSS@@-->', css)
# 시안 고유 스타일 뒤에 운영 테마
i = html.index('</head>'); html = html[:i] + '<style>\n' + rd('live.css') + '</style>\n' + html[i:]
js = '<script>\n' + rd('engine.js') + '\n' + rd('core.js') + '\n' + rd('check.js') + '\n</script>\n<script>\n' + rd('live.js') + '\n</script>'
html = html.replace('<!--@@CORE_JS@@-->', js)
assert '@@' not in html
os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)
A = os.path.join(R, 'assets')
for f in os.listdir(A): shutil.copy(os.path.join(A, f), os.path.join(OUT, f))
print('built', len(html), 'bytes →', OUT)
