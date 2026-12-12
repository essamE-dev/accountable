import { z } from "zod";
import { MESSAGES } from "@/shared/lib/messages";
import { blankToNull, isEmail, requiredText } from "@/shared/lib/validation";

export const contactSchema = z.object({
  name: requiredText(MESSAGES.name),
  email: z.string().refine(isEmail, { error: MESSAGES.email }),
  phone: z.string(),
  job_title: z.string(),
  organization_id: requiredText(MESSAGES.organization_id),
  status: z
    .string()
    .refine((v) => ["lead", "qualified", "customer"].includes(v), { error: MESSAGES.status }),
});

export type ContactValues = z.infer<typeof contactSchema>;

export const emptyContact: ContactValues = {
  name: "",
  email: "",
  phone: "",
  job_title: "",
  organization_id: "",
  status: "",
};

export function toContactBody(values: ContactValues) {
  return {
    name: values.name.trim(),
    email: values.email.trim(),
    phone: blankToNull(values.phone),
    job_title: blankToNull(values.job_title),
    organization_id: Number(values.organization_id),
    status: values.status,
  };
}
