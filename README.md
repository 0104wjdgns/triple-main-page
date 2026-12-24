# 트리플 메인 페이지

https://triple-main-page.vercel.app/

세 모임의 웹 발제문을 한 장에 모은 첫 화면. 링크마다 QR 코드를 크게 띄우고 이미지로 저장할 수 있다.

| 모임 | 목차 | 저장소 |
|---|---|---|
| 에고너츠 | https://egonuts-stack-app.vercel.app/ | `egonuts-stack-app` |
| 철학의 별 | https://planet-of-philosophy-kr.vercel.app/ | `planet-of-philosophy` |
| 타우마제인 리더스클럽 | https://thaumazein-readersclub.vercel.app/ | `thaumazein-readersclub` |

발제문은 여기에 없다. 이 페이지는 세 저장소의 회차로 가는 길만 보여 준다.

## 새 회차가 생기면

**할 일이 없다.** 평소처럼 그 모임의 첫 화면(루트 `index.html`) 목록에 한 줄을 넣고 올리면, 이 페이지가 열릴 때 목록을 읽어 저절로 더한다.
색 · 그림 · 핵심 질문은 그 회차 폴더의 `round.json`에서 읽는다 (`colors.main` · `colors.point` · `object.strokes` · `intro.coreQuestionLines` · `date`).

`round.json`이 없거나 직접 다듬고 싶을 때만 `assets/rounds.js`에 적는다. 거기 적은 값이 먼저다.

## 주소

| 주소 | 하는 일 |
|---|---|
| `/` | 세 모임 목록. 휴대폰은 2주 안에 모임이 있는 폭부터 보인다 |
| `/#egonuts` · `/#planet` · `/#readers` | 휴대폰에서 그 모임 폭부터 |
| `/?qr=egonuts/on-avoidance` | 그 회차의 QR 화면을 바로 띄운다. 모임에서 화면에 띄워 둘 때 쓴다 |
| `/?qr=planet` · `/?qr=hub` | 모임 목차 · 이 페이지의 QR |

## 파일

```
index.html          틀 (머리글 · 탭 · QR 화면)
assets/rounds.js    모임과 회차 목록, 모임 색  ← 내용은 여기
assets/hub.css      디자인
assets/hub.js       목록 그리기 · 폭 넘기기 · QR 화면 · 저장
assets/qr.js        QR 만들기 (외부 서비스 없음)
assets/card.js      저장용 QR 카드 1080×1350
assets/draw.js      회차 그림(여섯 획)과 색 계산
assets/sync.js      세 목차를 읽어 새 회차 더하기
assets/logo-*.png   로고 (투명 바탕 한 색 — 화면에서 모임 색으로 물든다)
og.png · icon-180.png   카톡 미리보기 · 휴대폰 홈 화면 아이콘 (tools/og.js로 다시 만든다)
```

## 로컬에서 보기

```bash
python -m http.server 5182
```

빌드 과정이 없는 정적 페이지다.
