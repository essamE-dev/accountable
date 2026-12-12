export type StageKey = "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";
export type StatusKey = "lead" | "qualified" | "customer";

export type Stage = {
  key: StageKey;
  name: string;
  probability: number;
  open: boolean;
  fill: string; // brand colour for fills, as a token from tokens.css
  ink: string; // text on the fill, as a token
};

// Spec concern 3: New Sea Mist, Qualified Cerulean, Proposal Marigold,
// Negotiation Coral, Won Sea Green, Lost Raspberry.
export const STAGES: Stage[] = [
  {
    key: "new",
    name: "New",
    probability: 10,
    open: true,
    fill: "var(--mist)",
    ink: "var(--on-fill)",
  },
  {
    key: "qualified",
    name: "Qualified",
    probability: 25,
    open: true,
    fill: "var(--cerulean)",
    ink: "var(--on-bold-fill)",
  },
  {
    key: "proposal",
    name: "Proposal",
    probability: 50,
    open: true,
    fill: "var(--marigold)",
    ink: "var(--on-fill)",
  },
  {
    key: "negotiation",
    name: "Negotiation",
    probability: 75,
    open: true,
    fill: "var(--coral)",
    ink: "var(--on-fill)",
  },
  {
    key: "won",
    name: "Won",
    probability: 100,
    open: false,
    fill: "var(--green)",
    ink: "var(--on-fill)",
  },
  {
    key: "lost",
    name: "Lost",
    probability: 0,
    open: false,
    fill: "var(--raspberry)",
    ink: "var(--on-bold-fill)",
  },
];

export const OPEN_STAGES = STAGES.filter((s) => s.open);

export function stageOf(key: string): Stage {
  const stage = STAGES.find((s) => s.key === key);
  if (!stage) throw new Error(`Unknown stage ${key}`);
  return stage;
}

export const STATUSES: {
  key: StatusKey;
  name: string;
  plural: string;
  fill: string;
  ink: string;
}[] = [
  { key: "lead", name: "Lead", plural: "Leads", fill: "var(--marigold)", ink: "var(--on-fill)" },
  {
    key: "qualified",
    name: "Qualified",
    plural: "Qualified",
    fill: "var(--cerulean)",
    ink: "var(--on-bold-fill)",
  },
  {
    key: "customer",
    name: "Customer",
    plural: "Customers",
    fill: "var(--green)",
    ink: "var(--on-fill)",
  },
];

export function statusOf(key: string) {
  const status = STATUSES.find((s) => s.key === key);
  if (!status) throw new Error(`Unknown status ${key}`);
  return status;
}
