import { Response } from "express";
import { AuthedRequest } from "../middleware/auth";
import { Reminder } from "../models/Reminder";

export async function getMyReminders(req: AuthedRequest, res: Response) {
  const reminders = await Reminder.find({ userId: req.user!.userId })
    .populate("habitId", "name emoji")
    .sort({ scheduledFor: -1 })
    .limit(20);

  res.json({ reminders });
}