import type { Authored, Contact, Deal, Organization, TimelineEntry } from "@/shared/api/types";

const authored: Authored = {
  created_at: "2026-12-01T09:00:00",
  updated_at: "2026-12-02T14:30:00",
  created_by: "Maya Torres",
  updated_by: "Sam Okafor",
};

export const org = (id: number, name: string, industry: string | null = null): Organization => ({
  id,
  name,
  website: null,
  industry,
  notes: null,
  contact_count: 0,
  deal_count: 0,
  open_deal_count: 0,
  open_value: 0,
  ...authored,
});

export const contact = (
  id: number,
  name: string,
  organization_id: number | null,
  organization_name: string | null = null,
): Contact => ({
  id,
  name,
  email: `${name.split(" ")[0].toLowerCase()}@example.com`,
  phone: null,
  job_title: null,
  organization_id,
  organization_name,
  status: "lead",
  ...authored,
});

export const deal = (id: number, name: string, fields: Partial<Deal> = {}): Deal => ({
  id,
  name,
  organization_id: 1,
  organization_name: "Acme Ltd",
  contact_id: 1,
  contact_name: "Dana Whitfield",
  stage: "proposal",
  value: 12500,
  expected_value: 6250,
  probability: 50,
  close_date: "2027-01-31",
  position: 1,
  is_late: false,
  ...authored,
  ...fields,
});

export const entry = (id: number, fields: Partial<TimelineEntry> = {}): TimelineEntry => ({
  id,
  type: "call",
  description: `Entry ${id}`,
  occurred_at: "2026-12-08T14:30:00",
  contact_id: 2,
  contact_name: "Dana Whitfield",
  deal_id: null,
  deal_name: null,
  follow_up_date: null,
  follow_up_done: false,
  from_stage: null,
  to_stage: null,
  ...authored,
  ...fields,
});
