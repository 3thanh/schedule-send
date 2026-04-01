import { NextRequest, NextResponse } from "next/server";
import { createRule, listRules, initSchema } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const status = request.nextUrl.searchParams.get("status") ?? undefined;
    const rules = await listRules(status);
    return NextResponse.json({ rules });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const required = ["platform", "recipient_name", "recipient_id", "follow_up_text", "check_at"];
    for (const field of required) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }

    if (!["slack", "gmail"].includes(body.platform)) {
      return NextResponse.json(
        { error: "platform must be 'slack' or 'gmail'" },
        { status: 400 }
      );
    }

    if (body.platform === "slack" && (!body.channel_id || !body.thread_ts)) {
      return NextResponse.json(
        { error: "Slack rules require channel_id and thread_ts" },
        { status: 400 }
      );
    }

    if (body.platform === "gmail" && !body.gmail_thread_id) {
      return NextResponse.json(
        { error: "Gmail rules require gmail_thread_id" },
        { status: 400 }
      );
    }

    const rule = await createRule(body);
    return NextResponse.json({ rule }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

// One-time schema setup endpoint
export async function PUT() {
  try {
    await initSchema();
    return NextResponse.json({ message: "Schema initialized" });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
