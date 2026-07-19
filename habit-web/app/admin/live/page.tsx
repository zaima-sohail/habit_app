"use client";

import { useEffect, useState } from "react";
import { getSocket } from "@/lib/socket";

interface CheckinEvent {
  habitId: string;
  userId: string;
  logDate: string;
  currentStreak: number;
  timestamp: string;
}

interface FailureAlert {
  failureRate: number;
  failureCount: number;
  timestamp: string;
}

export default function AdminLivePage() {
  const [activeCount, setActiveCount] = useState(0);
  const [feed, setFeed] = useState<CheckinEvent[]>([]);
  const [alerts, setAlerts] = useState<FailureAlert[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    socket.connect();

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("users:pulse", (data: { activeCount: number }) => {
      setActiveCount(data.activeCount);
    });

    socket.on("habit:checkin", (data: CheckinEvent) => {
      setFeed((prev) => [data, ...prev].slice(0, 30));
    });

    socket.on("reminder:failure_alert", (data: FailureAlert) => {
      setAlerts((prev) => [data, ...prev].slice(0, 10));
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("users:pulse");
      socket.off("habit:checkin");
      socket.off("reminder:failure_alert");
      socket.disconnect();
    };
  }, []);

  return (
    <main className="px-6 py-10 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-2xl text-text-primary">Live Activity</h1>
        <span
          className={`text-xs px-2 py-1 rounded-full ${
            connected ? "bg-accent-sage/20 text-accent-sage" : "bg-red-950/40 text-red-400"
          }`}
        >
          {connected ? "● Live" : "○ Disconnected"}
        </span>
      </div>

      <div className="bg-bg-surface border border-border-subtle rounded-xl p-6 mb-6 text-center">
        <p className="text-4xl font-mono text-accent-ember">{activeCount}</p>
        <p className="text-sm text-text-muted mt-1">active users right now</p>
      </div>

      {alerts.length > 0 && (
        <div className="space-y-2 mb-6">
          {alerts.map((a, i) => (
            <div key={i} className="bg-red-950/40 border border-red-900 rounded-lg px-4 py-3">
              <p className="text-sm text-red-400">
                ⚠️ Reminder failure rate at {(a.failureRate * 100).toFixed(1)}% ({a.failureCount} failed)
              </p>
            </div>
          ))}
        </div>
      )}

      <h2 className="text-sm text-text-muted mb-3">Live check-in feed</h2>
      {feed.length === 0 ? (
        <p className="text-text-muted text-sm">Waiting for activity...</p>
      ) : (
        <div className="space-y-2">
          {feed.map((event, i) => (
            <div
              key={i}
              className="bg-bg-surface border border-border-subtle rounded-lg px-4 py-3 flex justify-between text-sm"
            >
              <span className="text-text-primary">Habit {event.habitId.slice(-6)} checked in</span>
              <span className="text-accent-ember font-mono">🔥 {event.currentStreak}</span>
              <span className="text-text-muted text-xs">
                {new Date(event.timestamp).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}