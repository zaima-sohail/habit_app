// src/controllers/analyticsController.ts
import { Response } from "express";
import { AuthedRequest } from "../middleware/auth";
import { HabitScopedRequest } from "../middleware/checkHabitOwnership";
import {
  getHabitHistory,
  getHabitCompletionStats,
  getOverallCompletionRate,
} from "../services/analyticsService";

export async function habitHistory(req: HabitScopedRequest, res: Response) {
  const { from, to } = req.query;
  const habitId = req.params.id as string; // 👈 explicit cast

  const history = await getHabitHistory(
    habitId,
    req.user!.userId,
    from as string | undefined,
    to as string | undefined
  );
  res.json({ history });
}

export async function habitStats(req: HabitScopedRequest, res: Response) {
  const period = (req.query.period as "week" | "month") ?? "week";
  const habitId = req.params.id as string; // 👈 explicit cast

  try {
    const stats = await getHabitCompletionStats(habitId, req.user!.userId, period);
    res.json({ stats });
  } catch (err) {
    const { getHttpStatus, getHttpMessage } = require("../utils/httpError");
    res
      .status(getHttpStatus(err))
      .json({ error: getHttpMessage(err) });
  }
}

export async function overallStats(req: AuthedRequest, res: Response) {
  const period = (req.query.period as "week" | "month") ?? "week";
  const stats = await getOverallCompletionRate(req.user!.userId, period);
  res.json({ stats });
}