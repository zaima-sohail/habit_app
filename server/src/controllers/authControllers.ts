import { Request, Response } from "express";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { User } from "../models/User";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/token";
import { RegisterInput, LoginInput } from "../validators/authValidators";
import { env } from "../config/env";
import { sendResetEmail } from "../utils/mailer";
import { AuthedRequest } from "../middleware/auth";

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
};

export async function register(req: Request<{}, {}, RegisterInput>, res: Response) {
  const { name, email, password, timezone } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ error: "EmailInUse", message: "Email already registered" });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash, timezone });

  const accessToken = signAccessToken({ userId: user._id.toString(), role: user.role });
  const refreshToken = signRefreshToken({ userId: user._id.toString(), role: user.role });

  res
    .cookie("accessToken", accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 })
    .cookie("refreshToken", refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 })
    .status(201)
    .json({
      message: "Registered successfully",
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
}

export async function login(req: Request<{}, {}, LoginInput>, res: Response) {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(401).json({ error: "InvalidCredentials", message: "Invalid email or password" });
  }

  if (user.status === "suspended") {
    return res.status(403).json({ error: "AccountSuspended", message: "This account has been suspended" });
  }

  const validPassword = await bcrypt.compare(password, user.passwordHash);
  if (!validPassword) {
    return res.status(401).json({ error: "InvalidCredentials", message: "Invalid email or password" });
  }

  const accessToken = signAccessToken({ userId: user._id.toString(), role: user.role });
  const refreshToken = signRefreshToken({ userId: user._id.toString(), role: user.role });

  res
    .cookie("accessToken", accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 })
    .cookie("refreshToken", refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 })
    .json({
      message: "Login successful",
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
}

export async function refresh(req: Request, res: Response) {
  const token = req.cookies?.refreshToken;
  if (!token) {
    return res.status(401).json({ error: "NoRefreshToken" });
  }

  try {
    const payload = verifyRefreshToken(token);
    const accessToken = signAccessToken({ userId: payload.userId, role: payload.role });
    res.cookie("accessToken", accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
    res.json({ message: "Token refreshed", ok: true });
  } catch {
    return res.status(401).json({ error: "InvalidRefreshToken" });
  }
}

export function logout(_req: Request, res: Response) {
  res
    .clearCookie("accessToken", cookieOptions)
    .clearCookie("refreshToken", cookieOptions)
    .json({ message: "Logged out successfully", ok: true });
}

export async function forgotPassword(req: Request, res: Response) {
  const { email } = req.body;
  const user = await User.findOne({ email });

  // Always return the same generic response — never reveal whether the email exists
  const genericResponse = { message: "If that email is registered, a reset link has been sent." };

  if (!user) {
    return res.json(genericResponse);
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 min
  await user.save();

  const resetLink = `${env.CLIENT_ORIGIN}/reset-password?token=${rawToken}`;

  await sendResetEmail(user.email, resetLink);

  res.json(genericResponse);
}

export async function resetPassword(req: Request, res: Response) {
  const { token, newPassword } = req.body;

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select("+resetPasswordToken +resetPasswordExpires");

  if (!user) {
    return res.status(400).json({ error: "InvalidOrExpiredToken", message: "Reset link is invalid or has expired" });
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ message: "Password reset successful" });
}
export async function getProfile(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.user!.userId).select("-passwordHash");
  res.json({ user });
}

export async function updateProfile(req: AuthedRequest, res: Response) {
  const { name, timezone, notificationPrefs } = req.body;
  const user = await User.findById(req.user!.userId);
  if (!user) return res.status(404).json({ error: "NotFound" });

  if (name) user.name = name;
  if (timezone) user.timezone = timezone;
  if (notificationPrefs) user.notificationPrefs = notificationPrefs;
  await user.save();

  res.json({ message: "Profile updated", user: { id: user._id, name: user.name, email: user.email, timezone: user.timezone, notificationPrefs: user.notificationPrefs } });
}