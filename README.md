# ABC 아일랜드

영어를 처음 만나는 아이를 위한 DAY 01 「알 속에서 누가 말했지?」. 만날 때 쓰는 Hello!와 작별할 때 쓰는 Bye!를 듣고 말하는 하루치 로컬 체험판이다.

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

1. 모험 시작을 눌러 수업을 연다. 위쪽 홈에서 돌아오면 활동 단위로 이어진다. 영화 안에서는 이전·다음 대사, 일시정지, 처음부터, 자막을 지원한다.
2. 두 그림 중 들은 장면을 선택하고, 보통·느린 발음과 자기 목소리를 비교한다. 녹음은 5초 이내이며 화면을 나가거나 단어를 바꾸면 삭제된다. 발음 점수는 산출하지 않는다.
3. 서핑과 복습에서 스피커 영역은 선택지 소리만 들려주며 영어 글자 영역은 답을 제출한다. 리듬 파티는 창작 반주에 맞춘 콜 앤드 리스폰스 챈트다.
4. 일곱 미션을 마치면 알을 세 번 눌러 모모를 만나고 완료한다. 같은 기기에서 새로 고침해도 기록이 남는다. 새 진도는 DAY 01 하나다. 일자가 바뀌면 다음 이야기가 준비 중이라는 안내를 표시한다.

## 구성

- src/app에는 화면, 레이아웃과 반응형 CSS가 있다. Next.js App Router와 TypeScript, Tailwind CSS를 사용한다.
- src/components에는 수업 플레이어, 녹음, 문제, 서핑, 보상이 있다.
- src/lib/audio.ts는 음원과 반주를 예약한다. stage.ts는 같은 시계로 캐릭터의 신체, 입, 눈, 제스처와 장면을 그린다. progress.ts는 localStorage에 미션 번호, 완료 목록, 최초 완료일을 보관한다.
- concepts에는 최초 콘셉트와 내장 이미지 생성 도구로 만든 추가 원화, 프롬프트가 있다. public/art와 public/audio에는 앱이 읽는 WebP와 MP3를 넣었다.
- tools/pack.mjs는 원화 시트에서 질감과 표정별 스프라이트를 만든다. 재생성은 npm run art로 한다.
- src/lib/lines.json이 화면과 Gemini 음성 생성에 함께 쓰이는 대본이다. src/lib/voice.json에서 활성 음성 세트를 지정한다. 최초 로컬 시연용 MP3는 Edge TTS로 제작했으며 상용 배포 권리를 확인하지 않았다.

## Gemini 음성 제작

[Google의 공식 TTS 안내](https://ai.google.dev/gemini-api/docs/speech-generation)에 따라 Gemini 3.8 Flash TTS의 v1beta Interactions REST API를 제작 도구에서만 호출한다. 서비스 계정별 [사용료](https://aistudio.google.com/docs/pricing#gemini-3.8-flash-tts)를 먼저 확인한다. 단순 재생이나 녹음, 앱 빌드로는 API를 호출하지 않는다.

1. [Google AI Studio](https://aistudio.google.com/api-keys)에서 발급한 키를 프로젝트 루트의 .env.local에 GEMINI_API_KEY 값으로 저장한다. 파일이 없으면 .env.example을 복사한다. 클라이언트용 환경 변수로 지정하지 않는다.
2. `npm run voices -- plan`은 네트워크 호출 없이 대사 수를 보여준다.
3. `npm run voices -- sample`은 대본의 start, pop, hello만 생성한다. output/gemini/sample.html에서 세 캐릭터의 발음과 연기를 비교한다.
4. `npm run voices -- all`은 샘플을 재사용하고 필요할 때 최대 45개를 순차 생성한다. sample과 all에서만 Google에 대본과 연기 지시가 전달된다. 중단 시 같은 명령으로 누락분을 이어 만든다. 자동 재시도는 하지 않는다. 대사별 지시는 tools/gemini.mjs에 있다.
5. output/gemini/all.html에서 원문 일치, 발음, 속도, 연기를 직접 확인한다. 자동 검사는 WAV 규격과 무음, 길이, 파일 누락을 점검한다. 의미나 발음의 정확성을 보장하지 않는다.
6. `npm run voices -- activate`는 모든 파일을 검사하고 별도 폴더에 복사한 다음 활성 음성 세트 설정을 교체한다. `npm run build` 후 브라우저를 새로 고친다. 이전 MP3는 보존된다. 음성 파일별로 재생 길이와 입 모양을 다시 계산한다. 영상을 새로 받으려면 재녹화한다.

## 브라우저 검증

Chrome 설치와 정적 서버 실행 후 다음을 사용한다. 녹음 테스트는 브라우저의 가상 오디오 장치로 수행한다.

```powershell
node tools/smoke.mjs
node tools/flow.mjs
node tools/capture.mjs
```

앞의 두 명령은 output/playwright에 화면을 저장한다. 마지막 명령은 첫 수업의 캔버스와 앱 음성을 output/lesson.webm에 실시간으로 녹화한다. UI와 별도 자막 영역은 녹화되지 않는다. 체험판 검토 이후 실제 아동 관찰과 원어민 검수, 실기기 테스트를 거쳐 추가 일차와 개방 규칙을 확장할 예정이다.
