function renderRail(active) {
  const short = { dashboard: "Home", org: "Orgs", contacts: "Contacts", deals: "Deals", pipeline: "Pipeline" };
  document.getElementById("rail").innerHTML =
    `<img src="../../../assets/accountable.jpg" alt="Accountable">` +
    NAV.map(([k]) => `<a class="${k === active ? "on" : ""}">${icon(k, 20)}${short[k]}</a>`).join("");
}
