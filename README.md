# ABC 아일랜드

영어를 처음 만나는 초등학생을 위한 DAY 01 「누구의 공일까?」. 고양이에게 공을 돌려주는 이야기 안에서 알파벳, 단어 여섯 개와 자기소개를 연습한다. Next.js App Router, TypeScript, Canvas와 Web Audio를 사용한 로컬 정적 앱이다.

## 실행

Node.js 24와 npm을 사용했다. 정적 빌드 확인용 명령에는 Python 3도 필요하다.

```powershell
npm ci
npm run dev
```

개발 서버는 http://localhost:3000 이다. 체험용 빌드는 아래와 같이 실행한 뒤 http://127.0.0.1:4317 에서 연다. 이미 서버가 실행 중이면 해당 주소를 바로 연다. 주소나 브라우저가 바뀌면 진도 저장 공간도 달라진다.

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

환경 변수, API 키, 로그인은 필요 없다. 일반 실행 중에는 제작 도구를 실행할 필요가 없다. 마이크는 localhost, 루프백 주소 또는 HTTPS에서 동작하며 거부해도 말하기를 진행할 수 있다.

## 첫날 진행

- 알에서 공이 튀어나오면 코코와 Hello! 또는 Hi!로 인사한다. 장면마다 자막, 이전·다음 대사, 일시정지와 처음부터 보기를 지원한다.
- Aa로 apple과 ant, Bb로 ball과 banana, Cc로 car와 cat을 만난다. 글자 이름과 단어의 첫소리를 듣고 대소문자를 직접 쓴다. 짝 찾기 여섯 문제 뒤에 쉴 수 있다.
- 이름을 묻고 답한다. 5초 동안 말하고 녹음한 경우 자기 목소리와 코코의 발음을 비교한다. 녹음은 기기에서만 잠시 쓰고 화면을 벗어날 때 해제한다.
- 파도에서 세 물건을 구하고, 다른 그림을 보고 apple, ball, cat을 먼저 말한다. 말하기 기록은 아이가 직접 고른다.
- 그림 듣기 6문제, 대소문자 3문제, 첫소리 3문제 후 혼자 이름을 말한다. 선택 문제는 첫 시도를 기록하고 틀린 항목을 다시 낸다.
- 작별 인사 후 알을 세 번 두드린다. 다음 이야기 예고까지 마치면 별 5개와 보호자 기록이 보인다. 한 번 마친 미션을 다시 해도 기존 결과와 보상을 유지한다.

브라우저 저장소의 abc.island.day01.v2에 활동 단위로 기록한다. 쓰기 도중 종료하면 해당 두 글자의 시작으로 돌아간다. 별도 쓰기 코너와 구버전 진도를 분리했다. 15분은 설계 목표이며 아이가 답하고 쓰는 시간에 따라 달라진다. DAY 01부터 DAY 07까지 첫 주 수업을 제공한다.

## 파일과 음성

- src/lib/course.ts에 수업 순서와 평가 구성이, src/lib/day-lines.json에 음성·자막 공통 대본이 있다. src/app/page.tsx가 미션과 기록을 연결한다.
- src/components/movie.tsx, practice.tsx, writing.tsx에서 각각 영화, 선택과 말하기, 필기를 처리한다. src/lib/audio.ts의 재생 시각과 파형, visemes.ts의 입술 모양을 stage.ts에서 함께 사용한다.
- concepts/rig/day01.md와 day*.png에 이번 원화와 프롬프트가 있다. node tools/day-art.mjs로 public/art 아래 장면, 소품, 말하기용 new- 그림과 평가용 quiz- 그림을 만든다.
- 앱에서는 public/day01의 Gemini 음원 59개를 사용한다. 일반 재생과 빌드에는 키가 필요 없다. 기존 체험판용 tools/gemini.mjs의 activate 작업은 구버전용이다.
- 제작용으로만 .env.local의 GEMINI_API_KEY를 사용한다. node --env-file=.env.local tools/day-voices.mjs 명령은 저장된 원본이 없으면 Gemini 요청을 보내므로 비용과 사용 한도를 먼저 확인한다. 대사는 캐릭터별 한 묶음이다. 기존 묶음은 output/gemini/day01-new에서 재사용한다.
- python tools/day-pack.py 실행에는 NumPy와 원본 WAV 세 개가 필요하다. 분할 시각과 입 모양은 현재 녹음 기준이다. 재합성할 경우 문장 경계와 입 모양 타이밍을 다시 들어 보고 조정한다.

## 브라우저 검증

Chrome과 4317 정적 서버가 실행 중일 때 사용한다. 가상 마이크와 터치 에뮬레이션을 사용한다. --fast는 긴 영화에서 다음 대사 버튼을 이용한다.

```powershell
node tools/day-qa.mjs
node tools/day-qa.mjs --mobile
node --experimental-strip-types tools/day-exam.mjs
node --experimental-strip-types tools/day-exam.mjs --mobile
node tools/day-capture.mjs
node tools/writing-preview.mjs
```

화면은 output/playwright에, 첫 장면 영상은 output/day-01-opening.webm에 저장한다. 영상에는 캔버스와 소리가 들어가며 하단 자막과 조작 영역은 웹 화면에서 확인한다.

## 알파벳 쓰기

홈의 알파벳 쓰기 또는 [쓰기 코너](http://127.0.0.1:4317/#writing)에서 시작한다. 오늘 쓰기는 Aa Bb Cc를 1회씩 연습하고 대소문자 짝을 고른다. 자유 연습은 대소문자 52자를 제공한다. 설정과 진도는 이 브라우저의 abc.handwriting.v1에 저장하며 필기 원본은 남기지 않는다. A·B·C는 Gemini, 나머지 자유 연습용 글자는 기존 Zira 음성이다. 쓰기판은 300 단위 기준 대문자 34, 소문자 27 두께로 그리고 파란 색연필 질감을 적용한다. 손글씨 안내 경로와 판정은 src/lib/letters.ts에 있다. Chrome과 로컬 서버를 실행한 상태에서 node tools/writing-desktop.mjs와 node tools/writing-mobile.mjs로 브라우저 검사를 실행할 수 있다.

## DAY 02 이미지와 수업
- Google Flow에서 호랑이·텐트·지도·돗자리의 학습용, 평가용 및 동작용 투명 소품 원화를 만들고 보관했다.
- Tt와 Mm을 각각 쓰고 tiger, tent, map, mat을 듣는다. cat의 마지막 글자와 mat의 첫 글자를 찾고 "What’s this?"와 "It’s a cat."을 연습한다.
- Gemini 22개 대사 원본을 캐릭터별 세 번 생성해 분할했다. 대사 재생에 따라 캐릭터의 입과 몸이 움직이며 소품과 단어가 등장한다.
- 완료된 DAY 01의 다음 날 DAY 02 버튼이 열린다. 중간에 쉬고 같은 기기에서 이어서 할 수 있다.

DAY 02의 cat·mat에서는 각 글자를 눌러 소리를 듣거나, 소리를 차례로 듣고 단어를 이어 읽을 수 있다. DAY 02를 이미 마쳤다면 완료 화면의 cat·mat 다시 연습 버튼에서 이용할 수 있다.

## DAY 03 보물 지도
- S·s, P·p를 직접 쓰고 sun, sock, pig, pan을 듣고 찾는다.
- map을 먼저 읽고 지도 그림을 고른다. 돼지를 발견한 뒤 I see a pig.를 말해 본다.
- DAY 02를 마친 다음 날 열린다. 이전 완료 기록에는 완료 날짜가 없어 이미 완료한 경우에는 바로 열린다.

## DAY 04 곤충 탐정
- I·i, N·n을 쓰고 ink, insect, net, nest를 듣고 찾는다.
- Is it a cat?에 Yes, it is. 또는 No, it isn't.로 답한다.
- pan과 pin의 가운데 모음을 비교하고 그림과 연결한다.
- DAY 03을 마친 다음 날 열린다. 이전 완료 기록에 날짜가 없으면 바로 열린다.


## DAY 05 섬의 동물원

- Dd·Oo 쓰기와 dog, duck, ox, octopus를 익히고 좋아하는 동물을 I like cats/dogs로 표현한다.
- mat, sit, pot을 직접 읽고 낱소리를 차례로 듣거나 글자를 눌러 다시 듣는다.
- DAY 04를 마친 다음 날 열린다. 과거 완료 기록에 날짜가 없으면 바로 열린다.
- Google Flow 그림과 Gemini 캐릭터 음성을 사용한다. 입 모양은 음성 파형과 대사 구간에 맞춘 근사 애니메이션이다.


## DAY 06·07 첫 주 마무리

- DAY 06은 가게 주인과 손님 역할을 바꾸며 부탁하고 물건을 건네고 감사하는 표현을 익힌다. cat·mat·map의 소리를 듣고 글자 카드를 고른다.
- DAY 07은 이름 묻기와 자기소개, 부탁 듣고 건네기, 작별을 복습한다. cat·map·cap은 그림 없이 먼저 읽어 보고 뜻을 그림으로 고른다. cap 낱소리 이어 읽기도 연습한다.
- 아이가 직접 선택한 읽기 도움 여부와 뜻을 첫 시도에 고른 결과를 구분해 기록한다. 음성 발음 점수는 자동으로 매기지 않는다.
- 이전 회차의 완료일 다음 날 열린다. 완료일이 없는 기존 DAY 05 완료 기록은 즉시 열리며, 완료한 수업을 다시 해도 다음 수업의 개방 상태는 보존한다.
