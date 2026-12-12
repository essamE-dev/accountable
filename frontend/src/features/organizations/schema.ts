import { z } from "zod";
import { MESSAGES } from "@/shared/lib/messages";
import { blankToNull, isWebsite, requiredText } from "@/shared/lib/validation";

export const organizationSchema = z.object({
  name: requiredText(MESSAGES.name),
  website: z.string().refine(isWebsite, { error: MESSAGES.website }),
  industry: z.string(),
  notes: z.string(),
});

export type OrganizationValues = z.infer<typeof organizationSchema>;

export const emptyOrganization: OrganizationValues = {
  name: "",
  website: "",
  industry: "",
  notes: "",
};

export function toOrganizationBody(values: OrganizationValues) {
  return {
    name: values.name.trim(),
    website: blankToNull(values.website),
    industry: blankToNull(values.industry),
    notes: blankToNull(values.notes),
  };
}
