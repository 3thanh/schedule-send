import { NextRequest, NextResponse } from "next/server";
import { getDueRules, updateRuleStatus } from "@/lib/db";
import { checkSlackThreadForReply, sendSlackMessage, sendSlackDM } from "@/lib/slack";
import { checkGmailThreadForReply, sendGmailNewMessage } from "@/lib/gmail";

export const maxDuration = 30;

export async function GET(request: NextRequest) {
  // Verify this is called by Vercel Cron (in production)
  const authHeader = request.headers.get("authorization");
  if (
    process.env.CRON_SECRET &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const dueRules = await getDueRules();
    const results: { id: string; action: string; error?: string }[] = [];

    for (const rule of dueRules) {
      try {
        if (rule.platform === "slack") {
          await processSlackRule(rule);
          results.push({ id: rule.id, action: "processed" });
        } else if (rule.platform === "gmail") {
          await processGmailRule(rule);
          results.push({ id: rule.id, action: "processed" });
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : "Unknown error";
        await updateRuleStatus(rule.id, "failed", { error_message: msg });
        results.push({ id: rule.id, action: "failed", error: msg });
      }
    }

    return NextResponse.json({
      checked: dueRules.length,
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

async function processSlackRule(rule: Record<string, string>) {
  if (!rule.channel_id || !rule.thread_ts) {
    throw new Error("Slack rule missing channel_id or thread_ts");
  }

  const hasReply = await checkSlackThreadForReply(
    rule.channel_id,
    rule.thread_ts,
    rule.recipient_id
  );

  if (hasReply) {
    await updateRuleStatus(rule.id, "response_received");
    return;
  }

  // No response -- send follow-up
  if (rule.thread_ts) {
    const result = await sendSlackMessage(
      rule.channel_id,
      rule.follow_up_text,
      rule.thread_ts
    );
    if (!result.ok) {
      throw new Error(`Slack send failed: ${result.error}`);
    }
  } else {
    const result = await sendSlackDM(rule.recipient_id, rule.follow_up_text);
    if (!result.ok) {
      throw new Error(`Slack DM failed: ${result.error}`);
    }
  }

  await updateRuleStatus(rule.id, "sent", {
    sent_at: new Date().toISOString(),
  });
}

async function processGmailRule(rule: Record<string, string>) {
  if (!rule.gmail_thread_id) {
    throw new Error("Gmail rule missing gmail_thread_id");
  }

  const hasReply = await checkGmailThreadForReply(
    rule.gmail_thread_id,
    rule.recipient_id // recipient_id is the email for Gmail rules
  );

  if (hasReply) {
    await updateRuleStatus(rule.id, "response_received");
    return;
  }

  // No response -- send follow-up
  const result = await sendGmailNewMessage(
    rule.recipient_id,
    `Following up`,
    rule.follow_up_text
  );

  if ("error" in result && result.error) {
    throw new Error(`Gmail send failed: ${JSON.stringify(result.error)}`);
  }

  await updateRuleStatus(rule.id, "sent", {
    sent_at: new Date().toISOString(),
  });
}
