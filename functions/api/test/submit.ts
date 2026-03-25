interface Env { DB: D1Database; JWT_SECRET: string; }

interface SubmitBody {
  testId: string;
  answers: { questionNo: number; passageNo: number; qType: string; userAnswer: string; correctAnswer: string; }[];
  duration: number;
}

function getBandScore(raw: number): number {
  if (raw >= 39) return 9.0;
  if (raw >= 37) return 8.5;
  if (raw >= 35) return 8.0;
  if (raw >= 33) return 7.5;
  if (raw >= 30) return 7.0;
  if (raw >= 27) return 6.5;
  if (raw >= 23) return 6.0;
  if (raw >= 19) return 5.5;
  if (raw >= 15) return 5.0;
  if (raw >= 13) return 4.5;
  if (raw >= 10) return 4.0;
  if (raw >= 8)  return 3.5;
  if (raw >= 6)  return 3.0;
  if (raw >= 4)  return 2.5;
  if (raw >= 1)  return 2.0;
  return 0;
}

function normalizeAnswer(s: string): string {
  return s.trim().toLowerCase().replace(/^(the|a|an)\s+/i, '').trim();
}

function checkAnswer(userAns: string, correctAns: string, qType: string): boolean {
  if (!userAns) return false;
  const u = normalizeAnswer(userAns);
  // correctAns may contain multiple variants separated by |
  const variants = correctAns.split('|').map(v => normalizeAnswer(v));
  if (qType === 'multiple_choice' || qType === 'tfng' || qType === 'ynng' ||
      qType === 'matching_headings' || qType === 'matching_information' || qType === 'matching_features') {
    // Exact match (case-insensitive)
    return variants.some(v => u === v);
  }
  // Text input types: fuzzy match
  return variants.some(v => u === v);
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const user = (context as any).user;
    const body = await context.request.json<SubmitBody>();

    if (!body.testId || !body.answers?.length) {
      return json({ error: '参数错误' }, 400);
    }

    let rawScore = 0;
    const checkedAnswers = body.answers.map(a => {
      const isCorrect = checkAnswer(a.userAnswer, a.correctAnswer, a.qType);
      if (isCorrect) rawScore++;
      return { ...a, isCorrect };
    });

    const bandScore = getBandScore(rawScore);

    const session = await context.env.DB.prepare(
      'INSERT INTO test_sessions (user_id, test_id, raw_score, band_score, duration) VALUES (?, ?, ?, ?, ?) RETURNING id'
    ).bind(user.userId, body.testId, rawScore, bandScore, body.duration || 0).first<{ id: number }>();

    if (!session) return json({ error: '保存失败' }, 500);

    const stmts = checkedAnswers.map(a =>
      context.env.DB.prepare(
        'INSERT INTO test_answers (session_id, question_no, passage_no, q_type, user_answer, correct_ans, is_correct) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).bind(session.id, a.questionNo, a.passageNo, a.qType, a.userAnswer, a.correctAnswer, a.isCorrect ? 1 : 0)
    );

    await context.env.DB.batch(stmts);

    return json({ sessionId: session.id, rawScore, bandScore, total: body.answers.length });
  } catch (e: any) {
    return json({ error: e.message || 'Internal error' }, 500);
  }
};

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status, headers: { 'Content-Type': 'application/json' },
  });
}
