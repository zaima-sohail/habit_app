import "./config/env";
import dns from "dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);

import http from "http";
import app from "./app";
import { connectDB } from "./config/db";
import { initSocket } from "./sockets";
import { startReminderGenerator, startReminderDeliverer } from "./jobs/reminderScheduler";
import { env } from "./config/env";

async function start() {
  await connectDB(); // wait for DB before starting anything that queries it

  const httpServer = http.createServer(app);
  initSocket(httpServer); // 👈 yeh missing tha — socket.io ab httpServer se attach hoga

  startReminderGenerator();
  startReminderDeliverer();

  httpServer.listen(env.PORT, () => {
    console.log(`🚀 Server running on http://localhost:${env.PORT}`);
  });
}

start();