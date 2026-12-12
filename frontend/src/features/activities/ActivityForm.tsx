import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Phone, StickyNote } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { Contact, Deal, TimelineEntry } from "@/shared/api/types";
import { toDateTimeInput } from "@/shared/lib/dates";
import { submitWithErrors } from "@/shared/lib/submit";
import { Field } from "@/shared/ui/Field";
import { FieldError } from "@/shared/ui/FieldError";
import { FormActions } from "@/shared/ui/FormActions";
import { type ActivityValues, activitySchema, toActivityBody } from "./schema";

type Body = ReturnType<typeof toActivityBody>;

type Props = {
  initial?: TimelineEntry;
  contactId?: number;
  dealId?: number;
  contacts: Pick<Contact, "id" | "name" | "organization_id" | "organization_name">[];
  deals: Pick<Deal, "id" | "name" | "organization_id">[];
  now?: Date;
  onSubmit: (body: Body) => Promise<void>;
  onCancel: () => void;
};

const TYPES = [
  { key: "note", name: "Note", Icon: StickyNote },
  { key: "call", name: "Call", Icon: Phone },
  { key: "email", name: "Email", Icon: Mail },
] as const;

const FIELDS = ["type", "description", "occurred_at", "contact_id", "deal_id", "follow_up_date"];

/** The form's first values: the activity being edited, or a new note for now. */
function startValues(
  initial: TimelineEntry | undefined,
  contactId: number | undefined,
  dealId: number | undefined,
  now: Date | undefined,
): ActivityValues {
  if (initial) {
    return {
      type: initial.type,
      description: initial.description,
      occurred_at: initial.occurred_at.slice(0, 16),
      contact_id: initial.contact_id ? String(initial.contact_id) : "",
      deal_id: initial.deal_id ? String(initial.deal_id) : "",
      follow_up_date: initial.follow_up_date ?? "",
    };
  }
  return {
    type: "note",
    description: "",
    occurred_at: toDateTimeInput(now ?? new Date()),
    contact_id: contactId ? String(contactId) : "",
    deal_id: dealId ? String(dealId) : "",
    follow_up_date: "",
  };
}

export function ActivityForm({
  initial,
  contactId,
  dealId,
  contacts,
  deals,
  now,
  onSubmit,
  onCancel,
}: Props) {
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, setError, setFocus, control, formState } =
    useForm<ActivityValues>({
      resolver: zodResolver(activitySchema),
      defaultValues: startValues(initial, contactId, dealId, now),
    });
  const errors = formState.errors;
  // Start typing straight away when the drawer opens.
  useEffect(() => {
    setFocus("description");
  }, [setFocus]);
  const chosenDealId = useWatch({ control, name: "deal_id" });
  const chosenDeal = deals.find((d) => String(d.id) === chosenDealId);
  const dealOrgId = chosenDeal?.organization_id ?? null;
  const first = dealOrgId ? contacts.filter((c) => c.organization_id === dealOrgId) : [];
  const rest = contacts.filter((c) => !first.includes(c));
  const orgName = first[0]?.organization_name;

  const save = handleSubmit(async (values) => {
    setFormError(await submitWithErrors(() => onSubmit(toActivityBody(values)), setError, FIELDS));
  });

  const contactLabel = (c: (typeof contacts)[number]) =>
    first.length && c.organization_name ? `${c.name} (${c.organization_name})` : c.name;

  return (
    <form className="form" onSubmit={save} noValidate>
      <fieldset className="field">
        <legend>Type</legend>
        <div className="segmented" role="radiogroup" aria-label="Type">
          {TYPES.map(({ key, name, Icon }) => (
            <label key={key} className="segment">
              <input type="radio" value={key} {...register("type")} />
              <Icon size={15} aria-hidden="true" />
              {name}
            </label>
          ))}
        </div>
        <FieldError id="activity-type-error" message={errors.type?.message} />
      </fieldset>
      <Field label="Description" error={errors.description?.message}>
        <textarea rows={3} {...register("description")} />
      </Field>
      <Field label="When" error={errors.occurred_at?.message}>
        <input type="datetime-local" {...register("occurred_at")} />
      </Field>
      <Field label="Contact" error={errors.contact_id?.message}>
        <select {...register("contact_id")}>
          <option value="">No contact</option>
          {first.length ? (
            <>
              <optgroup label={`At ${orgName}`}>
                {first.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Everyone else">
                {rest.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {contactLabel(c)}
                  </option>
                ))}
              </optgroup>
            </>
          ) : (
            rest.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))
          )}
        </select>
      </Field>
      <Field label="Deal" error={errors.deal_id?.message}>
        <select {...register("deal_id")}>
          <option value="">No deal</option>
          {deals.map((d) => (
            <option key={d.id} value={String(d.id)}>
              {d.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Follow-up date (optional)" error={errors.follow_up_date?.message}>
        <input type="date" {...register("follow_up_date")} />
      </Field>
      <FormActions onCancel={onCancel} busy={formState.isSubmitting} error={formError} />
    </form>
  );
}
