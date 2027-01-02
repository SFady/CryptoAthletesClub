import sql from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function POST(req) {
  const username = await requireAuth(req);
  if (!username) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { log_type_id, user_id, value1, value2, value3 } = await req.json();
    await sql`
      INSERT INTO logs (log_type_id, user_id, value1, value2, value3)
      VALUES (${log_type_id}, ${user_id ?? null}, ${value1 ?? null}, ${value2 ?? null}, ${value3 ?? null})
    `;
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
