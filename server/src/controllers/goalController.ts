import { Response } from "express";
import { AuthedRequest } from "../middleware/auth";
import { GoalScopedRequest } from "../middleware/checkGoalOwnership";
import { Goal } from "../models/Goal";

export async function getGoals(req: AuthedRequest, res: Response) {
  const goals = await Goal.find({ userId: req.user!.userId }).sort({ createdAt: -1 });
  res.json({ goals });
}

export async function getGoalById(req: GoalScopedRequest, res: Response) {
  res.json({ goal: req.goal });
}

export async function createGoal(req: AuthedRequest, res: Response) {
  const goal = await Goal.create({ ...req.body, userId: req.user!.userId });
  res.status(201).json({ goal });
}

export async function updateGoal(req: GoalScopedRequest, res: Response) {
  Object.assign(req.goal!, req.body);
  await req.goal!.save();
  res.json({ goal: req.goal });
}

export async function deleteGoal(req: GoalScopedRequest, res: Response) {
  await req.goal!.deleteOne();
  res.status(200).json({ message: "Goal deleted successfully", goalId: req.goal!._id });
}
export async function getGoalProgress(req: GoalScopedRequest, res: Response) {
  const goal = req.goal!;
  const progressPercent = goal.targetValue
    ? Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100))
    : 0;

  res.json({
    progress: {
      currentValue: goal.currentValue,
      targetValue: goal.targetValue,
      progressPercent,
      isCompleted: goal.isCompleted,
      targetDate: goal.targetDate,
    },
  });
}