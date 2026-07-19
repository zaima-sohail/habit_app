import { Response } from "express";
import { AuthedRequest } from "../middleware/auth";
import { User } from "../models/User";
import { Habit } from "../models/Habit";
import { Reminder } from "../models/Reminder";

export async function getAllUsers(req: AuthedRequest, res: Response) {
  const users = await User.find().select("-passwordHash").sort({ createdAt: -1 });

  // Aggregate habit counts in ONE query instead of looping per-user (avoids N+1)
  const habitCounts = await Habit.aggregate([
    { $group: { _id: "$userId", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(habitCounts.map((h) => [h._id.toString(), h.count]));

  const usersWithCounts = users.map((u) => ({
    ...u.toObject(),
    habitCount: countMap.get(u._id.toString()) ?? 0,
  }));

  res.json({ users: usersWithCounts });
}

export async function suspendUser(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: "NotFound", message: "User not found" });

  user.status = "suspended";
  await user.save();
  res.json({ message: "User suspended", user: { id: user._id, status: user.status } });
}

export async function reactivateUser(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: "NotFound", message: "User not found" });

  user.status = "active";
  await user.save();
  res.json({ message: "User reactivated", user: { id: user._id, status: user.status } });
}

export async function getReminderStats(req: AuthedRequest, res: Response) {
  const [scheduled, sent, failed] = await Promise.all([
    Reminder.countDocuments({ status: "scheduled" }),
    Reminder.countDocuments({ status: "sent" }),
    Reminder.countDocuments({ status: "failed" }),
  ]);

  const failedReminders = await Reminder.find({ status: "failed" })
    .populate("userId", "name email")
    .populate("habitId", "name")
    .sort({ updatedAt: -1 })
    .limit(50);

  res.json({ counts: { scheduled, sent, failed }, failedReminders });
}

export async function retryReminder(req: AuthedRequest, res: Response) {
  const reminder = await Reminder.findById(req.params.id);
  if (!reminder) return res.status(404).json({ error: "NotFound" });

  reminder.status = "scheduled"; // deliverer job picks it up next cycle
  await reminder.save();
  res.json({ message: "Reminder queued for retry" });
}