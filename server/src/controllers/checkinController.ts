// src/controllers/checkinController.ts
import { Response } from "express";
import { AuthedRequest } from "../middleware/auth";
import { checkInHabit, undoCheckIn } from "../services/checkinService";
import { getErrorMessage, getErrorStatus } from "../utils/errorHelpers";
import { getIO } from "../sockets";

export async function checkIn(req: AuthedRequest, res: Response) {
  try {
    const habitId = req.params.habitId as string;
    const targetDate = req.body?.date as string | undefined;

    const result = await checkInHabit(habitId, req.user!.userId, targetDate);

    // emit live event to admin dashboard — this is what powers the live feed
    getIO().to("admins").emit("habit:checkin", {
      userId: req.user!.userId,
      habitId,
      logDate: result.log.logDate,
      currentStreak: result.currentStreak,
      timestamp: new Date().toISOString(),
    });

    res.status(201).json(result);
  } catch (err: unknown) {
    res.status(getErrorStatus(err) ?? 500).json({ error: getErrorMessage(err) });
  }
}

export async function undoCheckInController(req: AuthedRequest, res: Response) {
  try {
    const habitId = req.params.habitId as string;
    const targetDate = req.body?.date as string | undefined;

    const result = await undoCheckIn(habitId, req.user!.userId, targetDate);
    res.status(200).json({ message: "Check-in undone", ...result });
  } catch (err: unknown) {
    res.status(getErrorStatus(err) ?? 500).json({ error: getErrorMessage(err) });
  }
}