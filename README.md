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
그림 · 핵심 질문은 그 회차 폴더의 `round.json`에서 읽는다 (`object.strokes` · `intro.coreQuestionLines` · `date` · `colors` · `titleAccent`). 포스터는 여섯 획 그림으로 저절로 그려지고, 표지 색은 발제문으로 넘어가는 장면에 쓴다.

`round.json`이 없거나 직접 다듬고 싶을 때만 `assets/rounds.js`에 적는다. 거기 적은 값이 먼저다.

## 주소

| 주소 | 하는 일 |
|---|---|
| `/` | 위는 필로소피 데이뉴스, 아래는 세 모임의 발제문 포스터 |
| `/#egonuts` · `/#planet` · `/#readers` | 그 모임의 줄로 바로 간다 |
| `/?qr=egonuts/on-avoidance` | 그 회차의 QR 화면을 바로 띄운다. 모임에서 화면에 띄워 둘 때 쓴다 |
| `/?qr=planet` · `/?qr=hub` | 모임 목차 · 이 페이지의 QR |
| `/?qr=…&save=1` | 카카오톡에서 저장하러 다른 브라우저로 넘어온 길. 「한 번 더 눌러 주세요」를 보여 준다 |
| `/questions/` | 질문의 방. 회차의 핵심 질문을 한 화면에 하나씩. `/questions/#planet/on-love`처럼 그 질문부터 열 수 있다 |
| `/about/` | 모임 소개와 그동안의 그림 |

## 필로소피 데이뉴스

첫 화면 위쪽에 한 점을 크게 걸고, 그 아래 띠로 다음 소식이 흘러온다. 큰 이미지를 누르면 그 소식이, 「모두 보기」를 누르면 그날의 소식이 열린다. 철학·전시·프로그램·영화 소식이 하루 3~5건이다.

| 주소 | 하는 일 |
|---|---|
| `/news/` | 가장 최근 날의 소식과 바로 앞날의 벽 |
| `/news/gallery/` | 지금까지의 소식을 날마다 한 벽씩 건 갤러리. 갈래별로 볼 수 있다 |
| `/news/2026-12-25/` | 그날의 소식. 바뀌지 않는 주소라 카톡에는 이 주소를 보낸다 |
| `/news/2026-12-25/3/` | 세부소식 |

`news/` 안의 날짜 폴더, `index.html`, `latest.json`은 **손으로 고치지 않는다**. 「철학모임 뉴스카드 프로젝트」 폴더의 `도구/daynews.py`가 매번 새로 쓴다. 디자인과 움직임은 `news/assets/`의 `news.css`·`news.js`.

## 파일

```
index.html          틀 (머리글 · 데이뉴스 · QR 화면)
assets/rounds.js    모임과 회차 목록  ← 내용은 여기
assets/hub.css      디자인과 색
assets/hub.js       세 줄의 포스터 갤러리 · QR 화면 · 저장
assets/qr.js        QR 만들기 (외부 서비스 없음)
assets/card.js      저장용 QR 카드 1080×1350
assets/strip.js     첫 화면의 큰 뉴스 이미지와 흐르는 띠 (news/latest.json을 읽는다)
assets/leave.js     누른 포스터가 화면 가득 펼쳐지는 장면
assets/rooms.js     질문의 방(questions/)과 모임 소개(about/). 디자인은 rooms.css
assets/draw.js      회차 그림(여섯 획) · 손으로 그은 포스터 · 행성 무늬 · 다섯 색
assets/sync.js      세 목차를 읽어 새 회차 더하기
assets/logo-*.png   로고 (투명 바탕 한 색 — 화면에서 모임마다의 선 색으로 물든다)
og.png · icon-180.png   카톡 미리보기 · 휴대폰 홈 화면 아이콘 (tools/og.js로 다시 만든다)
```

## 로컬에서 보기

```bash
python -m http.server 5182
```

빌드 과정이 없는 정적 페이지다.
