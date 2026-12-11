/** Field messages. The backend uses the same words (backend/app/core/errors.py). */
export const MESSAGES = {
  name: "Enter a name",
  email: "Enter an email address, like name@company.com",
  website: "Enter a web address, like acme.com",
  organization_id: "Pick an organization",
  contact_id: "Pick a main contact",
  status: "Pick a status",
  stage: "Pick a stage",
  value: "Enter a value from $0 to $1,000,000,000",
  probability: "Enter a probability from 0 to 100",
  close_date: "Pick a close date",
  type: "Pick note, call or email",
  description: "Enter a description",
  occurred_at: "Pick when it happened",
  contact_or_deal: "Pick a contact or a deal",
} as const;
