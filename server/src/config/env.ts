import dotenv from "dotenv";
dotenv.config(); // must run before we read process.env below

import { z } from "zod";

const envSchema = z.object({
  PORT: z.string().default("4000"),
  MONGO_URI: z.string().min(1, "MONGO_URI is required"),
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 chars"),
  JWT_REFRESH_SECRET: z.string().min(32, "JWT_REFRESH_SECRET must be at least 32 chars"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  CLIENT_ORIGIN: z.string().url(),
  SMTP_HOST: z.string(),
SMTP_PORT: z.string(),
SMTP_USER: z.string(),
SMTP_PASS: z.string(),
});

export const env = envSchema.parse(process.env);