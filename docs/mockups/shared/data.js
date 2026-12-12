// Sample data shared by all three mockups. "Today" is 9 Dec 2026.
const STAGES = [
  { key: "new", name: "New", prob: 10, fill: "#CDD8DB", ink: "#073B4C", text: "#3E6573", open: true },
  { key: "qualified", name: "Qualified", prob: 25, fill: "#118AB2", ink: "#FFFFFF", text: "#0E7A9E", open: true },
  { key: "proposal", name: "Proposal", prob: 50, fill: "#FFC145", ink: "#073B4C", text: "#8A5A00", open: true },
  { key: "negotiation", name: "Negotiation", prob: 75, fill: "#F78C6B", ink: "#073B4C", text: "#B4492A", open: true },
  { key: "won", name: "Won", prob: 100, fill: "#06D6A0", ink: "#073B4C", text: "#057A5C", open: false },
  { key: "lost", name: "Lost", prob: 0, fill: "#EF476F", ink: "#FFFFFF", text: "#C8284F", open: false },
];

const DEALS = [
  // New
  { name: "Shop floor tablets", org: "Pioneer Tooling", contact: "Sam Okafor", stage: "new", value: 31000, close: "2027-02-28" },
  { name: "Clinic scheduling", org: "Meridian Clinics", contact: "Hannah Brooks", stage: "new", value: 22000, close: "2027-03-15" },
  { name: "Fleet tracking pilot", org: "Atlas Freight", contact: "Marco Ruiz", stage: "new", value: 14000, close: "2027-02-20" },
  { name: "Website rebuild", org: "Oakline Outfitters", contact: "Leah Grant", stage: "new", value: 8500, close: "2027-01-30" },
  { name: "Data warehouse audit", org: "Lumen Analytics", contact: "Tom Feld", stage: "new", value: 6000, close: "2026-12-04", late: true },
  // Qualified
  { name: "Patient portal", org: "Brightline Health", contact: "Nadia Haddad", stage: "qualified", value: 46000, close: "2027-02-10" },
  { name: "Warehouse sensors", org: "Tidewater Supply", contact: "Owen Price", stage: "qualified", value: 27500, close: "2027-01-22" },
  { name: "POS upgrade", org: "Fernwood Retail", contact: "Grace Lin", stage: "qualified", value: 19500, close: "2027-03-01" },
  { name: "Annual support renewal", org: "Kestrel Software", contact: "Ravi Menon", stage: "qualified", value: 18000, close: "2027-01-15" },
  { name: "Case management setup", org: "Harbor & Pike Legal", contact: "Dana Whitfield", stage: "qualified", value: 12000, close: "2026-11-28", late: true },
  // Proposal
  { name: "ERP integration", org: "Cobalt Manufacturing", contact: "Erik Lund", stage: "proposal", value: 72000, close: "2027-01-31" },
  { name: "Route optimisation", org: "Northwind Logistics", contact: "Aisha Bello", stage: "proposal", value: 38000, close: "2026-12-20" },
  { name: "Imaging archive", org: "Juniper Dental Group", contact: "Chris Novak", stage: "proposal", value: 24500, close: "2026-12-01", late: true },
  { name: "Advisory retainer", org: "Summit Advisory", contact: "Julia Moreno", stage: "proposal", value: 15000, close: "2027-01-10" },
  // Negotiation
  { name: "Multi-site licence", org: "Redwood Systems", contact: "Priya Raman", stage: "negotiation", value: 96000, close: "2026-12-31" },
  { name: "Telehealth rollout", org: "Meridian Clinics", contact: "Hannah Brooks", stage: "negotiation", value: 58000, close: "2026-12-18" },
  { name: "Inventory platform", org: "Fernwood Retail", contact: "Grace Lin", stage: "negotiation", value: 41000, close: "2027-01-08" },
  { name: "Analytics add-on", org: "Lumen Analytics", contact: "Tom Feld", stage: "negotiation", value: 12500, close: "2026-12-15" },
  // Won
  { name: "Security review", org: "Kestrel Software", contact: "Ravi Menon", stage: "won", value: 54000, close: "2026-12-03" },
  { name: "Training package", org: "Summit Advisory", contact: "Julia Moreno", stage: "won", value: 21000, close: "2026-11-19" },
  { name: "Fleet platform", org: "Northwind Logistics", contact: "Aisha Bello", stage: "won", value: 88000, close: "2026-10-27" },
  { name: "Lab system", org: "Brightline Health", contact: "Nadia Haddad", stage: "won", value: 35500, close: "2026-08-14" },
  { name: "CNC monitoring", org: "Cobalt Manufacturing", contact: "Erik Lund", stage: "won", value: 64000, close: "2026-06-30" },
  { name: "Store analytics", org: "Oakline Outfitters", contact: "Leah Grant", stage: "won", value: 27000, close: "2026-05-12" },
  { name: "Billing migration", org: "Juniper Dental Group", contact: "Chris Novak", stage: "won", value: 42500, close: "2026-03-20" },
  { name: "Freight portal", org: "Atlas Freight", contact: "Marco Ruiz", stage: "won", value: 18000, close: "2026-01-16" },
  // Lost
  { name: "Maintenance contract", org: "Pioneer Tooling", contact: "Sam Okafor", stage: "lost", value: 16000, close: "2026-09-09" },
  { name: "Supplier portal", org: "Tidewater Supply", contact: "Owen Price", stage: "lost", value: 29000, close: "2026-07-22" },
  { name: "Document storage", org: "Harbor & Pike Legal", contact: "Dana Whitfield", stage: "lost", value: 9500, close: "2026-04-03" },
  { name: "Pilot extension", org: "Redwood Systems", contact: "Priya Raman", stage: "lost", value: 11000, close: "2026-02-11" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WON_REVENUE = [18000, 0, 42500, 0, 27000, 64000, 0, 35500, 0, 88000, 21000, 54000];
const WON_COUNT = [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1];
const LOST_COUNT = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0];

const FUNNEL = [
  { stage: "new", value: 977000, deals: 30 },
  { stage: "qualified", value: 895500, deals: 25 },
  { stage: "proposal", value: 772500, deals: 20 },
  { stage: "negotiation", value: 623000, deals: 15 },
  { stage: "won", value: 350000, deals: 8 },
];

const FOLLOW_UPS = {
  overdue: [
    { text: "Send revised quote", on: "Imaging archive", due: "2 Dec" },
    { text: "Call back about budget", on: "Dana Whitfield", due: "5 Dec" },
    { text: "Chase signed order form", on: "Inventory platform", due: "7 Dec" },
    { text: "Book a demo", on: "Tom Feld", due: "8 Dec" },
  ],
  upcoming: [
    { text: "Legal review of terms", on: "Multi-site licence", due: "10 Dec" },
    { text: "Send telehealth pricing", on: "Hannah Brooks", due: "11 Dec" },
    { text: "Route data workshop", on: "Route optimisation", due: "14 Dec" },
    { text: "Renewal call", on: "Ravi Menon", due: "16 Dec" },
  ],
};

const RECENT = [
  { type: "stage", text: "Moved from Proposal to Negotiation", on: "Telehealth rollout", when: "8 Dec, 16:10" },
  { type: "call", text: "Talked through licence terms with Priya", on: "Multi-site licence", when: "8 Dec, 11:30" },
  { type: "email", text: "Sent the ERP scope document", on: "ERP integration", when: "7 Dec, 09:45" },
  { type: "note", text: "Grace wants a phased rollout across 12 stores", on: "Grace Lin", when: "5 Dec, 15:20" },
  { type: "stage", text: "Moved from Negotiation to Won", on: "Security review", when: "3 Dec, 10:05" },
  { type: "call", text: "Intro call, interested in a pilot", on: "Sam Okafor", when: "2 Dec, 14:00" },
];

// Formatting helpers
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
const moneyShort = (n) => {
  if (n >= 1e6) return "$" + (n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 2).replace(/0$/, "") + "m";
  if (n >= 1000) return "$" + (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + "k";
  return "$" + n;
};
const shortDate = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const stageOf = (key) => STAGES.find((s) => s.key === key);
const dealsIn = (key) => DEALS.filter((d) => d.stage === key);
const sum = (arr, f) => arr.reduce((a, x) => a + f(x), 0);
const openDeals = DEALS.filter((d) => stageOf(d.stage).open);
const OPEN_VALUE = sum(openDeals, (d) => d.value);
const EXPECTED = sum(openDeals, (d) => (d.value * stageOf(d.stage).prob) / 100);
const WON_TOTAL = sum(WON_REVENUE, (x) => x);
const WON_DEALS = sum(WON_COUNT, (x) => x);

// Simple inline icons (Lucide-style strokes)
const ICON = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  org: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v8h4"/><path d="M18 9h2a2 2 0 0 1 2 2v11h-4"/><path d="M10 6h4M10 10h4M10 14h4M10 18h4"/>',
  contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  deals: '<line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  pipeline: '<rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="8" rx="1"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  call: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  email: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  note: '<path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/>',
  stage: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
};
const icon = (name, size = 18, extra = "") =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${ICON[name]}</svg>`;

const NAV = [
  ["dashboard", "Dashboard"],
  ["org", "Organizations"],
  ["contacts", "Contacts"],
  ["deals", "Deals"],
  ["pipeline", "Pipeline"],
];
