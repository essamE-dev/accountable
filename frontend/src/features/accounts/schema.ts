import { z } from "zod";
import { MESSAGES } from "@/shared/lib/messages";
import { isEmail } from "@/shared/lib/validation";

export const signInSchema = z.object({
  email: z.string().refine(isEmail, { error: MESSAGES.email }),
  password: z.string().min(1, { error: "Enter your password" }),
});

export type SignInValues = z.infer<typeof signInSchema>;
