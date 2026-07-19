import { Schema, model, Document, Types } from "mongoose";

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: "user" | "admin";
  timezone: string; // IANA tz, e.g. "Asia/Karachi"
  status: "active" | "suspended";
  notificationPrefs: {
    email: boolean;
    push: boolean;
  };
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    timezone: { type: String, required: true, default: "UTC" },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
    notificationPrefs: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: false },
    },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

export const User = model<IUser>("User", userSchema);