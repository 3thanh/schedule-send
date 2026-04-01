export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-8">
      <div className="max-w-md text-center space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Schedule Send</h1>
        <p className="text-zinc-400 text-sm">
          Conditional follow-ups for Slack and Gmail.
          Managed via Cursor. Cron runs every minute.
        </p>
        <div className="pt-4 space-y-2 text-xs text-zinc-500">
          <p>POST /api/rules &mdash; create a rule</p>
          <p>GET /api/rules &mdash; list rules</p>
          <p>GET /api/rules?status=pending &mdash; pending only</p>
          <p>PATCH /api/rules/:id &mdash; update status</p>
          <p>DELETE /api/rules/:id &mdash; remove rule</p>
          <p>PUT /api/rules &mdash; initialize database schema</p>
        </div>
      </div>
    </div>
  );
}
