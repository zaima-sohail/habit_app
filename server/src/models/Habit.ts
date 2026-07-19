import { Schema, model, Document, Types } from "mongoose";

export type FrequencyType = "daily" | "weekdays" | "x_per_week" | "interval";

export interface IHabit extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  name: string;
  emoji: string;
  category: "Health" | "Fitness" | "Learning" | "Mindfulness" | "Finance" | "Custom";
  frequency: {
    type: FrequencyType;
    daysOfWeek?: number[];     // 0-6, for "weekdays" or specific-day patterns
    timesPerWeek?: number;     // for "x_per_week"
    intervalDays?: number;     // for "interval" e.g. every 3 days
  };
  reminderTimes: string[];     // "HH:mm" in user's local time
  isArchived: boolean;
  currentStreak: number;
  longestStreak: number;
  createdAt: Date;
}

const habitSchema = new Schema<IHabit>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    emoji: { type: String, default: "✅" },
    category: {
      type: String,
      enum: ["Health", "Fitness", "Learning", "Mindfulness", "Finance", "Custom"],
      default: "Custom",
    },
    frequency: {
      type: {
        type: String,
        enum: ["daily", "weekdays", "x_per_week", "interval"],
        required: true,
      },
      daysOfWeek: [Number],
      timesPerWeek: Number,
      intervalDays: Number,
    },
    reminderTimes: [String],
    isArchived: { type: Boolean, default: false },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Habit = model<IHabit>("Habit", habitSchema);