import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import authRoutes from "./routes/authRoutes";
import habitRoutes from "./routes/habitRoutes";
import goalRoutes from "./routes/goalRoutes";
import helmet from "helmet";
import adminRoutes from "./routes/adminRoutes";

import notificationRoutes from "./routes/notificationRoutes";


const app = express();
app.use(helmet());      
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
  res.send("Habit Tracker API Running 🚀");
});

app.use("/api/auth", authRoutes);
app.use("/api/habits", habitRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);
export default app;