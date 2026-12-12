import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { Contact, Deal, Organization } from "@/shared/api/types";
import { STAGES, type StageKey, stageOf } from "@/shared/lib/stages";
import { submitWithErrors } from "@/shared/lib/submit";
import { Field } from "@/shared/ui/Field";
import { FormActions } from "@/shared/ui/FormActions";
import { type DealValues, dealSchema, emptyDeal, toDealBody } from "./schema";

type Body = ReturnType<typeof toDealBody>;

type Props = {
  initial?: Deal;
  /** For a new deal: the stage it starts at (from a pipeline column). */
  stage?: StageKey;
  organizations: Pick<Organization, "id" | "name">[];
  contacts: Pick<Contact, "id" | "name" | "organization_id">[];
  onSubmit: (body: Body) => Promise<void>;
  onCancel: () => void;
};

function startValues(initial: Deal | undefined, stage: StageKey | undefined): DealValues {
  if (!initial) {
    const start = stage ?? "new";
    return { ...emptyDeal, stage: start, probability: String(stageOf(start).probability) };
  }
  return {
    name: initial.name,
    organization_id: initial.organization_id ? String(initial.organization_id) : "",
    contact_id: initial.contact_id ? String(initial.contact_id) : "",
    stage: initial.stage,
    value: String(initial.value),
    probability: String(initial.probability),
    close_date: initial.close_date,
  };
}

export function DealForm({ initial, stage, organizations, contacts, onSubmit, onCancel }: Props) {
  const [formError, setFormError] = useState<string | null>(null);
  // Typed over by hand since the form opened or the stage last changed (spec BR-1).
  const [probabilityTyped, setProbabilityTyped] = useState(false);
  const { register, handleSubmit, setError, setValue, setFocus, control, formState } =
    useForm<DealValues>({
      resolver: zodResolver(dealSchema),
      defaultValues: startValues(initial, stage),
    });
  const errors = formState.errors;
  // Start typing straight away when the drawer opens.
  useEffect(() => {
    setFocus("name");
  }, [setFocus]);
  const organizationId = useWatch({ control, name: "organization_id" });
  const contactId = useWatch({ control, name: "contact_id" });

  // Only the chosen organization's contacts (spec concern 6), plus the current one if it moved.
  const contactOptions = contacts.filter(
    (c) =>
      (organizationId !== "" && String(c.organization_id) === organizationId) ||
      String(c.id) === contactId,
  );

  const stageField = register("stage", {
    onChange: (event) => {
      setValue("probability", String(stageOf(event.target.value).probability), {
        shouldValidate: true,
      });
      setProbabilityTyped(false);
    },
  });
  const probabilityField = register("probability", { onChange: () => setProbabilityTyped(true) });
  const organizationField = register("organization_id", {
    onChange: (event) => {
      const stillThere = contacts.some(
        (c) => String(c.id) === contactId && String(c.organization_id) === event.target.value,
      );
      if (!stillThere) setValue("contact_id", "");
    },
  });

  const save = handleSubmit(async (values) => {
    setFormError(
      await submitWithErrors(
        () => onSubmit(toDealBody(values, probabilityTyped)),
        setError,
        Object.keys(emptyDeal),
      ),
    );
  });

  return (
    <form className="form" onSubmit={save} noValidate>
      <Field label="Name" error={errors.name?.message}>
        <input {...register("name")} />
      </Field>
      <Field label="Organization" error={errors.organization_id?.message}>
        <select {...organizationField}>
          <option value="">Pick an organization</option>
          {organizations.map((o) => (
            <option key={o.id} value={String(o.id)}>
              {o.name}
            </option>
          ))}
        </select>
      </Field>
      <Field
        label="Main contact"
        error={errors.contact_id?.message}
        hint={organizationId === "" ? "Pick an organization first" : undefined}
      >
        <select {...register("contact_id")} disabled={organizationId === ""}>
          <option value="">Pick a main contact</option>
          {contactOptions.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="form-row">
        <Field label="Stage" error={errors.stage?.message}>
          <select {...stageField}>
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Probability" error={errors.probability?.message}>
          <input type="number" min={0} max={100} step={1} {...probabilityField} />
        </Field>
      </div>
      <div className="form-row">
        <Field label="Value ($)" error={errors.value?.message}>
          <input inputMode="decimal" {...register("value")} placeholder="12,500" />
        </Field>
        <Field label="Close date" error={errors.close_date?.message}>
          <input type="date" {...register("close_date")} />
        </Field>
      </div>
      <FormActions onCancel={onCancel} busy={formState.isSubmitting} error={formError} />
    </form>
  );
}
