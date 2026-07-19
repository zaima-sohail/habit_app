import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { checkGoalOwnership } from "../middleware/checkGoalOwnership";
import { createGoalSchema, updateGoalSchema } from "../validators/goalValidators";

import {
  getGoals,
  getGoalById,
  createGoal,
  updateGoal,
  deleteGoal,
  getGoalProgress, // 👈 add karein
} from "../controllers/goalController";
const router = Router();

router.use(requireAuth);

router.get("/", getGoals);
router.post("/", validate(createGoalSchema), createGoal);
router.get("/:id", checkGoalOwnership, getGoalById);
router.get("/:id/progress", checkGoalOwnership, getGoalProgress);
router.patch("/:id", checkGoalOwnership, validate(updateGoalSchema), updateGoal);
router.delete("/:id", checkGoalOwnership, deleteGoal);

export default router;