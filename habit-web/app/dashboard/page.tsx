"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import Link from "next/link";
import Tilt from "react-parallax-tilt";
import CategoryIcon from "@/components/CategoryIcon";
import EmptyStateCard from "@/components/EmptyStateCard";
import { CardSkeleton } from "@/components/LoadingSkeleton";
import { getSocket } from "@/lib/socket";


interface Habit {
  _id: string;
  name: string;
  emoji: string;
  category: string;
  currentStreak: number;
  longestStreak: number;
  isArchived: boolean;
  checkedInToday: boolean;
}

const CATEGORIES = ["Health", "Fitness", "Learning", "Mindfulness", "Finance", "Custom"] as const;

export default function DashboardPage() {
  const router = useRouter();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("✅");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Health");
  const [reminderTime, setReminderTime] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadHabits();
  }, []);

  useEffect(() => {
    const socket = getSocket();
    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, []);

  async function loadHabits() {
    try {
      const res = await api.get("/api/habits");
      setHabits(res.data.habits);

      try {
        await api.get("/api/admin/users");
        setIsAdmin(true);
      } catch {
        setIsAdmin(false);
      }
    } catch {
      router.push("/login");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await api.post("/api/auth/logout");
      router.push("/login");
    } catch {
      router.push("/login");
    }
  }

  async function handleCheckIn(habitId: string) {
    try {
      const res = await api.post(`/api/habits/${habitId}/checkin`, {});
      setHabits((prev) =>
        prev.map((h) =>
          h._id === habitId
            ? {
                ...h,
                currentStreak: res.data.currentStreak,
                longestStreak: res.data.longestStreak,
                checkedInToday: true,
              }
            : h
        )
      );
    } catch {
      setError("Couldn't check in. Try again.");
    }
  }

  async function handleCreateHabit(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);

    try {
      await api.post("/api/habits", {
        name,
        emoji,
        category,
        frequency: { type: "daily" },
        reminderTimes: reminderTime ? [reminderTime] : [],
      });
      setName("");
      setEmoji("✅");
      setCategory("Health");
      setReminderTime("");
      setShowForm(false);
      await loadHabits();
    } catch {
      setError("Couldn't create habit. Try again.");
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen px-4 py-10 max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="h-8 w-28 rounded-lg bg-bg-surface border border-border-subtle animate-pulse" />
          <div className="flex gap-3">
            <div className="h-8 w-20 rounded-lg bg-bg-surface border border-border-subtle animate-pulse" />
            <div className="h-8 w-24 rounded-lg bg-bg-surface border border-border-subtle animate-pulse" />
          </div>
        </div>
        <CardSkeleton rows={4} />
        <div className="mt-3 space-y-3">
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
        </div>
      </main>
    );
  }


  return (
    <main className="min-h-screen px-4 py-10 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl text-text-primary">Today</h1>
        <div className="flex items-center gap-4">
          <Link
            href="/goals"
            className="text-text-muted hover:text-text-primary text-sm transition-colors"
          >
            Goals
          </Link>
          <Link
            href="/notifications"
            className="text-text-muted hover:text-text-primary text-sm transition-colors"
          >
            Notifications
          </Link>
          <Link href="/profile" className="text-text-muted hover:text-text-primary text-sm transition-colors">
  Profile
</Link>
          {isAdmin && (
            <Link
              href="/admin/users"
              className="text-text-muted hover:text-text-primary text-sm transition-colors"
            >
              Admin
            </Link>
          )}
          <button
            onClick={() => setShowForm((s) => !s)}
            className="rounded-lg bg-accent-ember text-bg-primary px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
          >
            {showForm ? "Cancel" : "+ New habit"}
          </button>
          <button
            onClick={handleLogout}
            className="text-text-muted hover:text-red-400 text-sm transition-colors"
          >
            Logout
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreateHabit}
          className="bg-bg-surface border border-border-subtle rounded-xl p-5 mb-6 space-y-4"
        >
          <div className="flex gap-3">
            <input
              type="text"
              value={emoji}
              onChange={(e) => setEmoji(e.target.value)}
              maxLength={2}
              className="w-16 text-center rounded-lg bg-bg-primary border border-border-subtle px-2 py-2.5 text-xl outline-none focus:border-accent-ember"
            />
            <input
              type="text"
              required
              placeholder="Habit name (e.g. Drink Water)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-1 rounded-lg bg-bg-primary border border-border-subtle px-4 py-2.5 text-text-primary outline-none focus:border-accent-ember"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
            className="w-full rounded-lg bg-bg-primary border border-border-subtle px-4 py-2.5 text-text-primary outline-none focus:border-accent-ember"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div>
            <label className="block text-xs text-text-muted mb-1.5">
              Reminder time (optional)
            </label>
            <input
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              className="w-full rounded-lg bg-bg-primary border border-border-subtle px-4 py-2.5 text-text-primary outline-none focus:border-accent-ember"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-lg bg-accent-sage text-bg-primary font-medium py-2.5 hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create habit"}
          </button>
        </form>
      )}

      {error && <p className="text-red-400 mb-4">{error}</p>}

      {habits.length === 0 ? (
        <EmptyStateCard message="No habits yet. Create your first one to start a streak." />
      ) : (

        <div className="space-y-3">
          {habits.map((habit) => (
            <Tilt
              key={habit._id}
              tiltMaxAngleX={6}
              tiltMaxAngleY={6}
              glareEnable={true}
              glareMaxOpacity={0.08}
              glareColor="#FF7A45"
              glarePosition="all"
              scale={1.01}
              transitionSpeed={1500}
              className="rounded-xl"
            >
              <div className="flex items-center justify-between bg-bg-surface border border-border-subtle rounded-xl px-5 py-4">
                <Link href={`/habits/${habit._id}`} className="flex items-center gap-3 flex-1">
                  <CategoryIcon category={habit.category} active={habit.currentStreak > 0} />
                  <div>
                    <p className="text-text-primary font-medium hover:text-accent-ember transition-colors">
                      {habit.name}
                    </p>
                    <p className="text-sm text-text-muted">
                      🔥 {habit.currentStreak} streak · best {habit.longestStreak}
                    </p>
                  </div>
                </Link>
                <button
                  onClick={() => handleCheckIn(habit._id)}
                  disabled={habit.checkedInToday}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-opacity ${
                    habit.checkedInToday
                      ? "bg-accent-sage/20 text-accent-sage cursor-default"
                      : "bg-accent-ember text-bg-primary hover:opacity-90"
                  }`}
                >
                  {habit.checkedInToday ? "✓ Done today" : "Mark done"}
                </button>
              </div>
            </Tilt>
          ))}
        </div>
      )}
    </main>
  );
}