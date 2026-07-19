// src/models/Goal.ts
import { Schema, model, Document, Types } from "mongoose";

export interface IGoal extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  linkedHabitIds: Types.ObjectId[];
  targetValue?: number;
  targetDate?: Date;
  currentValue: number;
  isCompleted: boolean;
  createdAt: Date;
}

const goalSchema = new Schema<IGoal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    linkedHabitIds: [{ type: Schema.Types.ObjectId, ref: "Habit" }],
    targetValue: Number,
    targetDate: Date,
    currentValue: { type: Number, default: 0 },
    isCompleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Goal = model<IGoal>("Goal", goalSchema);