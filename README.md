# FORMDOT

3D 프린팅·3D 모델링 주문 사이트 — https://formdot.github.io

- `index.html` : 운영 사이트 (손님 화면 + 관리자 `#/admin`)
- `clock/` : 시계 만들기 (로고 사진·색 테마 변경, 이미지 저장)
- `source/` : 원본 소스. `python3 source/build.py` 로 다시 조립 (`FD_OUT=. ` 로 저장소 루트에 출력)
- `source/firebase-rules.json` : Firebase Realtime Database 보안 규칙 (콘솔 → Realtime Database → 규칙에 붙여넣고 게시)
