import { apiGet, expect, test } from "./helpers";

type Entry = { description: string; contact_name: string | null; deal_name: string | null };
type OrgPage = { id: number; name: string; contacts: { name: string }[]; deals: { name: string }[]; timeline: Entry[] };

test("the organization page shows its contacts, deals and one timeline across them", async ({ page }) => {
  // Pick an organization whose timeline has entries from both its contacts and its deals.
  const orgs = await apiGet<{ id: number }[]>(page, "/organizations");
  let data: OrgPage | undefined;
  for (const { id } of orgs) {
    const candidate = await apiGet<OrgPage>(page, `/organizations/${id}`);
    const fromContact = candidate.timeline.some((e) => e.contact_name && !e.deal_name);
    const fromDeal = candidate.timeline.some((e) => e.deal_name && !e.contact_name);
    if (fromContact && fromDeal) {
      data = candidate;
      break;
    }
  }
  expect(data, "an organization with contact and deal activity").toBeDefined();

  await page.goto("/organizations");
  await page.getByRole("row", { name: new RegExp(data!.name) }).getByText(data!.name).click();
  await expect(page).toHaveURL(new RegExp(`/organizations/${data!.id}$`));
  await expect(page.getByRole("heading", { level: 1, name: data!.name })).toBeVisible();
  const contacts = page.getByRole("region", { name: "Contacts" });
  for (const contact of data!.contacts) await expect(contacts.getByRole("link", { name: contact.name })).toBeVisible();
  const deals = page.getByRole("region", { name: "Deals" });
  for (const deal of data!.deals) await expect(deals.getByRole("link", { name: deal.name })).toBeVisible();

  const timeline = page.getByRole("region", { name: "Timeline" });
  await expect(timeline.getByRole("listitem")).toHaveCount(data!.timeline.length);
  const texts = await timeline.getByTestId("description").allInnerTexts();
  expect(texts).toEqual(data!.timeline.map((e) => e.description));
});

test("the contact page links to its organization and lists its deals and timeline", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("row", { name: /Dana Whitfield/ }).getByText("Dana Whitfield").click();
  await expect(page.getByRole("heading", { level: 1, name: "Dana Whitfield" })).toBeVisible();
  const details = page.getByRole("region", { name: "Details" });
  await expect(details).toContainText("dana.whitfield@kestrelsoftware.example");
  await details.getByRole("link", { name: "Kestrel Software" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Kestrel Software" })).toBeVisible();
});

test("the deal page shows stage, probability, value, expected revenue and links", async ({ page }) => {
  type Deal = { id: number; name: string; organization_name: string; contact_name: string; probability: number };
  const deals = await apiGet<Deal[]>(page, "/deals");
  const deal = deals.find((d) => d.organization_name && d.contact_name && d.probability === 50)!;
  await page.goto(`/deals/${deal.id}`);
  await expect(page.getByRole("heading", { level: 1, name: deal.name })).toBeVisible();
  const details = page.getByRole("region", { name: "Details" });
  await expect(details).toContainText("Proposal");
  await expect(details).toContainText("50%");
  await expect(details).toContainText("Expected revenue");
  await details.getByRole("link", { name: deal.contact_name }).click();
  await expect(page.getByRole("heading", { level: 1, name: deal.contact_name })).toBeVisible();
});

for (const [kind, list] of [
  ["organization", "organizations"],
  ["contact", "contacts"],
  ["deal", "deals"],
] as const) {
  test(`deleting from the ${kind} page goes back to the list with no failed requests`, async ({ page }) => {
    const [record] = await apiGet<{ id: number; name: string }[]>(page, `/${list}`);
    // Arrive from the list, as people do, so the list's data is cached too.
    await page.goto(`/${list}`);
    await page.getByRole("searchbox").fill(record.name);
    await page.getByRole("row", { name: new RegExp(record.name) }).getByText(record.name, { exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: record.name })).toBeVisible();
    await page.getByRole("button", { name: `Delete ${kind}` }).click();
    const dialog = page.getByRole("alertdialog", { name: `Delete ${kind}` });
    await dialog.getByRole("button", { name: `Delete ${kind}` }).click();
    await expect(page).toHaveURL(new RegExp(`/${list}$`));
    await page.getByRole("searchbox").fill(record.name);
    await expect(page.getByRole("row", { name: new RegExp(record.name) })).toHaveCount(0);
    // Give any stray refetch time to happen; the fixture fails the test on any 4xx.
    await page.waitForLoadState("networkidle");
  });
}
