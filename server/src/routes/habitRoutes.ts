// src/routes/habitRoutes.ts
import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { checkHabitOwnership } from "../middleware/checkHabitOwnership";
import {
  getHabits,
  getHabitById,
  createHabit,
  updateHabit,
  archiveHabit,
  deleteHabit,
} from "../controllers/habitController";
import { checkIn, undoCheckInController } from "../controllers/checkinController";
// ...
import { habitHistory, habitStats, overallStats } from "../controllers/analyticsController";
import rateLimit from "express-rate-limit";

const checkinLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: "TooManyRequests", message: "Too many check-in attempts, slow down" },
});


const router = Router();

router.use(requireAuth);

router.get("/", getHabits);
router.post("/", createHabit);
router.get("/:id", checkHabitOwnership, getHabitById);
router.patch("/:id", checkHabitOwnership, updateHabit);
router.patch("/:id/archive", checkHabitOwnership, archiveHabit);
router.delete("/:id", checkHabitOwnership, deleteHabit);
// add to habitRoutes.ts


// ...
router.post("/:habitId/checkin", checkinLimiter, checkIn);
router.delete("/:habitId/checkin", undoCheckInController);
router.get("/:id/history", checkHabitOwnership, habitHistory);
router.get("/:id/stats", checkHabitOwnership, habitStats);
router.get("/stats/overall", overallStats); 
export default router;