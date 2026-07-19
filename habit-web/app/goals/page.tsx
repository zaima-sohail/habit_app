"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import Link from "next/link";

interface Goal {
  _id: string;
  title: string;
  currentValue: number;
  targetValue?: number;
  targetDate?: string;
  isCompleted: boolean;
  linkedHabitIds: string[];
}

interface Habit {
  _id: string;
  name: string;
  emoji: string;
}

export default function GoalsPage() {
  const router = useRouter();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [targetValue, setTargetValue] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [linkedHabitId, setLinkedHabitId] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [goalsRes, habitsRes] = await Promise.all([
        api.get("/api/goals"),
        api.get("/api/habits"),
      ]);
      setGoals(goalsRes.data.goals);
      setHabits(habitsRes.data.habits);
    } catch {
      router.push("/login");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);

    try {
      await api.post("/api/goals", {
        title,
        targetValue: targetValue ? Number(targetValue) : undefined,
        targetDate: targetDate ? new Date(targetDate).toISOString() : undefined,
        linkedHabitIds: linkedHabitId ? [linkedHabitId] : [],
      });
      setTitle("");
      setTargetValue("");
      setTargetDate("");
      setLinkedHabitId("");
      setShowForm(false);
      await load();
    } catch {
      setError("Couldn't create goal. Try again.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(goalId: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Delete this goal?")) return;

    try {
      await api.delete(`/api/goals/${goalId}`);
      setGoals((prev) => prev.filter((g) => g._id !== goalId));
    } catch {
      setError("Couldn't delete goal.");
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-text-muted">Loading your goals...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-10 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl text-text-primary">Goals</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="rounded-lg bg-accent-ember text-bg-primary px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
        >
          {showForm ? "Cancel" : "+ New goal"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-bg-surface border border-border-subtle rounded-xl p-5 mb-6 space-y-4"
        >
          <input
            type="text"
            required
            placeholder="Goal title (e.g. Run a 10K)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg bg-bg-primary border border-border-subtle px-4 py-2.5 text-text-primary outline-none focus:border-accent-ember"
          />

          <div className="flex gap-3">
            <input
              type="number"
              placeholder="Target value (optional)"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              className="flex-1 rounded-lg bg-bg-primary border border-border-subtle px-4 py-2.5 text-text-primary outline-none focus:border-accent-ember"
            />
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="flex-1 rounded-lg bg-bg-primary border border-border-subtle px-4 py-2.5 text-text-primary outline-none focus:border-accent-ember"
            />
          </div>

          <select
            value={linkedHabitId}
            onChange={(e) => setLinkedHabitId(e.target.value)}
            className="w-full rounded-lg bg-bg-primary border border-border-subtle px-4 py-2.5 text-text-primary outline-none focus:border-accent-ember"
          >
            <option value="">No linked habit</option>
            {habits.map((h) => (
              <option key={h._id} value={h._id}>
                {h.emoji} {h.name}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-lg bg-accent-sage text-bg-primary font-medium py-2.5 hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create goal"}
          </button>
        </form>
      )}

      {error && <p className="text-red-400 mb-4">{error}</p>}

      {goals.length === 0 ? (
        <div className="text-center py-16 text-text-muted">
          <p>No goals yet. Set your first target.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {goals.map((goal) => {
            const progress = goal.targetValue
              ? Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100))
              : 0;

            return (
              <Link
                key={goal._id}
                href={`/goals/${goal._id}`}
                className="block bg-bg-surface border border-border-subtle rounded-xl px-5 py-4 hover:border-accent-ember/50 transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-text-primary font-medium">{goal.title}</p>
                  <div className="flex items-center gap-2">
                    {goal.isCompleted && (
                      <span className="text-xs bg-accent-sage/20 text-accent-sage px-2 py-0.5 rounded-full">
                        Completed
                      </span>
                    )}
                    <button
                      onClick={(e) => handleDelete(goal._id, e)}
                      className="text-xs text-red-400 hover:text-red-300 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {goal.targetValue && (
                  <>
                    <div className="w-full h-2 bg-bg-primary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent-ember transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <p className="text-xs text-text-muted mt-1.5">
                      {goal.currentValue} / {goal.targetValue} ({progress}%)
                    </p>
                  </>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}