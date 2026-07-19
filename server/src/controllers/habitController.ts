// src/controllers/habitController.ts
import { Response } from "express";
import { AuthedRequest } from "../middleware/auth";
import { HabitScopedRequest } from "../middleware/checkHabitOwnership";
import { Habit } from "../models/Habit";
import { HabitLog } from "../models/HabitLog";
import { User } from "../models/User";
import { getLocalDateString } from "../utils/dateHelpers";

export async function getHabits(req: AuthedRequest, res: Response) {
  const includeArchived = req.query.includeArchived === "true";
  const filter: Record<string, unknown> = { userId: req.user!.userId };
  if (!includeArchived) filter.isArchived = false;

  const [habits, user] = await Promise.all([
    Habit.find(filter).sort({ createdAt: -1 }),
    User.findById(req.user!.userId),
  ]);

  const today = getLocalDateString(user!.timezone);

  // Single query for all today's logs instead of one query per habit (avoids N+1)
  const todaysLogs = await HabitLog.find({
    userId: req.user!.userId,
    logDate: today,
  });
  const checkedInHabitIds = new Set(todaysLogs.map((log) => log.habitId.toString()));

  const habitsWithStatus = habits.map((h) => ({
    ...h.toObject(),
    checkedInToday: checkedInHabitIds.has(h._id.toString()),
  }));

  res.json({ habits: habitsWithStatus });
}

export async function getHabitById(req: HabitScopedRequest, res: Response) {
  res.json({ habit: req.habit });
}

export async function createHabit(req: AuthedRequest, res: Response) {
  const habit = await Habit.create({ ...req.body, userId: req.user!.userId });
  res.status(201).json({ habit });
}

export async function updateHabit(req: HabitScopedRequest, res: Response) {
  Object.assign(req.habit!, req.body);
  await req.habit!.save();
  res.json({ habit: req.habit });
}

export async function archiveHabit(req: HabitScopedRequest, res: Response) {
  req.habit!.isArchived = true;
  await req.habit!.save();
  res.json({ habit: req.habit });
}

export async function deleteHabit(req: HabitScopedRequest, res: Response) {
  await req.habit!.deleteOne();
  res.status(200).json({
    message: "Habit deleted successfully",
    habitId: req.habit!._id,
  });
}