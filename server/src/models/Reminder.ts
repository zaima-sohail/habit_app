import { Schema, model, Document, Types } from "mongoose";

export type ReminderStatus = "scheduled" | "sent" | "failed";

export interface IReminder extends Document {
  _id: Types.ObjectId;
  habitId: Types.ObjectId;
  userId: Types.ObjectId;
  scheduledFor: Date;        // exact UTC instant this reminder should fire
  status: ReminderStatus;
  channel: "email" | "push";
  attempts: number;
  lastError?: string;
  sentAt?: Date;
  createdAt: Date;
}

const reminderSchema = new Schema<IReminder>(
  {
    habitId: { type: Schema.Types.ObjectId, ref: "Habit", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    scheduledFor: { type: Date, required: true, index: true },
    status: { type: String, enum: ["scheduled", "sent", "failed"], default: "scheduled" },
    channel: { type: String, enum: ["email", "push"], default: "email" },
    attempts: { type: Number, default: 0 },
    lastError: String,
    sentAt: Date,
  },
  { timestamps: true }
);

// Idempotency guard: never schedule the same habit+time twice
reminderSchema.index({ habitId: 1, scheduledFor: 1 }, { unique: true });

export const Reminder = model<IReminder>("Reminder", reminderSchema);