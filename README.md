# 마음결 MaumGyeol 🌊
### 표정과 말의 결을 함께 읽는 시험기간 정서 동반자 AI
**2026 한신대학교 감성컴퓨팅 기말 대체 과제 — 바이브코딩을 활용한 멀티모달 웹 기반 능동적 정서 인터랙션 AI**

> 웹캠 표정(비언어)과 입력 텍스트(언어)를 실시간으로 함께 분석하고, Russell 2D 정서 모델 위에서 현재 상태를 시각화한 뒤,
> 표정–텍스트 **불일치(Incongruence)** 까지 반영해 Gemini 챗봇의 페르소나를 바꾸고, 정서 전환 도구의 **개입 전·후 변화(Affective Loop)** 를 추적합니다.

![overview](docs/screenshots/overview.png)

- **배포 주소:** `https://<GitHub아이디>.github.io/<저장소이름>/` ← 배포 후 수정
- **시연 영상:** (YouTube 일부공개 링크) ← 업로드 후 수정

---

## ✨ 주요 기능

| 구분 | 기능 | 구현 |
|---|---|---|
| 1. 실시간 안면 인식 | 478 랜드마크(468 메쉬 + 10 홍채) 캔버스 오버레이, 메쉬 표시 모드 3단계 | MediaPipe Face Landmarker (VIDEO 모드, GPU→CPU 폴백), `requestAnimationFrame` |
| | **무표정 기준선 보정(30프레임)** | 개인별 평상시 표정값을 빼서 Δ(변화량)로 판정 |
| 2. 6종 감정 분류 | 기쁨·슬픔·놀람·분노·불안·평온 확률 | 52 Blendshape → FACS AU 근사 특징 12개 → 가중 로짓 → Softmax(T=5) |
| 3. Russell 2D 매핑 | Valence–Arousal 좌표, 사분면, 이동 궤적(Trail) | 6감정 확률 × 원형 모델 좌표 기대값 + EMA 평활 |
| 4. 불일치 탐지 | 감정 은폐형(말 +, 표정 −) / 방어적 웃음형(말 −, 표정 +) | 한국어 정서 어휘 사전(부정어·강조어 처리) + 방향·간격 임계값 |
| 5. 동적 페르소나 챗봇 | 위로형 · 차분한 코칭형 · 활력 부여형 · 공명형 · 동반자형 · **심층 공감형** · 안전 우선 | 감정 변수를 System Prompt에 매 턴 주입 → Gemini 2.5 Flash (키 없으면 로컬 규칙 엔진) |
| 6. 정서 전환 도구 | 음악(ISO 원리) · 메뉴 · 컬러 테라피(화면 무드 라이트) · 마음 처방전 · 즉석 시 · 감정 일기 · **4-7-8 호흡** | Gemini 생성 + 로컬 큐레이션 폴백, 호흡 전/후 Arousal 실측 비교 |
| 7. Emotion Timeline | 1초 간격 V/A 시계열 + 개입 이벤트 마커, **개입 전·후 ΔV/ΔA 자동 계산** | HTML5 Canvas (외부 차트 라이브러리 없음) |
| 기타 | System Prompt 실시간 뷰어, CSV 로그 내보내기, 음성 입력(Web Speech API), 위기 표현 감지 시 109 안내 | |

## 🚀 실행 방법

### 1) 로컬에서 바로 실행
`index.html`을 Chrome / Edge로 열면 됩니다. (빌드 과정 없음, 단일 파일)
- 웹캠 사용: **📷 웹캠 시작** → 카메라 권한 허용 → 무표정으로 정면을 보고 **◎ 기준선 보정**
- 카메라 없이 체험: **⚙ 시뮬레이션** → 감정 프리셋 버튼 클릭
- 불일치 데모: **⚡ 불일치 테스트** (시뮬레이션에서 슬픈 표정 + “나 완전 괜찮아, 아무렇지 않아” 자동 전송)
- `index.html?demo=1` 로 열면 안내창 없이 시뮬레이션이 자동 시작됩니다(시연 영상 촬영용).

> 일부 브라우저는 `file://`에서 카메라를 막습니다. 그럴 땐 `python -m http.server 8000` 후 `http://localhost:8000` 으로 여세요.

### 2) Gemini 연동 (선택)
1. [Google AI Studio](https://aistudio.google.com/apikey)에서 API 키 발급
2. 상단 **Gemini API** 칸에 입력 → **저장** → **Gemini 연동** 스위치 ON
3. 기본은 sessionStorage(탭 닫으면 삭제), **이 기기에 저장** 체크 시 localStorage

API 키가 없거나 호출이 실패하면 자동으로 **로컬 규칙 엔진**이 같은 페르소나 규칙으로 응답합니다.

### 3) GitHub Pages 배포
1. GitHub에서 새 저장소 생성 (예: `maumgyeol`) → 이 폴더의 파일을 그대로 업로드 (`index.html`이 루트에 있어야 함)
2. 저장소 **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)`** → Save
3. 1~2분 후 `https://<아이디>.github.io/maumgyeol/` 접속 (GitHub Pages는 HTTPS라 웹캠이 정상 동작)

## 🧠 정서 모델링 요약

```
웹캠 프레임 ─▶ MediaPipe (On-Device, WASM/WebGL) ─▶ 52 Blendshapes
   └─(− 무표정 기준선)─▶ AU 근사 특징 12개 ─▶ 가중 로짓 ─▶ Softmax(T=5) ─▶ 6감정 확률
        └─▶ Σ p_i·(V_i, A_i)  (Russell 원형 좌표) ─▶ EMA ─▶ 표정 V/A
입력 텍스트 ─▶ 한국어 정서 사전(부정어·강조어) ─▶ 텍스트 V/A
표정 V/A + 텍스트 V/A ─▶ 불일치 탐지 / 후기 융합(0.6:0.4) ─▶ 페르소나 선택
   ─▶ 동적 System Prompt ─▶ Gemini ─▶ 응답 · 정서 도구 ─▶ Timeline (개입 전/후 ΔV, ΔA)
```

| 감정 | 주요 Blendshape (AU) | Russell 좌표 (V, A) |
|---|---|---|
| 기쁨/설렘 | mouthSmile(AU12), cheekSquint(AU6) | (+0.75, +0.45) |
| 슬픔/우울 | mouthFrown(AU15), browInnerUp(AU1) | (−0.70, −0.45) |
| 놀람 | jawOpen(AU26), eyeWide(AU5), browOuterUp(AU2) | (+0.15, +0.80) |
| 분노/스트레스 | browDown(AU4), noseSneer(AU9), mouthPress(AU24) | (−0.55, +0.75) |
| 불안/긴장 | eyeWide(AU5), browInnerUp(AU1), mouthStretch(AU20) | (−0.65, +0.45) |
| 평온함 | (중립 바이어스) | (+0.20, −0.25) |

**불일치 규칙:** 텍스트 신뢰도 ≥ 0.45 이고
- 감정 은폐형: 텍스트 V ≥ +0.25, 표정 V ≤ −0.15, (텍스트 V − 표정 V) ≥ 0.6
- 방어적 웃음형: 텍스트 V ≤ −0.25, 표정 V ≥ +0.25, 간격 ≥ 0.6

## 🔒 프라이버시 · 윤리
- 얼굴 영상은 **브라우저 메모리에서만** 처리되며 어떤 서버로도 업로드·저장되지 않습니다.
- Gemini에는 **텍스트와 감정 수치(확률·V/A·불일치 여부)만** 전송합니다. 이미지·랜드마크 좌표는 전송하지 않습니다.
- 세션 로그는 sessionStorage에만 저장되고, CSV는 사용자가 직접 내려받을 때만 파일로 남습니다.
- 첫 실행 시 안내·동의 창, 상단 **전문 상담 대체 불가** 배지, 하단 면책 문구, 위기 표현 감지 시 **자살예방상담전화 109 / 정신건강위기상담 1577-0199** 안내를 제공합니다.

## 🧪 테스트
```bash
node tests/core.test.mjs   # 분류·텍스트 정서·불일치·페르소나·위기 감지 단위 테스트 (35개)
```
결과는 [`tests/test-result.txt`](tests/test-result.txt) 참고. (웹캠 실사용 정확도는 보고서 4장의 자체 시연 테스트 참고)

## 📁 구조
```
├── index.html              # 앱 전체 (HTML + CSS + JS 단일 파일)
├── tests/
│   ├── core.test.mjs       # 핵심 로직 단위 테스트 (index.html의 CORE 영역을 추출해 검증)
│   └── test-result.txt
├── docs/screenshots/       # 보고서용 실행 화면
├── .nojekyll
└── README.md
```

## 🛠 기술 스택
HTML5 · Vanilla JavaScript (ES Modules) · CSS (반응형) · MediaPipe Tasks Vision 0.10.14 (Face Landmarker) · Google Gemini API (`gemini-2.5-flash`) · HTML5 Canvas · Web Speech API (선택)

## 📝 만든 사람 / AI 활용
- 한신대학교 AI·SW 전공 2학년 — 감성컴퓨팅(오석희 교수) 기말 대체 과제
- 생성형 AI 코딩 어시스턴트(Claude)를 활용해 코드 초안을 작성하고, 기획·페르소나·정서 규칙·임계값 조정·테스트는 직접 진행했습니다. (자세한 기여 범위는 보고서 3장)

> ⚠️ 마음결은 정서 보조 도구이며 의료 진단·심리상담·치료를 대체하지 않습니다.
