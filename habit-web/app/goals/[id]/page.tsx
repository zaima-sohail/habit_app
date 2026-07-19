"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";

interface GoalProgress {
  currentValue: number;
  targetValue?: number;
  progressPercent: number;
  isCompleted: boolean;
  targetDate?: string;
}

export default function GoalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [progress, setProgress] = useState<GoalProgress | null>(null);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [newValue, setNewValue] = useState("");

  useEffect(() => {
    load();
  }, [id]);

  async function load() {
    try {
      const [goalRes, progressRes] = await Promise.all([
        api.get(`/api/goals/${id}`),
        api.get(`/api/goals/${id}/progress`),
      ]);
      setTitle(goalRes.data.goal.title);
      setProgress(progressRes.data.progress);
    } catch {
      router.push("/goals");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateProgress(e: React.FormEvent) {
    e.preventDefault();
    setUpdating(true);
    try {
      await api.patch(`/api/goals/${id}`, { currentValue: Number(newValue) });
      setNewValue("");
      await load();
    } finally {
      setUpdating(false);
    }
  }

  if (loading || !progress) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-text-muted">Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-10 max-w-lg mx-auto">
      <button
        onClick={() => router.push("/goals")}
        className="text-text-muted hover:text-text-primary text-sm mb-6 transition-colors"
      >
        ← Back to goals
      </button>

      <h1 className="font-display text-3xl text-text-primary mb-2">{title}</h1>
      {progress.isCompleted && (
        <span className="text-xs bg-accent-sage/20 text-accent-sage px-2 py-0.5 rounded-full">
          Completed
        </span>
      )}

      <div className="bg-bg-surface border border-border-subtle rounded-xl p-6 mt-6">
        {progress.targetValue ? (
          <>
            <div className="flex justify-center mb-4">
              <ProgressRing percent={progress.progressPercent} />
            </div>
            <p className="text-center text-text-muted text-sm">
              {progress.currentValue} / {progress.targetValue}
            </p>
          </>
        ) : (
          <p className="text-center text-text-muted">No numeric target set for this goal.</p>
        )}

        {progress.targetDate && (
          <p className="text-center text-xs text-text-muted mt-3">
            Target date: {new Date(progress.targetDate).toLocaleDateString()}
          </p>
        )}
      </div>

      <form onSubmit={handleUpdateProgress} className="mt-6 flex gap-3">
        <input
          type="number"
          required
          placeholder="Update current value"
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          className="flex-1 rounded-lg bg-bg-surface border border-border-subtle px-4 py-2.5 text-text-primary outline-none focus:border-accent-ember"
        />
        <button
          type="submit"
          disabled={updating}
          className="rounded-lg bg-accent-ember text-bg-primary px-5 py-2.5 font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {updating ? "..." : "Update"}
        </button>
      </form>
    </main>
  );
}

function ProgressRing({ percent }: { percent: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <svg width="140" height="140" viewBox="0 0 140 140">
      <circle cx="70" cy="70" r={radius} fill="none" stroke="#171C19" strokeWidth="12" />
      <circle
        cx="70"
        cy="70"
        r={radius}
        fill="none"
        stroke="#FF7A45"
        strokeWidth="12"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 70 70)"
        style={{ transition: "stroke-dashoffset 0.5s ease" }}
      />
      <text
        x="70"
        y="76"
        textAnchor="middle"
        fontSize="24"
        fontFamily="var(--font-mono)"
        fill="#F2F0EA"
      >
        {percent}%
      </text>
    </svg>
  );
}