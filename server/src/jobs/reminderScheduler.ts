import cron from "node-cron";
import { Habit } from "../models/Habit";
import type { IHabit } from "../models/Habit";
import type { IUser } from "../models/User";
import { Reminder } from "../models/Reminder";
import { sendReminderEmail } from "../utils/mailer";
import { getIO } from "../sockets";
import { DateTime } from "luxon";


// JOB 1 — runs every minute, generates Reminder docs for habits whose
// reminderTimes match "now" in the user's own timezone.
export function startReminderGenerator() {
  cron.schedule("* * * * *", async () => {
    console.log("🔄 Reminder generator running at", new Date().toLocaleTimeString());

    const habits = await Habit.find({ isArchived: false }).populate("userId");
    console.log(`Checking ${habits.length} habit(s)...`);

    for (const habit of habits) {
      const user = habit.userId as unknown as IUser;


      const nowLocal = DateTime.now().setZone(user.timezone);

      const currentHHMM = nowLocal.toFormat("HH:mm");


      console.log(`Habit "${habit.name}" wants ${habit.reminderTimes}, now is ${currentHHMM}`);

      if (habit.reminderTimes.includes(currentHHMM)) {
        console.log(`✅ Match found for "${habit.name}" — creating reminder`);
        const scheduledFor = nowLocal.toUTC().toJSDate();
        try {
          await Reminder.create({
            habitId: habit._id,
            userId: user._id,
            scheduledFor,
            channel: "email",
          });
        } catch (err) {
          const code = (err as { code?: unknown }).code;
          if (code !== 11000) console.error("Reminder creation error:", err);
          // 11000 = already generated this minute, ignore (idempotent)
        }
      }
    }
  });
}

// JOB 2 — runs every minute, delivers any "scheduled" reminders that are due.
export function startReminderDeliverer() {
  cron.schedule("* * * * *", async () => {
    const dueReminders = await Reminder.find({ status: "scheduled" })
      .populate("userId")
      .populate("habitId");

    if (dueReminders.length > 0) {
      console.log(`📬 Delivering ${dueReminders.length} reminder(s)...`);
    }

    for (const reminder of dueReminders) {
      const user = reminder.userId as unknown as IUser;
      const habit = reminder.habitId as unknown as IHabit;




      try {

        await sendReminderEmail(user.email, habit.name);
        reminder.status = "sent";
        reminder.sentAt = new Date();
        await reminder.save();
        console.log(`✅ Reminder sent for "${habit.name}"`);
      } catch (err) {
        reminder.status = "failed";
        reminder.attempts += 1;
        reminder.lastError = err instanceof Error ? err.message : "Reminder sending failed";
        await reminder.save();
        const message = err instanceof Error ? err.message : String(err);
        console.error(`❌ Reminder failed for "${habit.name}":`, message);


        const failureCount = await Reminder.countDocuments({ status: "failed" });
        const totalCount = await Reminder.countDocuments({});
        const failureRate = totalCount > 0 ? failureCount / totalCount : 0;

        if (failureRate > 0.1) {
          getIO().to("admins").emit("reminder:failure_alert", {
            failureRate,
            failureCount,
            timestamp: new Date().toISOString(),
          });
        }
      }
    }
  });
}