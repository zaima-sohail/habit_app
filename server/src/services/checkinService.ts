import { HabitLog } from "../models/HabitLog";
import { Habit } from "../models/Habit";
import { User } from "../models/User";
import { getLocalDateString, daysBetween, subtractDays } from "../utils/dateHelpers";
import { DateTime } from "luxon";

interface CheckInResult {
  log: InstanceType<typeof HabitLog>;
  streakChanged: boolean;
  currentStreak: number;
  longestStreak: number;
}

export async function checkInHabit(
  habitId: string,
  userId: string,
  targetDate?: string // optional, for backfill; defaults to "today" in user's tz
): Promise<CheckInResult> {
  const [habit, user] = await Promise.all([
    Habit.findOne({ _id: habitId, userId }),
    User.findById(userId),
  ]);

  if (!habit) throw { status: 404, message: "Habit not found" };
  if (!user) throw { status: 404, message: "User not found" };

  const logDate = targetDate ?? getLocalDateString(user.timezone);
  const isBackfilled = logDate !== getLocalDateString(user.timezone);

  // THE race-condition-safe part: try to insert; if it already exists, the unique
  // index on (habitId, logDate) throws E11000 and we just return the existing log
  // as a no-op instead of double-counting the streak.
  let log;
  let alreadyExisted = false;
  try {
    log = await HabitLog.create({
      habitId: habit._id,
      userId,
      logDate,
      completed: true,
      isBackfilled,
    });
  } catch (err) {
    const code = (err as { code?: unknown }).code;
    if (code === 11000) {
      alreadyExisted = true;
      log = await HabitLog.findOne({ habitId: habit._id, logDate });
    } else {
      throw err;
    }
  }

  if (alreadyExisted) {
    // Duplicate tap/tab — return current state, don't touch the streak again
    return {
      log: log!,
      streakChanged: false,
      currentStreak: habit.currentStreak,
      longestStreak: habit.longestStreak,
    };
  }

  // Only recalculate streak if this was a genuinely new log
  const { currentStreak, longestStreak } = await recalculateStreakOnCheckIn(habit, logDate);

  habit.currentStreak = currentStreak;
  habit.longestStreak = longestStreak;
  await habit.save();

  return { log: log!, streakChanged: true, currentStreak, longestStreak };
}
export async function undoCheckIn(
  habitId: string,
  userId: string,
  targetDate?: string
): Promise<{ currentStreak: number; longestStreak: number }> {
  const [habit, user] = await Promise.all([
    Habit.findOne({ _id: habitId, userId }),
    User.findById(userId),
  ]);

  if (!habit) throw { status: 404, message: "Habit not found" };
  if (!user) throw { status: 404, message: "User not found" };

  const logDate = targetDate ?? getLocalDateString(user.timezone);

  const deleted = await HabitLog.findOneAndDelete({ habitId: habit._id, logDate });

  if (!deleted) {
    return { currentStreak: habit.currentStreak, longestStreak: habit.longestStreak };
  }

  const { currentStreak, longestStreak } = await recomputeStreakFromLogs(habit);

  habit.currentStreak = currentStreak;
  habit.longestStreak = longestStreak;
  await habit.save();

  return { currentStreak, longestStreak };
}

async function recomputeStreakFromLogs(
  habit: InstanceType<typeof Habit>
): Promise<{ currentStreak: number; longestStreak: number }> {
  const logs = await HabitLog.find({ habitId: habit._id }).sort({ logDate: 1 });

  if (logs.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let longest = 1;
  let current = 1;

  for (let i = 1; i < logs.length; i++) {
    const gap = daysBetween(logs[i - 1].logDate, logs[i].logDate);
    if (gap === 1) {
      current += 1;
    } else {
      current = 1;
    }
    longest = Math.max(longest, current);
  }

  return { currentStreak: current, longestStreak: longest };
}
async function recalculateStreakOnCheckIn(
  habit: InstanceType<typeof Habit>,
  newLogDate: string
): Promise<{ currentStreak: number; longestStreak: number }> {
  // For "daily" habits: streak continues if newLogDate is exactly 1 day after
  // the previous logged date. For non-daily (x_per_week etc.), we recompute
  // over a rolling window rather than day-by-day chaining.
  if (habit.frequency.type === "daily") {
    const lastLog = await HabitLog.findOne({
      habitId: habit._id,
      logDate: { $lt: newLogDate },
    }).sort({ logDate: -1 });

    let newStreak: number;
    if (!lastLog) {
      newStreak = 1; // first ever log
    } else {
      const gap = daysBetween(lastLog.logDate, newLogDate);
      newStreak = gap === 1 ? habit.currentStreak + 1 : 1; // gap>1 breaks the streak
    }

    return {
      currentStreak: newStreak,
      longestStreak: Math.max(newStreak, habit.longestStreak),
    };
  }

  // Non-daily frequencies: recompute properly (cheaper to be correct than clever here)
  return recomputeStreakForNonDaily(habit);
}


async function recomputeStreakForNonDaily(
  habit: InstanceType<typeof Habit>
): Promise<{ currentStreak: number; longestStreak: number }> {
  const logs = await HabitLog.find({ habitId: habit._id }).sort({ logDate: 1 });
  if (logs.length === 0) return { currentStreak: 0, longestStreak: 0 };

  if (habit.frequency.type === "x_per_week") {
    return computeXPerWeekStreak(logs, habit.frequency.timesPerWeek ?? 1);
  }

  if (habit.frequency.type === "interval") {
    return computeIntervalStreak(logs, habit.frequency.intervalDays ?? 1);
  }

  return { currentStreak: habit.currentStreak, longestStreak: habit.longestStreak };
}

// Bucket logs into Mon-Sun weeks, count consecutive weeks meeting the target
function computeXPerWeekStreak(
  logs: { logDate: string }[],
  timesPerWeek: number
): { currentStreak: number; longestStreak: number } {
  const weekBuckets = new Map<string, number>();

  for (const log of logs) {
    const dt = DateTime.fromFormat(log.logDate, "yyyy-LL-dd");
    const weekKey = dt.startOf("week").toFormat("yyyy-LL-dd"); // Monday of that week
    weekBuckets.set(weekKey, (weekBuckets.get(weekKey) ?? 0) + 1);
  }

  const sortedWeeks = Array.from(weekBuckets.keys()).sort();
  let current = 0;
  let longest = 0;

  for (let i = 0; i < sortedWeeks.length; i++) {
    const count = weekBuckets.get(sortedWeeks[i])!;
    const met = count >= timesPerWeek;

    if (met) {
      if (i === 0) {
        current = 1;
      } else {
        const prevWeek = DateTime.fromFormat(sortedWeeks[i - 1], "yyyy-LL-dd");
        const thisWeek = DateTime.fromFormat(sortedWeeks[i], "yyyy-LL-dd");
        const gapWeeks = thisWeek.diff(prevWeek, "weeks").weeks;
        current = gapWeeks === 1 ? current + 1 : 1;
      }
      longest = Math.max(longest, current);
    } else {
      current = 0;
    }
  }

  // Only count current streak as "active" if the most recent week is this week or last week
  const lastWeek = DateTime.fromFormat(sortedWeeks[sortedWeeks.length - 1], "yyyy-LL-dd");
  const thisWeekStart = DateTime.now().startOf("week");
  const weeksSinceLast = thisWeekStart.diff(lastWeek, "weeks").weeks;
  if (weeksSinceLast > 1) current = 0; // streak went cold

  return { currentStreak: current, longestStreak: longest };
}

// For "every N days" habits — streak = consecutive on-schedule check-ins
function computeIntervalStreak(
  logs: { logDate: string }[],
  intervalDays: number
): { currentStreak: number; longestStreak: number } {
  let current = 1;
  let longest = 1;

  for (let i = 1; i < logs.length; i++) {
    const prev = DateTime.fromFormat(logs[i - 1].logDate, "yyyy-LL-dd");
    const curr = DateTime.fromFormat(logs[i].logDate, "yyyy-LL-dd");
    const gap = curr.diff(prev, "days").days;

    // Allow the exact interval (or faster) to count as maintaining the streak
    current = gap <= intervalDays ? current + 1 : 1;
    longest = Math.max(longest, current);
  }

  return { currentStreak: current, longestStreak: longest };
}