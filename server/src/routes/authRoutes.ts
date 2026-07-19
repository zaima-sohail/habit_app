import { Router } from "express";
import rateLimit from "express-rate-limit";
import { register, login, refresh, logout } from "../controllers/authControllers";
import { validate } from "../middleware/validate";
import { registerSchema, loginSchema } from "../validators/authValidators";
import { forgotPassword, resetPassword,getProfile, updateProfile } from "../controllers/authControllers";
import { forgotPasswordSchema, resetPasswordSchema } from "../validators/authValidators";

import { requireAuth } from "../middleware/auth";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: "TooManyAttempts", message: "Too many login attempts, try again later" },
});

router.post("/register", validate(registerSchema), register);
router.post("/login", loginLimiter, validate(loginSchema), login);
router.post("/refresh", refresh);
router.post("/logout", logout);

router.post("/forgot-password", validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", validate(resetPasswordSchema), resetPassword);
router.get("/me", requireAuth, getProfile);
router.patch("/me", requireAuth, updateProfile);

export default router;