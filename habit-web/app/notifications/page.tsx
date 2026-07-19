"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import Link from "next/link";

interface ReminderItem {
  _id: string;
  status: "scheduled" | "sent" | "failed";
  scheduledFor: string;
  habitId: { name: string; emoji: string } | null;
}

export default function NotificationsPage() {
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/api/notifications")
      .then((res) => setReminders(res.data.reminders))
      .finally(() => setLoading(false));
  }, []);

  const pending = reminders.filter((r) => r.status === "scheduled");
  const recent = reminders.filter((r) => r.status !== "scheduled");

  return (
    <main className="min-h-screen px-4 py-10 max-w-2xl mx-auto">
      <Link href="/dashboard" className="text-text-muted hover:text-text-primary text-sm mb-6 inline-block transition-colors">
        ← Back to dashboard
      </Link>
      <h1 className="font-display text-3xl text-text-primary mb-8">Notifications</h1>

      {loading ? (
        <NotificationSkeleton />
      ) : (
        <>
          <section className="mb-8">
            <h2 className="text-sm text-text-muted mb-3">Pending today</h2>
            {pending.length === 0 ? (
              <EmptyState message="No pending reminders right now." />
            ) : (
              <div className="space-y-2">
                {pending.map((r) => (
                  <div key={r._id} className="flex items-center gap-3 bg-bg-surface border border-border-subtle rounded-lg px-4 py-3">
                    <span className="text-xl">{r.habitId?.emoji ?? "🔔"}</span>
                    <div>
                      <p className="text-text-primary text-sm">{r.habitId?.name ?? "Habit"}</p>
                      <p className="text-xs text-text-muted">
                        {new Date(r.scheduledFor).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-sm text-text-muted mb-3">Recent nudges</h2>
            {recent.length === 0 ? (
              <EmptyState message="No recent reminders yet." />
            ) : (
              <div className="space-y-2">
                {recent.map((r) => (
                  <div key={r._id} className="flex items-center gap-3 bg-bg-surface border border-border-subtle rounded-lg px-4 py-3 opacity-70">
                    <span className="text-xl">{r.habitId?.emoji ?? "🔔"}</span>
                    <div className="flex-1">
                      <p className="text-text-primary text-sm">{r.habitId?.name ?? "Habit"}</p>
                      <p className="text-xs text-text-muted">
                        {new Date(r.scheduledFor).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        r.status === "sent"
                          ? "bg-accent-sage/20 text-accent-sage"
                          : "bg-red-950/40 text-red-400"
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-10 text-text-muted text-sm bg-bg-surface/50 border border-dashed border-border-subtle rounded-lg">
      {message}
    </div>
  );
}

function NotificationSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-14 bg-bg-surface rounded-lg" />
      ))}
    </div>
  );
}