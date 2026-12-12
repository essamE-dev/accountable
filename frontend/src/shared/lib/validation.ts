import { z } from "zod";
import { MESSAGES } from "./messages";

/** First message for each field, as { field: message }. */
export function schemaErrors(schema: z.ZodType, values: unknown): Record<string, string> {
  const result = schema.safeParse(values);
  const errors: Record<string, string> = {};
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = String(issue.path[0] ?? "form");
      errors[field] ??= issue.message;
    }
  }
  return errors;
}

export const requiredText = (message: string) =>
  z.string().refine((v) => v.trim().length > 0, { error: message });

export const blankToNull = (value: string) => (value.trim() === "" ? null : value.trim());

/** Same rule as the backend: http or https, a dotted host, no spaces. "acme.com" is fine. */
export function isWebsite(value: string): boolean {
  const text = value.trim();
  if (text === "") return true;
  if (/\s/.test(text)) return false;
  const withScheme = text.includes("://") ? text : `https://${text}`;
  try {
    const url = new URL(withScheme);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.hostname.includes(".") &&
      !url.hostname.startsWith(".")
    );
  } catch {
    return false;
  }
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/** "$12,500.50" or "12500.5" to a number, or NaN. */
export function parseMoney(value: string): number {
  const cleaned = value.replace(/[$,\s]/g, "");
  return cleaned === "" ? Number.NaN : Number(cleaned);
}

export { MESSAGES };
