async function getAccessToken(): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GMAIL_CLIENT_ID!,
      client_secret: process.env.GMAIL_CLIENT_SECRET!,
      refresh_token: process.env.GMAIL_REFRESH_TOKEN!,
      grant_type: "refresh_token",
    }),
  });
  const data = await res.json();
  if (!data.access_token) {
    throw new Error(`Gmail token refresh failed: ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

interface GmailMessage {
  payload?: {
    headers?: { name: string; value: string }[];
  };
}

export async function checkGmailThreadForReply(
  threadId: string,
  fromEmail: string
): Promise<boolean> {
  const token = await getAccessToken();
  const res = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/threads/${threadId}?format=metadata&metadataHeaders=From`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const data = await res.json();

  if (data.error) {
    throw new Error(`Gmail API error: ${JSON.stringify(data.error)}`);
  }

  const messages: GmailMessage[] = data.messages ?? [];
  return messages.slice(1).some((msg) => {
    const fromHeader = msg.payload?.headers?.find(
      (h) => h.name.toLowerCase() === "from"
    );
    return fromHeader?.value?.toLowerCase().includes(fromEmail.toLowerCase());
  });
}

export async function sendGmailReply(
  threadId: string,
  messageId: string,
  to: string,
  subject: string,
  body: string
): Promise<{ id?: string; error?: unknown }> {
  const token = await getAccessToken();

  const rawMessage = [
    `To: ${to}`,
    `Subject: Re: ${subject}`,
    `In-Reply-To: ${messageId}`,
    `References: ${messageId}`,
    "Content-Type: text/plain; charset=utf-8",
    "",
    body,
  ].join("\r\n");

  const encoded = Buffer.from(rawMessage)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const res = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: encoded, threadId }),
    }
  );
  return res.json();
}

export async function sendGmailNewMessage(
  to: string,
  subject: string,
  body: string
): Promise<{ id?: string; error?: unknown }> {
  const token = await getAccessToken();

  const rawMessage = [
    `To: ${to}`,
    `Subject: ${subject}`,
    "Content-Type: text/plain; charset=utf-8",
    "",
    body,
  ].join("\r\n");

  const encoded = Buffer.from(rawMessage)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const res = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: encoded }),
    }
  );
  return res.json();
}
