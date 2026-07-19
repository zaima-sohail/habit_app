import { Response, NextFunction } from "express";
import { AuthedRequest } from "./auth";
import { Goal, IGoal } from "../models/Goal";

export interface GoalScopedRequest extends AuthedRequest {
  goal?: IGoal;
}

export async function checkGoalOwnership(req: GoalScopedRequest, res: Response, next: NextFunction) {
  const goal = await Goal.findById(req.params.id);

  if (!goal) {
    return res.status(404).json({ error: "NotFound", message: "Goal not found" });
  }

  if (goal.userId.toString() !== req.user!.userId) {
    return res.status(403).json({ error: "Forbidden", message: "You do not own this goal" });
  }

  req.goal = goal;
  next();
}