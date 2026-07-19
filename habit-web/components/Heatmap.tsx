"use client";

interface HeatmapEntry {
  date: string;
  completed: boolean;
  isBackfilled: boolean;
}

export default function Heatmap({ history }: { history: HeatmapEntry[] }) {
  const completedDates = new Set(history.map((h) => h.date));

  // Build last 12 weeks (84 days) ending today
  const days: { date: string; completed: boolean }[] = [];
  const today = new Date();
  for (let i = 83; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    days.push({ date: dateStr, completed: completedDates.has(dateStr) });
  }

  // Group into weeks (columns), 7 rows each
  const weeks: { date: string; completed: boolean }[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  return (
    <div className="flex gap-1 overflow-x-auto pb-2">
      {weeks.map((week, wi) => (
        <div key={wi} className="flex flex-col gap-1">
          {week.map((day) => (
            <div
              key={day.date}
              title={day.date}
              className={`w-3 h-3 rounded-sm ${
                day.completed ? "bg-accent-ember" : "bg-bg-surface border border-border-subtle"
              }`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}