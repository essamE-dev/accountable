import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import type { Organization } from "@/shared/api/types";
import { submitWithErrors } from "@/shared/lib/submit";
import { Field } from "@/shared/ui/Field";
import { FormActions } from "@/shared/ui/FormActions";
import {
  type OrganizationValues,
  emptyOrganization,
  organizationSchema,
  toOrganizationBody,
} from "./schema";

type Body = ReturnType<typeof toOrganizationBody>;

type Props = {
  initial?: Organization;
  industries: string[];
  onSubmit: (body: Body) => Promise<void>;
  onCancel: () => void;
};

export function OrganizationForm({ initial, industries, onSubmit, onCancel }: Props) {
  const listId = useId();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, setError, setFocus, formState } = useForm<OrganizationValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: initial
      ? {
          name: initial.name,
          website: initial.website ?? "",
          industry: initial.industry ?? "",
          notes: initial.notes ?? "",
        }
      : emptyOrganization,
  });
  const errors = formState.errors;
  // Start typing straight away when the drawer opens.
  useEffect(() => {
    setFocus("name");
  }, [setFocus]);

  const save = handleSubmit(async (values) => {
    setFormError(
      await submitWithErrors(
        () => onSubmit(toOrganizationBody(values)),
        setError,
        Object.keys(emptyOrganization),
      ),
    );
  });

  return (
    <form className="form" onSubmit={save} noValidate>
      <Field label="Name" error={errors.name?.message}>
        <input {...register("name")} />
      </Field>
      <Field label="Website" error={errors.website?.message}>
        <input {...register("website")} placeholder="acme.com" />
      </Field>
      <Field label="Industry" error={errors.industry?.message}>
        <input {...register("industry")} list={listId} autoComplete="off" />
      </Field>
      <datalist id={listId}>
        {industries.map((industry) => (
          <option key={industry} value={industry} />
        ))}
      </datalist>
      <Field label="Notes" error={errors.notes?.message}>
        <textarea {...register("notes")} rows={4} />
      </Field>
      <FormActions onCancel={onCancel} busy={formState.isSubmitting} error={formError} />
    </form>
  );
}
