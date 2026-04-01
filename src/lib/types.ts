export type Platform = "slack" | "gmail";

export type RuleStatus =
  | "pending"
  | "sent"
  | "cancelled"
  | "response_received"
  | "failed";

export interface Rule {
  id: string;
  platform: Platform;
  recipient_name: string;
  recipient_id: string;
  channel_id?: string;
  thread_ts?: string;
  gmail_thread_id?: string;
  gmail_message_id?: string;
  follow_up_text: string;
  check_at: string;
  condition: string;
  status: RuleStatus;
  error_message?: string;
  sent_at?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateRuleInput {
  platform: Platform;
  recipient_name: string;
  recipient_id: string;
  channel_id?: string;
  thread_ts?: string;
  gmail_thread_id?: string;
  gmail_message_id?: string;
  follow_up_text: string;
  check_at: string;
}
