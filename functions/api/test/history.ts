interface Env { DB: D1Database; JWT_SECRET: string; }

export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    const user = (context as any).user;
    const sessions = await context.env.DB.prepare(
      'SELECT id, test_id, raw_score, band_score, duration, created_at FROM test_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'
    ).bind(user.userId).all();

    return new Response(JSON.stringify({ sessions: sessions.results }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || 'Internal error' }), {
      status: 500, headers: { 'Content-Type': 'application/json' },
    });
  }
};
