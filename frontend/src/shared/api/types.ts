import type { StageKey, StatusKey } from "@/shared/lib/stages";

/** Record shapes returned by the API, shared by every feature. Money is in pounds. */

/** Who added and last changed a record, by the name to show. Null if nobody was recorded. */
export type Authored = {
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
};

export type Person = { id: string; name: string | null; email: string; initials: string };

export type Organization = Authored & {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count: number;
  deal_count: number;
  open_deal_count: number;
  open_value: number;
};

export type Contact = Authored & {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: StatusKey;
};

export type Deal = Authored & {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  stage: StageKey;
  value: number;
  expected_value: number;
  probability: number;
  close_date: string;
  position: number;
  is_late: boolean;
};

export type ActivityType = "note" | "call" | "email" | "stage_change";

export type TimelineEntry = Authored & {
  id: number;
  type: ActivityType;
  description: string;
  occurred_at: string;
  contact_id: number | null;
  contact_name: string | null;
  deal_id: number | null;
  deal_name: string | null;
  follow_up_date: string | null;
  follow_up_done: boolean;
  from_stage: StageKey | null;
  to_stage: StageKey | null;
};

export type OrganizationPage = Organization & {
  contacts: Contact[];
  deals: Deal[];
  timeline: TimelineEntry[];
};
export type ContactPage = Contact & { deals: Deal[]; timeline: TimelineEntry[] };
export type DealPage = Deal & { timeline: TimelineEntry[] };

export type OrganizationImpact = { contacts: number; deals: number };
export type ContactImpact = { deals: number; activities_deleted: number; activities_kept: number };
export type DealImpact = {
  stage_changes: number;
  activities_deleted: number;
  activities_kept: number;
};

export type DashboardMonth = {
  month: string;
  label: string;
  year: number;
  won_value: number;
  won_count: number;
  lost_count: number;
};

export type Dashboard = {
  tiles: {
    open_value: number;
    open_deals: number;
    late_deals: number;
    expected_revenue: number;
    revenue_won: number;
    revenue_won_this_month: number;
    deals_won: number;
    deals_lost: number;
    win_rate: number | null;
  };
  months: DashboardMonth[];
  pipeline_by_stage: { stage: StageKey; count: number; value: number; expected_value: number }[];
  funnel: { stage: StageKey; deals: number; value: number }[];
  follow_ups: { overdue: TimelineEntry[]; upcoming: TimelineEntry[] };
  recent_activity: TimelineEntry[];
};
