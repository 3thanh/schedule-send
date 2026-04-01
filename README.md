# Schedule Send

Conditional follow-up automation for Slack and Gmail. If someone hasn't responded by your deadline, it sends a follow-up automatically.

## How It Works

1. You tell Cursor (in natural language): "If Sarah doesn't reply to my Slack thread by Friday 3pm, send her 'Hey, just bumping this'"
2. Cursor creates a rule via the API
3. A Vercel cron job checks every minute for due rules
4. For each due rule, it checks the platform for a response
5. If no response: sends the follow-up. If they already replied: marks it done.

## Stack

- **Next.js** on Vercel (API routes + cron)
- **Neon Postgres** via Vercel (rules storage)
- **Slack API** (check threads + send messages)
- **Gmail API** (check threads + send emails)

## Setup

### 1. Deploy to Vercel

Connect this repo to Vercel. Add a Neon Postgres store from the Vercel dashboard (Storage tab).

### 2. Initialize the database

After deploying, hit the schema setup endpoint:

```bash
curl -X PUT https://your-app.vercel.app/api/rules
```

### 3. Slack Setup

1. Go to https://api.slack.com/apps and create a new app
2. Add Bot Token Scopes: `channels:history`, `groups:history`, `im:history`, `chat:write`, `users:read`
3. Install to your workspace
4. Copy the Bot User OAuth Token
5. Add to Vercel env vars as `SLACK_BOT_TOKEN`

### 4. Gmail Setup

1. Go to https://console.cloud.google.com
2. Create a project, enable the Gmail API
3. Create OAuth 2.0 credentials (Desktop app type)
4. Run the OAuth flow to get a refresh token
5. Add to Vercel env vars: `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`

### 5. Cron Secret

Vercel auto-sets `CRON_SECRET` for Pro plans. The cron endpoint validates this.

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/rules | Create a new rule |
| GET | /api/rules | List all rules |
| GET | /api/rules?status=pending | Filter by status |
| GET | /api/rules/:id | Get a single rule |
| PATCH | /api/rules/:id | Update rule status |
| DELETE | /api/rules/:id | Delete a rule |
| PUT | /api/rules | Initialize database schema |

## Creating a Rule (example)

```bash
curl -X POST https://your-app.vercel.app/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "slack",
    "recipient_name": "Sarah",
    "recipient_id": "U1234567890",
    "channel_id": "C1234567890",
    "thread_ts": "1234567890.123456",
    "follow_up_text": "Hey Sarah, just bumping this!",
    "check_at": "2026-04-04T15:00:00Z"
  }'
```
