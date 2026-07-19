"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import dynamic from "next/dynamic";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import Heatmap from "@/components/Heatmap";
import CategoryIcon from "@/components/CategoryIcon";

// 3D canvas must be client-only — SSR has no WebGL context
const StreakFlame3D = dynamic(() => import("@/components/StreakFlame3D"), { ssr: false });

interface Habit {
  _id: string;
  name: string;
  emoji: string;
  category: string;
  currentStreak: number;
  longestStreak: number;
}

interface HistoryEntry {
  date: string;
  completed: boolean;
  isBackfilled: boolean;
}

interface Stats {
  period: "week" | "month";
  rate: number;
  completedDays: number;
  expectedDays: number;
}

export default function HabitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [habit, setHabit] = useState<Habit | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [weekStats, setWeekStats] = useState<Stats | null>(null);
  const [monthStats, setMonthStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [habitRes, historyRes, weekRes, monthRes] = await Promise.all([
          api.get(`/api/habits/${id}`),
          api.get(`/api/habits/${id}/history`),
          api.get(`/api/habits/${id}/stats?period=week`),
          api.get(`/api/habits/${id}/stats?period=month`),
        ]);
        setHabit(habitRes.data.habit);
        setHistory(historyRes.data.history);
        setWeekStats(weekRes.data.stats);
        setMonthStats(monthRes.data.stats);
      } catch {
        router.push("/dashboard");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, router]);

  if (loading || !habit) {
    return (
      <main className="min-h-screen px-4 py-10 max-w-2xl mx-auto">
        <button
          className="text-text-muted opacity-70 text-sm mb-6 transition-colors"
          disabled
          aria-disabled="true"
        >
          ← Back to dashboard
        </button>
        <div className="bg-bg-surface border border-border-subtle rounded-xl p-5 animate-pulse">
          <div className="h-8 w-2/3 rounded bg-bg-surface border border-border-subtle" />
          <div className="mt-3 h-4 w-1/2 rounded bg-bg-surface border border-border-subtle" />
          <div className="mt-6 h-48 w-full rounded-xl bg-bg-surface border border-border-subtle" />
          <div className="mt-6 h-6 w-1/3 rounded bg-bg-surface border border-border-subtle" />
          <div className="mt-3 h-24 w-full rounded bg-bg-surface border border-border-subtle" />
          <div className="mt-6 h-6 w-2/5 rounded bg-bg-surface border border-border-subtle" />
          <div className="mt-3 h-52 w-full rounded bg-bg-surface border border-border-subtle" />
        </div>
      </main>
    );
  }



  const chartData = [

    { name: "This week", rate: Math.round((weekStats?.rate ?? 0) * 100) },
    { name: "This month", rate: Math.round((monthStats?.rate ?? 0) * 100) },
  ];

  return (
    <main className="min-h-screen px-4 py-10 max-w-2xl mx-auto">
      <button
        onClick={() => router.push("/dashboard")}
        className="text-text-muted hover:text-text-primary text-sm mb-6 transition-colors"
      >
        ← Back to dashboard
      </button>

      <div className="flex items-center gap-3 mb-2">
        <CategoryIcon category={habit.category} size={28} />
        <h1 className="font-display text-3xl text-text-primary">{habit.name}</h1>
      </div>
      <p className="text-text-muted mb-8">{habit.category}</p>

      {/* 3D streak flame */}
      <div className="bg-bg-surface border border-border-subtle rounded-xl p-4 mb-6">
        <StreakFlame3D streak={habit.currentStreak} />
        <div className="flex justify-center gap-8 mt-2">
          <div className="text-center">
            <p className="text-2xl font-mono text-accent-ember">{habit.currentStreak}</p>
            <p className="text-xs text-text-muted">current streak</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-mono text-accent-sage">{habit.longestStreak}</p>
            <p className="text-xs text-text-muted">longest streak</p>
          </div>
        </div>
      </div>

      {/* Heatmap */}
      <div className="bg-bg-surface border border-border-subtle rounded-xl p-5 mb-6">
        <h2 className="text-sm text-text-muted mb-3">Last 12 weeks</h2>
        <Heatmap history={history} />
      </div>

      {/* Completion rate chart */}
      <div className="bg-bg-surface border border-border-subtle rounded-xl p-5">
        <h2 className="text-sm text-text-muted mb-3">Completion rate</h2>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData}>
            <XAxis dataKey="name" stroke="#8A9089" fontSize={12} />
            <YAxis stroke="#8A9089" fontSize={12} unit="%" />
            <Tooltip
              contentStyle={{ background: "#171C19", border: "1px solid #262B27", borderRadius: 8 }}
              labelStyle={{ color: "#F2F0EA" }}
            />
            <Bar dataKey="rate" fill="#FF7A45" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </main>
  );
}