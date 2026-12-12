// Small SVG chart helpers for the mockups. The real app uses Recharts.
function niceMax(v) {
  const step = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * step >= v) return m * step;
  return 10 * step;
}

function axes({ w, h, pad, max, ticks, labels, grid, label, fmt }) {
  let s = "";
  for (let i = 0; i <= ticks; i++) {
    const y = pad.t + (h - pad.t - pad.b) * (1 - i / ticks);
    s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}" stroke="${grid}" stroke-width="1"/>`;
    s += `<text x="${pad.l - 10}" y="${y + 4}" text-anchor="end" fill="${label}" font-size="11" font-family="JetBrains Mono">${fmt((max * i) / ticks)}</text>`;
  }
  const bw = (w - pad.l - pad.r) / labels.length;
  labels.forEach((m, i) => {
    s += `<text x="${pad.l + bw * (i + 0.5)}" y="${h - 8}" text-anchor="middle" fill="${label}" font-size="11" font-family="Instrument Sans">${m}</text>`;
  });
  return { s, bw };
}

function lineChart(el, o) {
  const w = el.clientWidth, h = o.height || 240;
  const pad = { l: 56, r: 12, t: 14, b: 30 };
  const max = niceMax(Math.max(...o.values));
  const { s: ax, bw } = axes({ w, h, pad, max, ticks: 4, labels: o.labels, grid: o.grid || "#E3EAEC", label: o.label || "#5A7884", fmt: moneyShort });
  const pts = o.values.map((v, i) => [pad.l + bw * (i + 0.5), pad.t + (h - pad.t - pad.b) * (1 - v / max)]);
  const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const base = h - pad.b;
  const area = `${line} L${pts[pts.length - 1][0]} ${base} L${pts[0][0]} ${base} Z`;
  const dots = pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === pts.length - 1 ? 5 : 3.5}" fill="${o.dotFill || "#fff"}" stroke="${o.color}" stroke-width="2.5"/>`).join("");
  let tip = "";
  if (o.tip) {
    const i = o.tip, p = pts[i];
    tip = `<g transform="translate(${p[0] + 12},${p[1] - 20})"><rect width="124" height="40" rx="8" fill="${o.tipBg || "#073B4C"}"/><text x="62" y="16" text-anchor="middle" font-size="11" fill="#CDD8DB" font-family="Instrument Sans">${o.labels[i]} 2026</text><text x="62" y="32" text-anchor="middle" font-size="13" font-weight="600" fill="#fff" font-family="JetBrains Mono">${money(o.values[i])}</text></g>`;
  }
  el.innerHTML = `<svg width="${w}" height="${h}">${ax}<path d="${area}" fill="${o.color}" fill-opacity="${o.fillOpacity ?? 0.14}"/><path d="${line}" fill="none" stroke="${o.color}" stroke-width="3" stroke-linejoin="round"/>${dots}${tip}</svg>`;
}

function barChart(el, o) {
  // Stacked bars: one bar per month, series stacked bottom to top.
  const w = el.clientWidth, h = o.height || 240;
  const pad = { l: 34, r: 12, t: 14, b: 30 };
  const totals = o.labels.map((_, i) => o.series.reduce((a, s) => a + s.values[i], 0));
  const max = Math.max(2, Math.ceil(Math.max(...totals)));
  const { s: ax, bw } = axes({ w, h, pad, max, ticks: max, labels: o.labels, grid: o.grid || "#E3EAEC", label: o.label || "#5A7884", fmt: (v) => Math.round(v) });
  const barW = Math.min(28, bw * 0.56);
  const unit = (h - pad.t - pad.b) / max;
  let bars = "";
  o.labels.forEach((_, i) => {
    let y = h - pad.b;
    o.series.forEach((s) => {
      const v = s.values[i];
      if (!v) return;
      const bh = v * unit - 3;
      y -= v * unit;
      bars += `<rect x="${pad.l + bw * i + (bw - barW) / 2}" y="${y + 3}" width="${barW}" height="${bh}" rx="${o.radius ?? 6}" fill="${s.color}"/>`;
    });
  });
  el.innerHTML = `<svg width="${w}" height="${h}">${ax}${bars}</svg>`;
}
