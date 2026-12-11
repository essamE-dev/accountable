import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError } from "@/shared/api/client";

/**
 * Runs a save. Backend field messages go next to their fields; anything else
 * comes back as a message for the whole form.
 */
export async function submitWithErrors<T extends FieldValues>(
  save: () => Promise<void>,
  setError: UseFormSetError<T>,
  fields: readonly string[],
): Promise<string | null> {
  try {
    await save();
    return null;
  } catch (error) {
    if (error instanceof ApiError && error.status === 422) {
      let unplaced = false;
      for (const [field, message] of Object.entries(error.fieldErrors)) {
        if (fields.includes(field)) setError(field as Path<T>, { type: "server", message });
        else unplaced = true;
      }
      return unplaced ? error.message : null;
    }
    return error instanceof Error ? error.message : "Something went wrong. Please try again.";
  }
}
