import { z } from "zod";
import { MESSAGES } from "@/shared/lib/messages";
import { parseMoney, requiredText } from "@/shared/lib/validation";

const STAGE_KEYS = ["new", "qualified", "proposal", "negotiation", "won", "lost"];
/** Same limit as the backend (MAX_VALUE in backend/app/deals/schemas.py). */
export const MAX_VALUE = 1_000_000_000;

export const dealSchema = z.object({
  name: requiredText(MESSAGES.name),
  organization_id: requiredText(MESSAGES.organization_id),
  contact_id: requiredText(MESSAGES.contact_id),
  stage: z.string().refine((v) => STAGE_KEYS.includes(v), { error: MESSAGES.stage }),
  value: z
    .string()
    .refine((v) => parseMoney(v) >= 0 && parseMoney(v) <= MAX_VALUE, { error: MESSAGES.value }),
  probability: z
    .string()
    .refine((v) => v.trim() === "" || (/^\d+$/.test(v.trim()) && Number(v) <= 100), {
      error: MESSAGES.probability,
    }),
  close_date: requiredText(MESSAGES.close_date),
});

export type DealValues = z.infer<typeof dealSchema>;

export const emptyDeal: DealValues = {
  name: "",
  organization_id: "",
  contact_id: "",
  stage: "new",
  value: "",
  probability: "10",
  close_date: "",
};

/** `typed`: the probability was typed by hand, so the backend keeps it even on a stage change. */
export function toDealBody(values: DealValues, typed = false) {
  return {
    name: values.name.trim(),
    organization_id: Number(values.organization_id),
    contact_id: Number(values.contact_id),
    stage: values.stage,
    value: parseMoney(values.value),
    probability: values.probability.trim() === "" ? null : Number(values.probability),
    probability_typed: typed,
    close_date: values.close_date,
  };
}
