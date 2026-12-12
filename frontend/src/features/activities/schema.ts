import { z } from "zod";
import { MESSAGES } from "@/shared/lib/messages";
import { requiredText } from "@/shared/lib/validation";

export const activitySchema = z
  .object({
    type: z.string().refine((v) => ["note", "call", "email"].includes(v), { error: MESSAGES.type }),
    description: requiredText(MESSAGES.description),
    occurred_at: requiredText(MESSAGES.occurred_at),
    contact_id: z.string(),
    deal_id: z.string(),
    follow_up_date: z.string(),
  })
  .refine((v) => v.contact_id !== "" || v.deal_id !== "", {
    error: MESSAGES.contact_or_deal,
    path: ["contact_id"],
  });

export type ActivityValues = z.infer<typeof activitySchema>;

export function toActivityBody(values: ActivityValues) {
  const when = values.occurred_at.length === 16 ? `${values.occurred_at}:00` : values.occurred_at;
  return {
    type: values.type,
    description: values.description.trim(),
    occurred_at: when,
    contact_id: values.contact_id ? Number(values.contact_id) : null,
    deal_id: values.deal_id ? Number(values.deal_id) : null,
    follow_up_date: values.follow_up_date || null,
  };
}
