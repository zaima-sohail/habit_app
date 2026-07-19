import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { getMyReminders } from "../controllers/reminderController";

const router = Router();
router.use(requireAuth);
router.get("/", getMyReminders);

export default router;