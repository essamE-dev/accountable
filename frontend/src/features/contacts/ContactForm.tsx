import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import type { Contact, Organization } from "@/shared/api/types";
import { STATUSES } from "@/shared/lib/stages";
import { submitWithErrors } from "@/shared/lib/submit";
import { Field } from "@/shared/ui/Field";
import { FormActions } from "@/shared/ui/FormActions";
import { type ContactValues, contactSchema, emptyContact, toContactBody } from "./schema";

type Body = ReturnType<typeof toContactBody>;

type Props = {
  initial?: Contact;
  organizations: Pick<Organization, "id" | "name">[];
  onSubmit: (body: Body) => Promise<void>;
  onCancel: () => void;
};

export function ContactForm({ initial, organizations, onSubmit, onCancel }: Props) {
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, setError, setFocus, formState } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: initial
      ? {
          name: initial.name,
          email: initial.email,
          phone: initial.phone ?? "",
          job_title: initial.job_title ?? "",
          organization_id: initial.organization_id ? String(initial.organization_id) : "",
          status: initial.status,
        }
      : emptyContact,
  });
  const errors = formState.errors;
  // Start typing straight away when the drawer opens.
  useEffect(() => {
    setFocus("name");
  }, [setFocus]);

  const save = handleSubmit(async (values) => {
    setFormError(
      await submitWithErrors(
        () => onSubmit(toContactBody(values)),
        setError,
        Object.keys(emptyContact),
      ),
    );
  });

  return (
    <form className="form" onSubmit={save} noValidate>
      <Field label="Name" error={errors.name?.message}>
        <input {...register("name")} />
      </Field>
      <Field label="Email" error={errors.email?.message}>
        <input type="email" {...register("email")} />
      </Field>
      <div className="form-row">
        <Field label="Phone" error={errors.phone?.message}>
          <input type="tel" {...register("phone")} />
        </Field>
        <Field label="Job title" error={errors.job_title?.message}>
          <input {...register("job_title")} />
        </Field>
      </div>
      <Field label="Organization" error={errors.organization_id?.message}>
        <select {...register("organization_id")}>
          <option value="">Pick an organization</option>
          {organizations.map((o) => (
            <option key={o.id} value={String(o.id)}>
              {o.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Status" error={errors.status?.message}>
        <select {...register("status")}>
          <option value="">Pick a status</option>
          {STATUSES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.name}
            </option>
          ))}
        </select>
      </Field>
      <FormActions onCancel={onCancel} busy={formState.isSubmitting} error={formError} />
    </form>
  );
}
