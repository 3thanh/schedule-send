const SLACK_BOT_TOKEN = () => process.env.SLACK_BOT_TOKEN!;

export async function checkSlackThreadForReply(
  channelId: string,
  threadTs: string,
  recipientUserId: string,
  afterTs?: string
): Promise<boolean> {
  const res = await fetch(
    `https://slack.com/api/conversations.replies?channel=${channelId}&ts=${threadTs}`,
    { headers: { Authorization: `Bearer ${SLACK_BOT_TOKEN()}` } }
  );
  const data = await res.json();

  if (!data.ok) {
    throw new Error(`Slack API error: ${data.error}`);
  }

  const replies = data.messages ?? [];
  return replies.some(
    (msg: { user: string; ts: string }) =>
      msg.user === recipientUserId &&
      (!afterTs || parseFloat(msg.ts) > parseFloat(afterTs))
  );
}

export async function sendSlackMessage(
  channelId: string,
  text: string,
  threadTs?: string
): Promise<{ ok: boolean; ts?: string; error?: string }> {
  const body: Record<string, string> = { channel: channelId, text };
  if (threadTs) body.thread_ts = threadTs;

  const res = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SLACK_BOT_TOKEN()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  return res.json();
}

export async function sendSlackDM(
  userId: string,
  text: string
): Promise<{ ok: boolean; error?: string }> {
  const openRes = await fetch("https://slack.com/api/conversations.open", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SLACK_BOT_TOKEN()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ users: userId }),
  });
  const openData = await openRes.json();
  if (!openData.ok) {
    return { ok: false, error: `Failed to open DM: ${openData.error}` };
  }

  return sendSlackMessage(openData.channel.id, text);
}
