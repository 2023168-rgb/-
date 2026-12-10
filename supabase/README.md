# 공부 퀘스트 AI 문제 생성 연결

## 현재 연결 정보
- Supabase 프로젝트: `jcptogfwkjpdjzxoootj`
- Edge Function: `generate-questions`
- 웹페이지: `study.html`
- AI 모델: `gpt-4o-mini`

웹페이지에는 Supabase Publishable Key만 들어갑니다. 이 키는 공개용 키이며, OpenAI API 키나 Supabase service-role 키를 HTML에 넣으면 안 됩니다.

## 1. OpenAI API 키를 Supabase에 안전하게 등록
OpenAI API 키는 채팅이나 GitHub에 올리지 마세요. 보호자 도움을 받아 API 계정과 결제 설정을 확인한 뒤, Supabase 프로젝트의 Edge Functions Secrets에 `OPENAI_API_KEY` 이름으로 등록하세요.

대시보드에서:
1. Supabase 프로젝트를 엽니다.
2. Edge Functions 또는 Project Settings의 Secrets 메뉴로 이동합니다.
3. 새 secret 이름을 `OPENAI_API_KEY`로 지정하고 OpenAI API 키를 값으로 입력합니다.
4. 저장합니다.

CLI를 사용할 수 있다면 프로젝트 루트에서:
```bash
supabase link --project-ref jcptogfwkjpdjzxoootj
supabase secrets set OPENAI_API_KEY=실제_API_키
supabase functions deploy generate-questions
```

## 2. 함수 배포
이 저장소의 `supabase/functions/generate-questions/index.ts` 파일을 Supabase Edge Function으로 배포합니다. `supabase/config.toml`은 해당 함수의 JWT 검증 설정을 지정합니다.

## 3. 확인
배포 후 GitHub Pages에서 `study.html`을 열고 과목 → 학년 → 학기 → 난이도를 선택한 뒤 퀘스트를 시작합니다. 버튼이 "AI가 문제 만드는 중..."으로 바뀐 다음 10문제가 나오면 연결된 것입니다.

## 주의
- 현재 공개 웹페이지에서 호출하는 함수이므로 실제 공개 전에 요청 횟수 제한과 비용 통제를 추가하세요. Publishable Key만으로 사용자를 인증하는 것은 아닙니다.
- 초등 3~6학년은 아이스크림미디어 교과서 주제와 교육과정에 맞춘 독창적 문제를 지향합니다. 학교별 채택 교과서와 학기별 진도는 다를 수 있어 특정 교과서의 정확한 페이지·문항을 보장하지 않습니다.
- 교과서 문장이나 기존 문제를 복사하지 않고 새 문제를 생성합니다.
- 중학교는 국가 교육과정 기준으로 생성합니다.
