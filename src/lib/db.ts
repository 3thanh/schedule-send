import { neon } from "@neondatabase/serverless";

function getClient() {
  return neon(process.env.DATABASE_URL!);
}

export async function initSchema() {
  const sql = getClient();
  await sql`
    CREATE TABLE IF NOT EXISTS rules (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      platform TEXT NOT NULL CHECK (platform IN ('slack', 'gmail')),
      recipient_name TEXT NOT NULL,
      recipient_id TEXT NOT NULL,
      channel_id TEXT,
      thread_ts TEXT,
      gmail_thread_id TEXT,
      gmail_message_id TEXT,
      follow_up_text TEXT NOT NULL,
      check_at TIMESTAMPTZ NOT NULL,
      condition TEXT NOT NULL DEFAULT 'no_response',
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'sent', 'cancelled', 'response_received', 'failed')),
      error_message TEXT,
      sent_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT now(),
      updated_at TIMESTAMPTZ DEFAULT now()
    )
  `;
}

export async function createRule(input: {
  platform: string;
  recipient_name: string;
  recipient_id: string;
  channel_id?: string;
  thread_ts?: string;
  gmail_thread_id?: string;
  gmail_message_id?: string;
  follow_up_text: string;
  check_at: string;
}) {
  const sql = getClient();
  const rows = await sql`
    INSERT INTO rules (platform, recipient_name, recipient_id, channel_id, thread_ts,
      gmail_thread_id, gmail_message_id, follow_up_text, check_at)
    VALUES (${input.platform}, ${input.recipient_name}, ${input.recipient_id},
      ${input.channel_id ?? null}, ${input.thread_ts ?? null},
      ${input.gmail_thread_id ?? null}, ${input.gmail_message_id ?? null},
      ${input.follow_up_text}, ${input.check_at})
    RETURNING *
  `;
  return rows[0];
}

export async function listRules(status?: string) {
  const sql = getClient();
  if (status) {
    return sql`SELECT * FROM rules WHERE status = ${status} ORDER BY check_at ASC`;
  }
  return sql`SELECT * FROM rules ORDER BY created_at DESC`;
}

export async function getRule(id: string) {
  const sql = getClient();
  const rows = await sql`SELECT * FROM rules WHERE id = ${id}`;
  return rows[0] ?? null;
}

export async function updateRuleStatus(
  id: string,
  status: string,
  extras?: { error_message?: string; sent_at?: string }
) {
  const sql = getClient();
  if (extras?.error_message) {
    return sql`
      UPDATE rules SET status = ${status}, error_message = ${extras.error_message}, updated_at = now()
      WHERE id = ${id} RETURNING *
    `;
  }
  if (extras?.sent_at) {
    return sql`
      UPDATE rules SET status = ${status}, sent_at = ${extras.sent_at}, updated_at = now()
      WHERE id = ${id} RETURNING *
    `;
  }
  return sql`
    UPDATE rules SET status = ${status}, updated_at = now()
    WHERE id = ${id} RETURNING *
  `;
}

export async function getDueRules() {
  const sql = getClient();
  return sql`
    SELECT * FROM rules
    WHERE status = 'pending' AND check_at <= now()
    ORDER BY check_at ASC
  `;
}

export async function deleteRule(id: string) {
  const sql = getClient();
  return sql`DELETE FROM rules WHERE id = ${id} RETURNING *`;
}
