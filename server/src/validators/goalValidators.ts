import { z } from "zod";

export const createGoalSchema = z.object({
  title: z.string().min(1).max(150),
  linkedHabitIds: z.array(z.string()).optional().default([]),
  targetValue: z.number().positive().optional(),
  targetDate: z.string().datetime().optional(),
});

export const updateGoalSchema = z.object({
  title: z.string().min(1).max(150).optional(),
  linkedHabitIds: z.array(z.string()).optional(),
  targetValue: z.number().positive().optional(),
  targetDate: z.string().datetime().optional(),
  currentValue: z.number().min(0).optional(),   // 👈 yeh line missing thi
  isCompleted: z.boolean().optional(),           // bonus: manually complete mark karne ke liye
});

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;