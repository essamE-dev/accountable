function renderSide(active) {
  document.getElementById("side").innerHTML = `
    <div class="brand"><img src="../../../assets/accountable.jpg" alt=""><b>Accountable</b></div>
    <nav class="nav"><div class="lbl">Sales</div>${NAV.map(([k, n]) => `<a class="${k === active ? "on" : ""}">${icon(k)}${n}</a>`).join("")}</nav>
    <div class="me"><div class="av" style="background:#FDE8ED;color:#C8284F">${icon("clock", 15)}</div><div><b>4 follow-ups overdue</b><div style="color:var(--muted)">Oldest from 2 Dec</div></div></div>`;
}
