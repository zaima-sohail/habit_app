import nodemailer from "nodemailer";
import { env } from "../config/env";

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: Number(env.SMTP_PORT),
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
});

export async function sendReminderEmail(to: string, habitName: string): Promise<void> {
  const info = await transporter.sendMail({
    from: `"Habit Tracker" <${env.SMTP_USER}>`,
    to,
    subject: `Reminder: ${habitName}`,
    html: `<p>Don't forget to complete <strong>${habitName}</strong> today!</p>`,
  });

  console.log("📧 Preview URL:", nodemailer.getTestMessageUrl(info));
}
export async function sendResetEmail(to: string, resetLink: string): Promise<void> {
  const info = await transporter.sendMail({
    from: `"Habit Tracker" <${env.SMTP_USER}>`,
    to,
    subject: "Reset your password",
    html: `<p>Click below to reset your password. This link expires in 15 minutes.</p>
           <a href="${resetLink}">${resetLink}</a>`,
  });
  console.log("📧 Reset email preview:", nodemailer.getTestMessageUrl(info));
}