// src/middleware/checkHabitOwnership.ts
import { Response, NextFunction } from "express";
import { AuthedRequest } from "./auth";
import { Habit, IHabit } from "../models/Habit";

export interface HabitScopedRequest extends AuthedRequest {
  habit?: IHabit;
}

export async function checkHabitOwnership(req: HabitScopedRequest, res: Response, next: NextFunction) {
  const habit = await Habit.findById(req.params.id);

  if (!habit) {
    return res.status(404).json({ error: "NotFound", message: "Habit not found" });
  }

  if (habit.userId.toString() !== req.user!.userId) {
    return res.status(403).json({ error: "Forbidden", message: "You do not own this habit" });
  }

  req.habit = habit;
  next();
}