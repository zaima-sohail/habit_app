import { HabitLog } from "../models/HabitLog";
import { Habit } from "../models/Habit";
import { DateTime } from "luxon";

interface HeatmapEntry {
  date: string;
  completed: boolean;
  isBackfilled: boolean;
}

export async function getHabitHistory(
  habitId: string,
  userId: string,
  fromDate?: string,
  toDate?: string
): Promise<HeatmapEntry[]> {
  const filter: Record<string, unknown> = { habitId, userId };

  if (fromDate || toDate) {
    filter.logDate = {};
    if (fromDate) (filter.logDate as Record<string, string>).$gte = fromDate;
    if (toDate) (filter.logDate as Record<string, string>).$lte = toDate;
  }

  const logs = await HabitLog.find(filter).sort({ logDate: 1 }).lean();

  return logs.map((log) => ({
    date: log.logDate,
    completed: log.completed,
    isBackfilled: log.isBackfilled,
  }));
}

interface CompletionStats {
  period: "week" | "month";
  rate: number; // 0 to 1
  completedDays: number;
  expectedDays: number;
}

export async function getHabitCompletionStats(
  habitId: string,
  userId: string,
  period: "week" | "month"
): Promise<CompletionStats> {
  const habit = await Habit.findOne({ _id: habitId, userId });
  if (!habit) throw { status: 404, message: "Habit not found" };

  const now = DateTime.now();
  const start = period === "week" ? now.startOf("week") : now.startOf("month");
  const end = now;

  const startStr = start.toFormat("yyyy-LL-dd");
  const endStr = end.toFormat("yyyy-LL-dd");

  const completedCount = await HabitLog.countDocuments({
    habitId,
    logDate: { $gte: startStr, $lte: endStr },
  });

  // "Expected" days depends on frequency — daily = every day so far in period;
  // x_per_week = timesPerWeek scaled to elapsed weeks; interval = elapsed/intervalDays
  const daysElapsed = Math.floor(end.diff(start, "days").days) + 1;
  let expectedDays: number;

  if (habit.frequency.type === "daily") {
    expectedDays = daysElapsed;
  } else if (habit.frequency.type === "x_per_week") {
    const weeksElapsed = daysElapsed / 7;
    expectedDays = Math.max(1, Math.round(weeksElapsed * (habit.frequency.timesPerWeek ?? 1)));
  } else if (habit.frequency.type === "interval") {
    expectedDays = Math.max(1, Math.floor(daysElapsed / (habit.frequency.intervalDays ?? 1)));
  } else {
    expectedDays = daysElapsed;
  }

  const rate = expectedDays > 0 ? Math.min(1, completedCount / expectedDays) : 0;

  return { period, rate, completedDays: completedCount, expectedDays };
}

// Overall completion rate across ALL of a user's habits — for a dashboard summary card
export async function getOverallCompletionRate(userId: string, period: "week" | "month") {
  const habits = await Habit.find({ userId, isArchived: false });

  if (habits.length === 0) {
    return { period, rate: 0, habitCount: 0 };
  }

  const stats = await Promise.all(
    habits.map((h) => getHabitCompletionStats(h._id.toString(), userId, period))
  );

  const avgRate = stats.reduce((sum, s) => sum + s.rate, 0) / stats.length;

  return { period, rate: avgRate, habitCount: habits.length };
}