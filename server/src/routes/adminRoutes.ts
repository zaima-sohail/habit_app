import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { requireAdmin } from "../middleware/requireAdmin";
import {
  getAllUsers,
  suspendUser,
  reactivateUser,
  getReminderStats,
  retryReminder,
} from "../controllers/adminControllers";

const router = Router();

router.use(requireAuth, requireAdmin); // sab routes yahan se neeche admin-only hain

router.get("/users", getAllUsers);
router.patch("/users/:id/suspend", suspendUser);
router.patch("/users/:id/reactivate", reactivateUser);
router.get("/reminders/stats", getReminderStats);
router.patch("/reminders/:id/retry", retryReminder);

export default router;