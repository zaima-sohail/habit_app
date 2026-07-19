"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface FailedReminder {
  _id: string;
  userId: { name: string; email: string };
  habitId: { name: string };
  attempts: number;
  lastError?: string;
}

interface ReminderStats {
  counts: { scheduled: number; sent: number; failed: number };
  failedReminders: FailedReminder[];
}

export default function AdminRemindersPage() {
  const [stats, setStats] = useState<ReminderStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const res = await api.get("/api/admin/reminders/stats");
      setStats(res.data);
    } finally {
      setLoading(false);
    }
  }

  async function retry(id: string) {
    await api.patch(`/api/admin/reminders/${id}/retry`);
    await load();
  }

  if (loading || !stats) {
    return (
      <main className="px-6 py-10 max-w-4xl mx-auto">
        <p className="text-text-muted">Loading...</p>
      </main>
    );
  }

  return (
    <main className="px-6 py-10 max-w-4xl mx-auto">
      <h1 className="font-display text-2xl text-text-primary mb-6">Reminder Delivery</h1>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard label="Scheduled" value={stats.counts.scheduled} color="text-text-muted" />
        <StatCard label="Sent" value={stats.counts.sent} color="text-accent-sage" />
        <StatCard label="Failed" value={stats.counts.failed} color="text-red-400" />
      </div>

      <h2 className="text-sm text-text-muted mb-3">Recent failures</h2>
      {stats.failedReminders.length === 0 ? (
        <p className="text-text-muted text-sm">No failed reminders. 🎉</p>
      ) : (
        <div className="space-y-2">
          {stats.failedReminders.map((r) => (
            <div
              key={r._id}
              className="flex items-center justify-between bg-bg-surface border border-border-subtle rounded-lg px-4 py-3"
            >
              <div>
                <p className="text-sm text-text-primary">
                  {r.habitId?.name} — {r.userId?.email}
                </p>
                <p className="text-xs text-red-400">{r.lastError} ({r.attempts} attempts)</p>
              </div>
              <button
                onClick={() => retry(r._id)}
                className="text-xs bg-accent-ember text-bg-primary px-3 py-1.5 rounded-lg hover:opacity-90 transition-opacity"
              >
                Retry
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-bg-surface border border-border-subtle rounded-xl p-5 text-center">
      <p className={`text-3xl font-mono ${color}`}>{value}</p>
      <p className="text-xs text-text-muted mt-1">{label}</p>
    </div>
  );
}