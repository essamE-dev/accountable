export type StageKey = "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";
export type StatusKey = "lead" | "qualified" | "customer";

export type Stage = {
  key: StageKey;
  name: string;
  probability: number;
  open: boolean;
  fill: string; // brand colour for fills
  ink: string; // text on the fill
  text: string; // darker version for small text on white (spec concern 2)
};

// Spec concern 3: New Sea Mist, Qualified Cerulean, Proposal Marigold,
// Negotiation Coral, Won Sea Green, Lost Raspberry.
export const STAGES: Stage[] = [
  {
    key: "new",
    name: "New",
    probability: 10,
    open: true,
    fill: "#CDD8DB",
    ink: "#073B4C",
    text: "#3E6573",
  },
  {
    key: "qualified",
    name: "Qualified",
    probability: 25,
    open: true,
    fill: "#118AB2",
    ink: "#FFFFFF",
    text: "#0E7A9E",
  },
  {
    key: "proposal",
    name: "Proposal",
    probability: 50,
    open: true,
    fill: "#FFC145",
    ink: "#073B4C",
    text: "#8A5A00",
  },
  {
    key: "negotiation",
    name: "Negotiation",
    probability: 75,
    open: true,
    fill: "#F78C6B",
    ink: "#073B4C",
    text: "#B4492A",
  },
  {
    key: "won",
    name: "Won",
    probability: 100,
    open: false,
    fill: "#06D6A0",
    ink: "#073B4C",
    text: "#057A5C",
  },
  {
    key: "lost",
    name: "Lost",
    probability: 0,
    open: false,
    fill: "#EF476F",
    ink: "#FFFFFF",
    text: "#C8284F",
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
  { key: "lead", name: "Lead", plural: "Leads", fill: "#FFC145", ink: "#073B4C" },
  { key: "qualified", name: "Qualified", plural: "Qualified", fill: "#118AB2", ink: "#FFFFFF" },
  { key: "customer", name: "Customer", plural: "Customers", fill: "#06D6A0", ink: "#073B4C" },
];

export function statusOf(key: string) {
  const status = STATUSES.find((s) => s.key === key);
  if (!status) throw new Error(`Unknown status ${key}`);
  return status;
}
