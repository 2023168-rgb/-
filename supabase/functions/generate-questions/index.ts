// Supabase Edge Function: generate-questions
// Required Supabase secret: OPENAI_API_KEY
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://2023168-rgb.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST 요청만 지원해." }, 405);

  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) return json({ error: "Supabase에 OPENAI_API_KEY 시크릿을 먼저 등록해야 해." }, 503);

  try {
    const body = await req.json();
    const subject = String(body.subject ?? "");
    const grade = Number(body.grade);
    const semester = Number(body.semester);
    const difficulty = String(body.difficulty ?? "");
    const count = Number(body.questionCount ?? 10);
    const subjects = ["수학", "국어", "사회", "과학", "영어"];
    const difficulties = ["이지", "보통", "하드", "인세인"];

    if (!subjects.includes(subject) || !Number.isInteger(grade) || grade < 1 || grade > 9 ||
        ![1, 2].includes(semester) || !difficulties.includes(difficulty) || count !== 10) {
      return json({ error: "과목, 학년, 학기, 난이도 설정이 올바르지 않아." }, 400);
    }

    const gradeLabel = grade <= 6 ? `초등학교 ${grade}학년` : `중학교 ${grade - 6}학년`;
    const curriculum = grade <= 8 ? "2022 개정 교육과정" : "2015 개정 교육과정";
    const systemPrompt = `너는 한국 학교 교육과정에 맞춘 학습 퀴즈 출제 전문가야.
학생이 풀 수 있는 독창적인 객관식 문제 10개를 만들어.
반드시 다음 조건을 지켜:
- 지정된 학년·학기·과목에서 실제로 학습할 법한 핵심 개념과 수준을 벗어나지 마.
- 학년이 올라갈수록 개념과 사고 수준이 자연스럽게 높아져야 해. 다른 학년 내용을 섞지 마.
- 이지=핵심 개념과 기초 확인, 보통=개념 적용과 이유 설명, 하드=자료 해석·비교·오개념 분석, 인세인=여러 개념을 연결하는 심화 추론. 단, 해당 학년 교육과정 범위를 넘는 선행학습은 금지.
- 10문제는 서로 다른 개념·상황을 다루고 질문 문장만 바꾼 중복 문제를 만들지 마.
- 선택지는 정확히 4개, 모두 서로 달라야 해. 정답은 하나만 존재해야 해.
- 정답 인덱스(answerIndex)는 0부터 3까지의 정수야.
- 해설은 학생 눈높이의 자연스러운 한국어로 핵심 풀이를 설명해.
- 교과서 문장, 지문, 삽화 설명, 문제, 선택지를 그대로 복제하지 마. 저작권이 있는 교재를 재현하지 말고, 교육과정과 단원 주제를 참고해 새 문제를 작성해.
- 초등 3~6학년은 아이스크림미디어 교과서에서 다루는 주제와 어울리도록 하되, 학교별 교과서 채택·진도 차이가 있으므로 특정 교과서의 정확한 쪽수나 단원이라고 주장하지 마.
- 초등 1~2학년은 통합교과의 발달 수준을 고려하고, 사회·과학의 분리된 중학년 교과 개념을 억지로 넣지 마.
- 중학교는 국가 교육과정의 학년 수준에 맞춰 출제하고, 특정 출판사 교과서 내용이라고 주장하지 마.
- 수학은 계산 과정과 정답이 반드시 일치하는지 검산해.
- 설명이나 머리말 없이 JSON 객체만 반환해.`;

    const userPrompt = `과목: ${subject}
학년: ${gradeLabel}
학기: ${semester}학기
난이도: ${difficulty}
교육과정 기준: ${curriculum}
문제 수: 정확히 10개

출력 형식:
{"questions":[{"question":"문제","choices":["선택지1","선택지2","선택지3","선택지4"],"answerIndex":0,"explanation":"해설"}]}`;

    const aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.85,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    const aiData = await aiResponse.json();
    if (!aiResponse.ok) {
      console.error("OpenAI request failed", aiData?.error?.message ?? aiResponse.status);
      return json({ error: "AI 문제 생성 서비스에 문제가 생겼어. 잠시 후 다시 시도해 줘." }, 502);
    }

    const content = aiData?.choices?.[0]?.message?.content;
    if (typeof content !== "string") return json({ error: "AI 응답을 읽을 수 없어. 다시 시도해 줘." }, 502);
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed.questions) || parsed.questions.length !== 10) {
      return json({ error: "AI가 정확히 10문제를 만들지 못했어. 다시 시도해 줘." }, 502);
    }

    const seen = new Set<string>();
    const questions = parsed.questions.map((q: any) => {
      if (typeof q?.question !== "string" || q.question.trim().length < 5 ||
          !Array.isArray(q.choices) || q.choices.length !== 4 ||
          q.choices.some((x: unknown) => typeof x !== "string" || !x.trim()) ||
          new Set(q.choices).size !== 4 ||
          !Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3 ||
          typeof q.explanation !== "string" || !q.explanation.trim()) {
        throw new Error("AI 응답의 문제 형식이 올바르지 않아.");
      }
      const normalized = q.question.trim().replace(/\s+/g, "").toLowerCase();
      if (seen.has(normalized)) throw new Error("AI가 중복 문제를 만들었어.");
      seen.add(normalized);
      return {
        question: q.question.trim(),
        choices: q.choices.map((x: string) => x.trim()),
        answerIndex: q.answerIndex,
        explanation: q.explanation.trim(),
      };
    });

    return json({ questions });
  } catch (error) {
    console.error("generate-questions error", error);
    return json({ error: error instanceof Error ? error.message : "문제 생성 중 오류가 발생했어." }, 500);
  }
});
