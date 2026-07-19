import { Schema, model, Document, Types } from "mongoose";

export interface IHabitLog extends Document {
  _id: Types.ObjectId;
  habitId: Types.ObjectId;
  userId: Types.ObjectId;
  logDate: string;       // "YYYY-MM-DD" in the user's local timezone — NOT a Date/UTC timestamp
  completed: boolean;
  isBackfilled: boolean;
  createdAt: Date;
}

const habitLogSchema = new Schema<IHabitLog>(
  {
    habitId: { type: Schema.Types.ObjectId, ref: "Habit", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    logDate: { type: String, required: true }, // stored as local calendar date string
    completed: { type: Boolean, default: true },
    isBackfilled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// THE key line for race-condition safety:
habitLogSchema.index({ habitId: 1, logDate: 1 }, { unique: true });

export const HabitLog = model<IHabitLog>("HabitLog", habitLogSchema);