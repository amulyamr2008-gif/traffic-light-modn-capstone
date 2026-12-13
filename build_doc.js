const fs = require("fs");
const path = require("path");

// Helper: Draw a standard 4-variable K-map SVG (rows: Q1Q0 in 00,01,11,10; cols: TATB in 00,01,11,10)
function renderKMap4(title, exprHtml, cells, loops) {
  // cells: 4x4 array [row][col] where row=00,01,11,10 and col=00,01,11,10
  // loops: [{ r0, c0, r1, c1, color, label, dashed }] (handles wrap-around if r1<r0 or c1<c0 or split halves)
  const cellW = 42, cellH = 34;
  const ox = 70, oy = 58;
  const w = ox + 4 * cellW + 24;
  const h = oy + 4 * cellH + 24;
  const gray = ["00", "01", "11", "10"];

  let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px;font-family:'Segoe UI',Arial,sans-serif;">`;
  // Diagonal header line
  svg += `<line x1="${ox - 42}" y1="${oy - 34}" x2="${ox}" y2="${oy}" stroke="#475569" stroke-width="1.2"/>`;
  svg += `<text x="${ox - 44}" y="${oy - 7}" font-size="10.5" font-weight="700" fill="#1e293b">Q<tspan baseline-shift="sub" font-size="8">1</tspan>Q<tspan baseline-shift="sub" font-size="8">0</tspan></text>`;
  svg += `<text x="${ox - 4}" y="${oy - 28}" text-anchor="end" font-size="10.5" font-weight="700" fill="#1e293b">T<tspan baseline-shift="sub" font-size="8">A</tspan>T<tspan baseline-shift="sub" font-size="8">B</tspan></text>`;

  // Column headers
  for (let c = 0; c < 4; c++) {
    svg += `<text x="${ox + c * cellW + cellW / 2}" y="${oy - 8}" text-anchor="middle" font-size="11" font-weight="600" fill="#334155">${gray[c]}</text>`;
  }
  // Row headers & cells
  for (let r = 0; r < 4; r++) {
    svg += `<text x="${ox - 10}" y="${oy + r * cellH + cellH / 2 + 4}" text-anchor="end" font-size="11" font-weight="600" fill="#334155">${gray[r]}</text>`;
    for (let c = 0; c < 4; c++) {
      const val = cells[r][c];
      const bg = val === 1 ? "#f8fafc" : "#ffffff";
      svg += `<rect x="${ox + c * cellW}" y="${oy + r * cellH}" width="${cellW}" height="${cellH}" fill="${bg}" stroke="#94a3b8" stroke-width="1"/>`;
      svg += `<text x="${ox + c * cellW + cellW / 2}" y="${oy + r * cellH + cellH / 2 + 5}" text-anchor="middle" font-size="13.5" font-weight="${val === 1 ? "700" : "400"}" fill="${val === 1 ? "#0f172a" : "#94a3b8"}">${val}</text>`;
    }
  }
  // Outer border
  svg += `<rect x="${ox}" y="${oy}" width="${4 * cellW}" height="${4 * cellH}" fill="none" stroke="#334155" stroke-width="1.6"/>`;

  // Loops
  for (const lp of loops) {
    const pad = lp.pad ?? 4;
    if (lp.wrapRow) {
      // Top edge (row 0) and bottom edge (row 3) open-ended brackets
      const x = ox + lp.c0 * cellW + pad;
      const lw = (lp.c1 - lp.c0 + 1) * cellW - 2 * pad;
      const yTop = oy + pad;
      const yBot = oy + 3 * cellH + pad;
      const lh = cellH - pad;
      svg += `<path d="M ${x} ${oy - 2} L ${x} ${oy + cellH - pad} Q ${x} ${oy + cellH - pad + 4} ${x + 5} ${oy + cellH - pad + 4} L ${x + lw - 5} ${oy + cellH - pad + 4} Q ${x + lw} ${oy + cellH - pad + 4} ${x + lw} ${oy + cellH - pad} L ${x + lw} ${oy - 2}" fill="${lp.color}" fill-opacity="0.12" stroke="${lp.color}" stroke-width="2"/>`;
      svg += `<path d="M ${x} ${oy + 4 * cellH + 2} L ${x} ${yBot} Q ${x} ${yBot - 4} ${x + 5} ${yBot - 4} L ${x + lw - 5} ${yBot - 4} Q ${x + lw} ${yBot - 4} ${x + lw} ${yBot} L ${x + lw} ${oy + 4 * cellH + 2}" fill="${lp.color}" fill-opacity="0.12" stroke="${lp.color}" stroke-width="2"/>`;
    } else {
      const x = ox + lp.c0 * cellW + pad;
      const y = oy + lp.r0 * cellH + pad;
      const lw = (lp.c1 - lp.c0 + 1) * cellW - 2 * pad;
      const lh = (lp.r1 - lp.r0 + 1) * cellH - 2 * pad;
      svg += `<rect x="${x}" y="${y}" width="${lw}" height="${lh}" rx="8" ry="8" fill="${lp.color}" fill-opacity="0.12" stroke="${lp.color}" stroke-width="2"/>`;
    }
  }

  svg += `</svg>`;
  return `
    <div class="kmap-card">
      <div class="kmap-title">${title}</div>
      ${svg}
      <div class="kmap-eq">${exprHtml}</div>
    </div>
  `;
}

// Helper: Draw a 2-variable K-map SVG (rows: Q1 in 0,1; cols: Q0 in 0,1)
function renderKMap2(title, exprHtml, cells, loops) {
  const cellW = 38, cellH = 30;
  const ox = 48, oy = 44;
  const w = ox + 2 * cellW + 16;
  const h = oy + 2 * cellH + 14;
  let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px;font-family:'Segoe UI',Arial,sans-serif;">`;
  svg += `<line x1="${ox - 30}" y1="${oy - 26}" x2="${ox}" y2="${oy}" stroke="#475569" stroke-width="1.1"/>`;
  svg += `<text x="${ox - 32}" y="${oy - 5}" font-size="9.5" font-weight="700" fill="#1e293b">Q<tspan baseline-shift="sub" font-size="7.5">1</tspan></text>`;
  svg += `<text x="${ox - 4}" y="${oy - 22}" text-anchor="end" font-size="9.5" font-weight="700" fill="#1e293b">Q<tspan baseline-shift="sub" font-size="7.5">0</tspan></text>`;
  for (let c = 0; c < 2; c++) {
    svg += `<text x="${ox + c * cellW + cellW / 2}" y="${oy - 6}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#334155">${c}</text>`;
  }
  for (let r = 0; r < 2; r++) {
    svg += `<text x="${ox - 8}" y="${oy + r * cellH + cellH / 2 + 4}" text-anchor="end" font-size="10.5" font-weight="600" fill="#334155">${r}</text>`;
    for (let c = 0; c < 2; c++) {
      const val = cells[r][c];
      svg += `<rect x="${ox + c * cellW}" y="${oy + r * cellH}" width="${cellW}" height="${cellH}" fill="${val ? "#f8fafc" : "#fff"}" stroke="#94a3b8" stroke-width="1"/>`;
      svg += `<text x="${ox + c * cellW + cellW / 2}" y="${oy + r * cellH + cellH / 2 + 4}" text-anchor="middle" font-size="12.5" font-weight="${val ? "700" : "400"}" fill="${val ? "#0f172a" : "#94a3b8"}">${val}</text>`;
    }
  }
  svg += `<rect x="${ox}" y="${oy}" width="${2 * cellW}" height="${2 * cellH}" fill="none" stroke="#334155" stroke-width="1.5"/>`;
  for (const lp of loops) {
    const pad = 4;
    const x = ox + lp.c0 * cellW + pad;
    const y = oy + lp.r0 * cellH + pad;
    const lw = (lp.c1 - lp.c0 + 1) * cellW - 2 * pad;
    const lh = (lp.r1 - lp.r0 + 1) * cellH - 2 * pad;
    svg += `<rect x="${x}" y="${y}" width="${lw}" height="${lh}" rx="7" ry="7" fill="${lp.color}" fill-opacity="0.14" stroke="${lp.color}" stroke-width="1.8"/>`;
  }
  svg += `</svg>`;
  return `
    <div class="kmap-card kmap-small">
      <div class="kmap-title">${title}</div>
      ${svg}
      <div class="kmap-eq">${exprHtml}</div>
    </div>
  `;
}

// Helper: Draw a 3-variable K-map SVG (rows: Q2 in 0,1; cols: Q1Q0 in 00,01,11,10)
function renderKMap3(title, exprHtml, cells, loops) {
  const cellW = 40, cellH = 34;
  const ox = 64, oy = 54;
  const w = ox + 4 * cellW + 18;
  const h = oy + 2 * cellH + 18;
  const gray = ["00", "01", "11", "10"];
  let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px;font-family:'Segoe UI',Arial,sans-serif;">`;
  svg += `<line x1="${ox - 38}" y1="${oy - 32}" x2="${ox}" y2="${oy}" stroke="#475569" stroke-width="1.1"/>`;
  svg += `<text x="${ox - 40}" y="${oy - 6}" font-size="10" font-weight="700" fill="#1e293b">Q<tspan baseline-shift="sub" font-size="7.5">2</tspan></text>`;
  svg += `<text x="${ox - 3}" y="${oy - 26}" text-anchor="end" font-size="10" font-weight="700" fill="#1e293b">Q<tspan baseline-shift="sub" font-size="7.5">1</tspan>Q<tspan baseline-shift="sub" font-size="7.5">0</tspan></text>`;
  for (let c = 0; c < 4; c++) {
    svg += `<text x="${ox + c * cellW + cellW / 2}" y="${oy - 7}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#334155">${gray[c]}</text>`;
  }
  for (let r = 0; r < 2; r++) {
    svg += `<text x="${ox - 9}" y="${oy + r * cellH + cellH / 2 + 4}" text-anchor="end" font-size="10.5" font-weight="600" fill="#334155">${r}</text>`;
    for (let c = 0; c < 4; c++) {
      const val = cells[r][c];
      svg += `<rect x="${ox + c * cellW}" y="${oy + r * cellH}" width="${cellW}" height="${cellH}" fill="${val === 1 ? "#f8fafc" : "#ffffff"}" stroke="#94a3b8" stroke-width="1"/>`;
      svg += `<text x="${ox + c * cellW + cellW / 2}" y="${oy + r * cellH + cellH / 2 + 4.5}" text-anchor="middle" font-size="13" font-weight="${val === 1 ? "700" : "400"}" fill="${val === 1 ? "#0f172a" : "#94a3b8"}">${val}</text>`;
    }
  }
  svg += `<rect x="${ox}" y="${oy}" width="${4 * cellW}" height="${2 * cellH}" fill="none" stroke="#334155" stroke-width="1.5"/>`;
  for (const lp of loops) {
    const pad = lp.pad ?? 4;
    if (lp.wrapCol) {
      const y = oy + lp.r0 * cellH + pad;
      const lh = (lp.r1 - lp.r0 + 1) * cellH - 2 * pad;
      // Left edge col 0, right edge col 3
      svg += `<path d="M ${ox - 2} ${y} L ${ox + cellW - pad} ${y} Q ${ox + cellW - pad + 4} ${y} ${ox + cellW - pad + 4} ${y + 5} L ${ox + cellW - pad + 4} ${y + lh - 5} Q ${ox + cellW - pad + 4} ${y + lh} ${ox + cellW - pad} ${y + lh} L ${ox - 2} ${y + lh}" fill="${lp.color}" fill-opacity="0.13" stroke="${lp.color}" stroke-width="1.9"/>`;
      const rx = ox + 3 * cellW + pad;
      svg += `<path d="M ${ox + 4 * cellW + 2} ${y} L ${rx} ${y} Q ${rx - 4} ${y} ${rx - 4} ${y + 5} L ${rx - 4} ${y + lh - 5} Q ${rx - 4} ${y + lh} ${rx} ${y + lh} L ${ox + 4 * cellW + 2} ${y + lh}" fill="${lp.color}" fill-opacity="0.13" stroke="${lp.color}" stroke-width="1.9"/>`;
    } else {
      const x = ox + lp.c0 * cellW + pad;
      const y = oy + lp.r0 * cellH + pad;
      const lw = (lp.c1 - lp.c0 + 1) * cellW - 2 * pad;
      const lh = (lp.r1 - lp.r0 + 1) * cellH - 2 * pad;
      svg += `<rect x="${x}" y="${y}" width="${lw}" height="${lh}" rx="7" ry="7" fill="${lp.color}" fill-opacity="0.13" stroke="${lp.color}" stroke-width="1.9"/>`;
    }
  }
  svg += `</svg>`;
  return `
    <div class="kmap-card">
      <div class="kmap-title">${title}</div>
      ${svg}
      <div class="kmap-eq">${exprHtml}</div>
    </div>
  `;
}

// Build FSM truth table rows
let fsmTableRows = "";
for (let q1 = 0; q1 <= 1; q1++) {
  for (let q0 = 0; q0 <= 1; q0++) {
    const s = (q1 << 1) | q0;
    const sName = ["S0", "S1", "S2", "S3"][s];
    const ga = (~q1 & 1) & (~q0 & 1);
    const ya = (~q1 & 1) & q0;
    const ra = q1;
    const gb = q1 & (~q0 & 1);
    const yb = q1 & q0;
    const rb = ~q1 & 1;
    for (let ta = 0; ta <= 1; ta++) {
      for (let tb = 0; tb <= 1; tb++) {
        const d1 = q1 ^ q0;
        const d0 = (~q0 & 1) & (((~q1 & 1) & (~ta & 1)) | (q1 & (~tb & 1)));
        const ns = (d1 << 1) | d0;
        const nsName = ["S0", "S1", "S2", "S3"][ns];
        const rowCls = s % 2 === 0 ? "row-even" : "row-odd";
        fsmTableRows += `<tr class="${rowCls}">
          <td><b>${sName}</b></td><td>${q1}</td><td>${q0}</td>
          <td>${ta}</td><td>${tb}</td>
          <td><b>${nsName}</b></td><td class="hl">${d1}</td><td class="hl">${d0}</td>
          <td class="${ga ? "g-on" : ""}">${ga}</td>
          <td class="${ya ? "y-on" : ""}">${ya}</td>
          <td class="${ra ? "r-on" : ""}">${ra}</td>
          <td class="${gb ? "g-on" : ""}">${gb}</td>
          <td class="${yb ? "y-on" : ""}">${yb}</td>
          <td class="${rb ? "r-on" : ""}">${rb}</td>
        </tr>`;
      }
    }
  }
}

// Build Mod-6 state table rows
let mod6Rows = "";
for (let q = 0; q < 8; q++) {
  const q2 = (q >> 2) & 1, q1 = (q >> 1) & 1, q0 = q & 1;
  const d0 = (~q0 & 1) & (~(q2 & q1) & 1);
  const d1 = (~q2 & 1) & (q1 ^ q0);
  const d2 = ((~q2 & 1) & q1 & q0) | (q2 & (~q1 & 1) & (~q0 & 1));
  const tc = q2 & (~q1 & 1) & q0;
  const wrap = q2 & (q1 | q0);
  const ns = (d2 << 2) | (d1 << 1) | d0;
  const status = q < 5 ? "Increment (+1)" : q === 5 ? "Terminal Count → Wrap" : "Unused (Self-Recover)";
  mod6Rows += `<tr class="${q >= 6 ? "row-unused" : q === 5 ? "row-tc" : ""}">
    <td>${q}</td><td>${q2}</td><td>${q1}</td><td>${q0}</td>
    <td>${ns}</td><td class="hl">${d2}</td><td class="hl">${d1}</td><td class="hl">${d0}</td>
    <td class="${tc ? "tc-on" : ""}">${tc}</td>
    <td class="${wrap ? "wrap-on" : ""}">${wrap}</td>
    <td style="text-align:left;padding-left:8px;">${status}</td>
  </tr>`;
}

// K-maps for Circuit 1
const kmapD1 = renderKMap4(
  "Next-State D₁ (MSB)",
  "D<sub>1</sub> = Q<sub>1</sub>'Q<sub>0</sub> + Q<sub>1</sub>Q<sub>0</sub>' = <b>Q<sub>1</sub> ⊕ Q<sub>0</sub></b>",
  [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [1, 1, 1, 1]
  ],
  [
    { r0: 1, c0: 0, r1: 1, c1: 3, color: "#2563eb" },
    { r0: 3, c0: 0, r1: 3, c1: 3, color: "#059669" }
  ]
);

const kmapD0 = renderKMap4(
  "Next-State D₀ (LSB)",
  "D<sub>0</sub> = Q<sub>1</sub>'Q<sub>0</sub>'T<sub>A</sub>' + Q<sub>1</sub>Q<sub>0</sub>'T<sub>B</sub>' = <b>Q<sub>0</sub>'(Q<sub>1</sub>'T<sub>A</sub>' + Q<sub>1</sub>T<sub>B</sub>')</b>",
  [
    [1, 1, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [1, 0, 0, 1]
  ],
  [
    { r0: 0, c0: 0, r1: 0, c1: 1, color: "#2563eb" },
    // For row 3 (Q1Q0=10), cols 00 and 11 have 1s (TB=0)
    // Wait: let's render col-wrap for row 3 manually? Actually let's use exact loop or render custom wrap!
  ]
);

// Custom wrap-capable D0 K-map so col 0 and col 3 loop in row 3 is drawn cleanly!
function renderKMapD0() {
  const cellW = 42, cellH = 34, ox = 70, oy = 58;
  const w = ox + 4 * cellW + 24, h = oy + 4 * cellH + 24;
  const gray = ["00", "01", "11", "10"];
  const cells = [
    [1, 1, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [1, 0, 0, 1]
  ];
  let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px;font-family:'Segoe UI',Arial,sans-serif;">`;
  svg += `<line x1="${ox - 42}" y1="${oy - 34}" x2="${ox}" y2="${oy}" stroke="#475569" stroke-width="1.2"/>`;
  svg += `<text x="${ox - 44}" y="${oy - 7}" font-size="10.5" font-weight="700" fill="#1e293b">Q<tspan baseline-shift="sub" font-size="8">1</tspan>Q<tspan baseline-shift="sub" font-size="8">0</tspan></text>`;
  svg += `<text x="${ox - 4}" y="${oy - 28}" text-anchor="end" font-size="10.5" font-weight="700" fill="#1e293b">T<tspan baseline-shift="sub" font-size="8">A</tspan>T<tspan baseline-shift="sub" font-size="8">B</tspan></text>`;
  for (let c = 0; c < 4; c++) svg += `<text x="${ox + c * cellW + cellW / 2}" y="${oy - 8}" text-anchor="middle" font-size="11" font-weight="600" fill="#334155">${gray[c]}</text>`;
  for (let r = 0; r < 4; r++) {
    svg += `<text x="${ox - 10}" y="${oy + r * cellH + cellH / 2 + 4}" text-anchor="end" font-size="11" font-weight="600" fill="#334155">${gray[r]}</text>`;
    for (let c = 0; c < 4; c++) {
      const val = cells[r][c];
      svg += `<rect x="${ox + c * cellW}" y="${oy + r * cellH}" width="${cellW}" height="${cellH}" fill="${val ? "#f8fafc" : "#fff"}" stroke="#94a3b8" stroke-width="1"/>`;
      svg += `<text x="${ox + c * cellW + cellW / 2}" y="${oy + r * cellH + cellH / 2 + 5}" text-anchor="middle" font-size="13.5" font-weight="${val ? "700" : "400"}" fill="${val ? "#0f172a" : "#94a3b8"}">${val}</text>`;
    }
  }
  svg += `<rect x="${ox}" y="${oy}" width="${4 * cellW}" height="${4 * cellH}" fill="none" stroke="#334155" stroke-width="1.6"/>`;
  // Blue loop: row 0, cols 0..1
  svg += `<rect x="${ox + 4}" y="${oy + 4}" width="${2 * cellW - 8}" height="${cellH - 8}" rx="8" ry="8" fill="#2563eb" fill-opacity="0.12" stroke="#2563eb" stroke-width="2"/>`;
  // Purple wrap-around loop: row 3, col 0 and col 3
  const y3 = oy + 3 * cellH + 4, lh = cellH - 8;
  svg += `<path d="M ${ox - 2} ${y3} L ${ox + cellW - 4} ${y3} Q ${ox + cellW} ${y3} ${ox + cellW} ${y3 + 5} L ${ox + cellW} ${y3 + lh - 5} Q ${ox + cellW} ${y3 + lh} ${ox + cellW - 4} ${y3 + lh} L ${ox - 2} ${y3 + lh}" fill="#9333ea" fill-opacity="0.13" stroke="#9333ea" stroke-width="2"/>`;
  const rx = ox + 3 * cellW + 4;
  svg += `<path d="M ${ox + 4 * cellW + 2} ${y3} L ${rx} ${y3} Q ${rx - 4} ${y3} ${rx - 4} ${y3 + 5} L ${rx - 4} ${y3 + lh - 5} Q ${rx - 4} ${y3 + lh} ${rx} ${y3 + lh} L ${ox + 4 * cellW + 2} ${y3 + lh}" fill="#9333ea" fill-opacity="0.13" stroke="#9333ea" stroke-width="2"/>`;
  svg += `</svg>`;
  return `
    <div class="kmap-card">
      <div class="kmap-title">Next-State D₀ (LSB)</div>
      ${svg}
      <div class="kmap-eq">D<sub>0</sub> = Q<sub>1</sub>'Q<sub>0</sub>'T<sub>A</sub>' + Q<sub>1</sub>Q<sub>0</sub>'T<sub>B</sub>' = <b>Q<sub>0</sub>'(Q<sub>1</sub>'T<sub>A</sub>' + Q<sub>1</sub>T<sub>B</sub>')</b></div>
    </div>
  `;
}

// 6 Output 2-variable K-maps
const outKmaps = [
  renderKMap2("G<sub>A</sub> (Road A Green)", "<b>G<sub>A</sub> = Q<sub>1</sub>' · Q<sub>0</sub>'</b>", [[1, 0], [0, 0]], [{ r0: 0, c0: 0, r1: 0, c1: 0, color: "#16a34a" }]),
  renderKMap2("Y<sub>A</sub> (Road A Yellow)", "<b>Y<sub>A</sub> = Q<sub>1</sub>' · Q<sub>0</sub></b>", [[0, 1], [0, 0]], [{ r0: 0, c0: 1, r1: 0, c1: 1, color: "#d97706" }]),
  renderKMap2("R<sub>A</sub> (Road A Red)", "<b>R<sub>A</sub> = Q<sub>1</sub></b>", [[0, 0], [1, 1]], [{ r0: 1, c0: 0, r1: 1, c1: 1, color: "#dc2626" }]),
  renderKMap2("G<sub>B</sub> (Road B Green)", "<b>G<sub>B</sub> = Q<sub>1</sub> · Q<sub>0</sub>'</b>", [[0, 0], [1, 0]], [{ r0: 1, c0: 0, r1: 1, c1: 0, color: "#16a34a" }]),
  renderKMap2("Y<sub>B</sub> (Road B Yellow)", "<b>Y<sub>B</sub> = Q<sub>1</sub> · Q<sub>0</sub></b>", [[0, 0], [0, 1]], [{ r0: 1, c0: 1, r1: 1, c1: 1, color: "#d97706" }]),
  renderKMap2("R<sub>B</sub> (Road B Red)", "<b>R<sub>B</sub> = Q<sub>1</sub>'</b>", [[1, 1], [0, 0]], [{ r0: 0, c0: 0, r1: 0, c1: 1, color: "#dc2626" }])
].join("");

// K-maps for Circuit 2 (Mod-6 Counter)
// cols: 00, 01, 11, 10; rows: 0, 1
const kmapModD0 = renderKMap3(
  "Next-State D₀ (LSB)",
  "D<sub>0</sub> = Q<sub>2</sub>'Q<sub>0</sub>' + Q<sub>1</sub>'Q<sub>0</sub>' = <b>Q<sub>0</sub>' · (Q<sub>2</sub> · Q<sub>1</sub>)'</b>",
  [
    [1, 0, 0, 1], // Q2=0: 000->1, 001->0, 011->0, 010->1
    [1, 0, 0, 0]  // Q2=1: 100->1, 101->0, 111->0, 110->0
  ],
  [
    { r0: 0, c0: 0, r1: 0, c1: 3, wrapCol: true, color: "#2563eb" },
    { r0: 0, c0: 0, r1: 1, c1: 0, color: "#059669", pad: 6 }
  ]
);

const kmapModD1 = renderKMap3(
  "Next-State D₁ (Middle Bit)",
  "D<sub>1</sub> = Q<sub>2</sub>'Q<sub>1</sub>'Q<sub>0</sub> + Q<sub>2</sub>'Q<sub>1</sub>Q<sub>0</sub>' = <b>Q<sub>2</sub>' · (Q<sub>1</sub> ⊕ Q<sub>0</sub>)</b>",
  [
    [0, 1, 0, 1], // Q2=0: 000->0, 001->1, 011->0, 010->1
    [0, 0, 0, 0]  // Q2=1: all 0
  ],
  [
    { r0: 0, c0: 1, r1: 0, c1: 1, color: "#2563eb" },
    { r0: 0, c0: 3, r1: 0, c1: 3, color: "#9333ea" }
  ]
);

const kmapModD2 = renderKMap3(
  "Next-State D₂ (MSB)",
  "<b>D<sub>2</sub> = Q<sub>2</sub>'Q<sub>1</sub>Q<sub>0</sub> + Q<sub>2</sub>Q<sub>1</sub>'Q<sub>0</sub>'</b>",
  [
    [0, 0, 1, 0], // Q2=0: 011->1
    [1, 0, 0, 0]  // Q2=1: 100->1
  ],
  [
    { r0: 0, c0: 2, r1: 0, c1: 2, color: "#2563eb" },
    { r0: 1, c0: 0, r1: 1, c1: 0, color: "#dc2626" }
  ]
);

const kmapModTC = renderKMap3(
  "Terminal Count Output (TC)",
  "<b>TC = Q<sub>2</sub> · Q<sub>1</sub>' · Q<sub>0</sub></b> (asserted at 5 = 101₂)",
  [
    [0, 0, 0, 0],
    [0, 1, 0, 0]
  ],
  [
    { r0: 1, c0: 1, r1: 1, c1: 1, color: "#d97706" }
  ]
);

// SVG 1: Moore FSM State Transition Diagram for Traffic Light
const fsmStateSvg = `
<svg viewBox="0 0 740 245" width="100%" style="font-family:'Segoe UI',Arial,sans-serif;">
  <defs>
    <marker id="arr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#334155"/>
    </marker>
    <marker id="arr-rst" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#2563eb"/>
    </marker>
  </defs>

  <!-- Reset arrow -->
  <path d="M 24 125 L 82 125" stroke="#2563eb" stroke-width="2" marker-end="url(#arr-rst)"/>
  <text x="48" y="116" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2563eb">RST_N = 0</text>

  <!-- S0 (00) -->
  <g transform="translate(145,125)">
    <circle r="54" fill="#f0fdf4" stroke="#15803d" stroke-width="2.2"/>
    <text y="-22" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">S0 (00)</text>
    <line x1="-38" y1="-13" x2="38" y2="-13" stroke="#86efac" stroke-width="1"/>
    <text y="3" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">A: GREEN</text>
    <text y="18" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b91c1c">B: RED</text>
    <text y="34" text-anchor="middle" font-size="9" fill="#475569">100 001</text>
  </g>
  <!-- Self loop S0 -->
  <path d="M 118 76 C 102 25, 188 25, 172 76" fill="none" stroke="#334155" stroke-width="1.8" marker-end="url(#arr)"/>
  <rect x="122" y="21" width="46" height="17" rx="4" fill="#fff"/>
  <text x="145" y="33" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a">T<tspan baseline-shift="sub" font-size="8">A</tspan> = 1</text>

  <!-- S1 (01) -->
  <g transform="translate(325,125)">
    <circle r="54" fill="#fffbeb" stroke="#b45309" stroke-width="2.2"/>
    <text y="-22" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">S1 (01)</text>
    <line x1="-38" y1="-13" x2="38" y2="-13" stroke="#fcd34d" stroke-width="1"/>
    <text y="3" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b45309">A: YELLOW</text>
    <text y="18" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b91c1c">B: RED</text>
    <text y="34" text-anchor="middle" font-size="9" fill="#475569">010 001</text>
  </g>

  <!-- S2 (10) -->
  <g transform="translate(505,125)">
    <circle r="54" fill="#f0fdf4" stroke="#15803d" stroke-width="2.2"/>
    <text y="-22" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">S2 (10)</text>
    <line x1="-38" y1="-13" x2="38" y2="-13" stroke="#86efac" stroke-width="1"/>
    <text y="3" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b91c1c">A: RED</text>
    <text y="18" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">B: GREEN</text>
    <text y="34" text-anchor="middle" font-size="9" fill="#475569">001 100</text>
  </g>
  <!-- Self loop S2 -->
  <path d="M 478 76 C 462 25, 548 25, 532 76" fill="none" stroke="#334155" stroke-width="1.8" marker-end="url(#arr)"/>
  <rect x="482" y="21" width="46" height="17" rx="4" fill="#fff"/>
  <text x="505" y="33" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a">T<tspan baseline-shift="sub" font-size="8">B</tspan> = 1</text>

  <!-- S3 (11) -->
  <g transform="translate(675,125)">
    <circle r="54" fill="#fffbeb" stroke="#b45309" stroke-width="2.2"/>
    <text y="-22" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">S3 (11)</text>
    <line x1="-38" y1="-13" x2="38" y2="-13" stroke="#fcd34d" stroke-width="1"/>
    <text y="3" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b91c1c">A: RED</text>
    <text y="18" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b45309">B: YELLOW</text>
    <text y="34" text-anchor="middle" font-size="9" fill="#475569">001 010</text>
  </g>

  <!-- S0 -> S1 -->
  <path d="M 201 125 L 265 125" stroke="#334155" stroke-width="1.8" marker-end="url(#arr)"/>
  <text x="233" y="116" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a">T<tspan baseline-shift="sub" font-size="8">A</tspan> = 0</text>

  <!-- S1 -> S2 -->
  <path d="M 381 125 L 445 125" stroke="#334155" stroke-width="1.8" marker-end="url(#arr)"/>
  <text x="413" y="116" text-anchor="middle" font-size="10" font-weight="600" fill="#475569">Always (1)</text>

  <!-- S2 -> S3 -->
  <path d="M 561 125 L 615 125" stroke="#334155" stroke-width="1.8" marker-end="url(#arr)"/>
  <text x="588" y="116" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a">T<tspan baseline-shift="sub" font-size="8">B</tspan> = 0</text>

  <!-- S3 -> S0 return arc -->
  <path d="M 675 181 C 675 232, 145 232, 145 185" fill="none" stroke="#334155" stroke-width="1.8" marker-end="url(#arr)"/>
  <rect x="372" y="212" width="76" height="18" rx="4" fill="#fff"/>
  <text x="410" y="225" text-anchor="middle" font-size="10.5" font-weight="600" fill="#475569">Always (1)</text>
</svg>
`;

// SVG 2: Final Gate/Flip-Flop Schematic for Circuit 1 (Moore Traffic Light Controller)
// Precision IEEE/ANSI logic gate diagram
const fsmSchematicSvg = `
<svg viewBox="0 0 880 430" width="100%" style="font-family:'Segoe UI',Arial,sans-serif;background:#ffffff;">
  <defs>
    <!-- Standard AND gate at (0,0) width 40 height 30 -->
    <g id="and2">
      <path d="M 0 0 L 22 0 A 15 15 0 0 1 22 30 L 0 30 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.7"/>
    </g>
    <!-- 3-input AND gate width 42 height 34 -->
    <g id="and3">
      <path d="M 0 0 L 24 0 A 17 17 0 0 1 24 34 L 0 34 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.7"/>
    </g>
    <!-- OR gate width 42 height 30 -->
    <g id="or2">
      <path d="M 0 0 Q 10 15 0 30 L 18 30 Q 34 30 42 15 Q 34 0 18 0 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.7"/>
    </g>
    <!-- XOR gate width 46 height 30 -->
    <g id="xor2">
      <path d="M -6 0 Q 4 15 -6 30" fill="none" stroke="#0f172a" stroke-width="1.7"/>
      <path d="M 0 0 Q 10 15 0 30 L 18 30 Q 34 30 42 15 Q 34 0 18 0 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.7"/>
    </g>
    <!-- Inverter -->
    <g id="not1">
      <polygon points="0,0 18,9 0,18" fill="#f8fafc" stroke="#0f172a" stroke-width="1.6"/>
      <circle cx="22" cy="9" r="3.5" fill="#fff" stroke="#0f172a" stroke-width="1.6"/>
    </g>
  </defs>

  <!-- Section labels -->
  <text x="155" y="18" text-anchor="middle" font-size="11" font-weight="700" fill="#2563eb">NEXT-STATE COMBINATIONAL LOGIC</text>
  <text x="455" y="18" text-anchor="middle" font-size="11" font-weight="700" fill="#2563eb">STATE REGISTER (2× D-FF)</text>
  <text x="720" y="18" text-anchor="middle" font-size="11" font-weight="700" fill="#2563eb">MOORE OUTPUT DECODER</text>

  <!-- Vertical Feedback Rails (between Q1/Q1'/Q0/Q0' and Next-State Logic) -->
  <!-- Feedback lines from FF outputs back to left rails:
       Rail x=78: Q1
       Rail x=96: Q1'
       Rail x=114: Q0
       Rail x=132: Q0'
  -->
  <line x1="78" y1="62" x2="78" y2="395" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3,2"/>
  <line x1="96" y1="62" x2="96" y2="395" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3,2"/>
  <line x1="114" y1="62" x2="114" y2="395" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3,2"/>
  <line x1="132" y1="62" x2="132" y2="395" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3,2"/>
  <text x="78" y="54" text-anchor="middle" font-size="9.5" font-weight="700" fill="#334155">Q₁</text>
  <text x="96" y="54" text-anchor="middle" font-size="9.5" font-weight="700" fill="#334155">Q₁'</text>
  <text x="114" y="54" text-anchor="middle" font-size="9.5" font-weight="700" fill="#334155">Q₀</text>
  <text x="132" y="54" text-anchor="middle" font-size="9.5" font-weight="700" fill="#334155">Q₀'</text>

  <!-- External Inputs TA, TB -->
  <text x="14" y="195" font-size="11" font-weight="700" fill="#0f172a">T<tspan baseline-shift="sub" font-size="8">A</tspan></text>
  <line x1="32" y1="191" x2="148" y2="191" stroke="#0f172a" stroke-width="1.5"/>
  <use href="#not1" x="148" y="182"/>

  <text x="14" y="253" font-size="11" font-weight="700" fill="#0f172a">T<tspan baseline-shift="sub" font-size="8">B</tspan></text>
  <line x1="32" y1="249" x2="148" y2="249" stroke="#0f172a" stroke-width="1.5"/>
  <use href="#not1" x="148" y="240"/>

  <!-- D1 = Q1 XOR Q0 -->
  <use href="#xor2" x="235" y="92"/>
  <text x="255" y="111" text-anchor="middle" font-size="8.5" font-weight="700" fill="#334155">XOR</text>
  <!-- Q1 -> XOR top -->
  <circle cx="78" cy="100" r="2.7" fill="#0f172a"/>
  <line x1="78" y1="100" x2="233" y2="100" stroke="#0f172a" stroke-width="1.5"/>
  <!-- Q0 -> XOR bottom -->
  <circle cx="114" cy="114" r="2.7" fill="#0f172a"/>
  <line x1="114" y1="114" x2="233" y2="114" stroke="#0f172a" stroke-width="1.5"/>
  <!-- XOR out -> FF1 D -->
  <line x1="277" y1="107" x2="405" y2="107" stroke="#0f172a" stroke-width="1.6"/>
  <text x="345" y="101" text-anchor="middle" font-size="10" font-weight="700" fill="#2563eb">D₁ = Q₁ ⊕ Q₀</text>

  <!-- D0 = Q0' . (Q1'.TA' + Q1.TB') -->
  <!-- AND_A: Q1' . TA' at (205, 170) -->
  <use href="#and2" x="205" y="170"/>
  <circle cx="96" cy="177" r="2.7" fill="#0f172a"/>
  <line x1="96" y1="177" x2="205" y2="177" stroke="#0f172a" stroke-width="1.5"/>
  <line x1="173" y1="191" x2="205" y2="191" stroke="#0f172a" stroke-width="1.5"/>

  <!-- AND_B: Q1 . TB' at (205, 228) -->
  <use href="#and2" x="205" y="228"/>
  <circle cx="78" cy="235" r="2.7" fill="#0f172a"/>
  <line x1="78" y1="235" x2="205" y2="235" stroke="#0f172a" stroke-width="1.5"/>
  <line x1="173" y1="249" x2="205" y2="249" stroke="#0f172a" stroke-width="1.5"/>

  <!-- OR gate combining AND_A + AND_B at (272, 199) -->
  <use href="#or2" x="272" y="199"/>
  <path d="M 242 185 L 256 185 L 256 207 L 275 207" fill="none" stroke="#0f172a" stroke-width="1.5"/>
  <path d="M 242 243 L 256 243 L 256 221 L 275 221" fill="none" stroke="#0f172a" stroke-width="1.5"/>

  <!-- Final AND for D0 = Q0' . OR_out at (332, 212) -->
  <use href="#and2" x="332" y="212"/>
  <line x1="314" y1="214" x2="323" y2="214" stroke="#0f172a" stroke-width="1.5"/>
  <line x1="323" y1="214" x2="323" y2="220" stroke="#0f172a" stroke-width="1.5"/>
  <line x1="323" y1="220" x2="332" y2="220" stroke="#0f172a" stroke-width="1.5"/>
  <!-- Q0' into bottom of D0 AND -->
  <circle cx="132" cy="285" r="2.7" fill="#0f172a"/>
  <path d="M 132 285 L 323 285 L 323 234 L 332 234" fill="none" stroke="#0f172a" stroke-width="1.5"/>
  <!-- D0 AND out -> FF0 D -->
  <path d="M 369 227 L 385 227 L 385 257 L 405 257" fill="none" stroke="#0f172a" stroke-width="1.6"/>
  <text x="382" y="218" text-anchor="middle" font-size="10" font-weight="700" fill="#2563eb">D₀</text>

  <!-- D Flip-Flop 1 (Q1) at (405, 87) -->
  <rect x="405" y="87" width="84" height="96" rx="5" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
  <text x="447" y="128" text-anchor="middle" font-size="12" font-weight="800" fill="#1e3a8a">D-FF 1</text>
  <text x="447" y="143" text-anchor="middle" font-size="9.5" fill="#475569">(MSB)</text>
  <text x="413" y="111" font-size="10" font-weight="700">D</text>
  <text x="481" y="111" text-anchor="end" font-size="10" font-weight="700">Q₁</text>
  <text x="481" y="162" text-anchor="end" font-size="10" font-weight="700">Q₁'</text>
  <polygon points="405,148 415,154 405,160" fill="none" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="447" cy="187" r="3.5" fill="#fff" stroke="#0f172a" stroke-width="1.5"/>
  <text x="447" y="178" text-anchor="middle" font-size="8.5" font-weight="700" fill="#334155">CLR</text>

  <!-- D Flip-Flop 0 (Q0) at (405, 237) -->
  <rect x="405" y="237" width="84" height="96" rx="5" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
  <text x="447" y="278" text-anchor="middle" font-size="12" font-weight="800" fill="#1e3a8a">D-FF 0</text>
  <text x="447" y="293" text-anchor="middle" font-size="9.5" fill="#475569">(LSB)</text>
  <text x="413" y="261" font-size="10" font-weight="700">D</text>
  <text x="481" y="261" text-anchor="end" font-size="10" font-weight="700">Q₀</text>
  <text x="481" y="312" text-anchor="end" font-size="10" font-weight="700">Q₀'</text>
  <polygon points="405,298 415,304 405,310" fill="none" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="447" cy="337" r="3.5" fill="#fff" stroke="#0f172a" stroke-width="1.5"/>
  <text x="447" y="328" text-anchor="middle" font-size="8.5" font-weight="700" fill="#334155">CLR</text>

  <!-- CLK and RST_N bus -->
  <text x="14" y="362" font-size="11" font-weight="700" fill="#0f172a">CLK</text>
  <path d="M 42 358 L 392 358 L 392 154 L 405 154" fill="none" stroke="#0f172a" stroke-width="1.5"/>
  <circle cx="392" cy="304" r="2.7" fill="#0f172a"/>
  <line x1="392" y1="304" x2="405" y2="304" stroke="#0f172a" stroke-width="1.5"/>

  <text x="14" y="388" font-size="11" font-weight="700" fill="#2563eb">RST_N</text>
  <path d="M 55 384 L 447 384 L 447 341" fill="none" stroke="#2563eb" stroke-width="1.4"/>
  <path d="M 378 384 L 378 202 L 447 202 L 447 191" fill="none" stroke="#2563eb" stroke-width="1.4"/>
  <circle cx="378" cy="384" r="2.5" fill="#2563eb"/>

  <!-- Output Buses (Q1, Q1', Q0, Q0') at x=535, 553, 571, 589 -->
  <line x1="535" y1="55" x2="535" y2="395" stroke="#475569" stroke-width="1.4"/>
  <line x1="553" y1="55" x2="553" y2="395" stroke="#475569" stroke-width="1.4"/>
  <line x1="571" y1="55" x2="571" y2="395" stroke="#475569" stroke-width="1.4"/>
  <line x1="589" y1="55" x2="589" y2="395" stroke="#475569" stroke-width="1.4"/>
  <text x="535" y="47" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">Q₁</text>
  <text x="553" y="47" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">Q₁'</text>
  <text x="571" y="47" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">Q₀</text>
  <text x="589" y="47" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">Q₀'</text>

  <!-- Connect FF outputs to Output Buses AND route back to Feedback Rails -->
  <!-- Q1 -->
  <line x1="489" y1="107" x2="535" y2="107" stroke="#0f172a" stroke-width="1.6"/>
  <circle cx="535" cy="107" r="2.8" fill="#0f172a"/>
  <path d="M 535 66 L 78 66" fill="none" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3,2"/>
  <circle cx="535" cy="66" r="2.4" fill="#64748b"/>
  <!-- Q1' -->
  <line x1="489" y1="158" x2="553" y2="158" stroke="#0f172a" stroke-width="1.6"/>
  <circle cx="553" cy="158" r="2.8" fill="#0f172a"/>
  <path d="M 553 74 L 96 74" fill="none" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3,2"/>
  <circle cx="553" cy="74" r="2.4" fill="#64748b"/>
  <!-- Q0 -->
  <line x1="489" y1="257" x2="571" y2="257" stroke="#0f172a" stroke-width="1.6"/>
  <circle cx="571" cy="257" r="2.8" fill="#0f172a"/>
  <path d="M 571 395 L 114 395" fill="none" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3,2"/>
  <circle cx="571" cy="395" r="2.4" fill="#64748b"/>
  <!-- Q0' -->
  <line x1="489" y1="308" x2="589" y2="308" stroke="#0f172a" stroke-width="1.6"/>
  <circle cx="589" cy="308" r="2.8" fill="#0f172a"/>
  <path d="M 589 405 L 132 405 L 132 395" fill="none" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3,2"/>
  <circle cx="589" cy="405" r="2.4" fill="#64748b"/>

  <!-- Moore Output Gates (right side x=650) -->
  <!-- GA = Q1' . Q0' (y=68) -->
  <use href="#and2" x="650" y="68"/>
  <circle cx="553" cy="76" r="2.6" fill="#0f172a"/>
  <line x1="553" y1="76" x2="650" y2="76" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="589" cy="90" r="2.6" fill="#0f172a"/>
  <line x1="589" y1="90" x2="650" y2="90" stroke="#0f172a" stroke-width="1.4"/>
  <line x1="687" y1="83" x2="770" y2="83" stroke="#15803d" stroke-width="2"/>
  <circle cx="782" cy="83" r="6" fill="#16a34a" stroke="#14532d" stroke-width="1.2"/>
  <text x="796" y="87" font-size="11" font-weight="800" fill="#15803d">G<tspan baseline-shift="sub" font-size="8">A</tspan> = Q₁'Q₀'</text>

  <!-- YA = Q1' . Q0 (y=124) -->
  <use href="#and2" x="650" y="124"/>
  <circle cx="553" cy="132" r="2.6" fill="#0f172a"/>
  <line x1="553" y1="132" x2="650" y2="132" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="571" cy="146" r="2.6" fill="#0f172a"/>
  <line x1="571" y1="146" x2="650" y2="146" stroke="#0f172a" stroke-width="1.4"/>
  <line x1="687" y1="139" x2="770" y2="139" stroke="#d97706" stroke-width="2"/>
  <circle cx="782" cy="139" r="6" fill="#f59e0b" stroke="#92400e" stroke-width="1.2"/>
  <text x="796" y="143" font-size="11" font-weight="800" fill="#b45309">Y<tspan baseline-shift="sub" font-size="8">A</tspan> = Q₁'Q₀</text>

  <!-- RA = Q1 (direct wire at y=195) -->
  <circle cx="535" cy="195" r="2.6" fill="#0f172a"/>
  <line x1="535" y1="195" x2="770" y2="195" stroke="#dc2626" stroke-width="2"/>
  <circle cx="782" cy="195" r="6" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.2"/>
  <text x="796" y="199" font-size="11" font-weight="800" fill="#b91c1c">R<tspan baseline-shift="sub" font-size="8">A</tspan> = Q₁</text>

  <!-- GB = Q1 . Q0' (y=232) -->
  <use href="#and2" x="650" y="232"/>
  <circle cx="535" cy="240" r="2.6" fill="#0f172a"/>
  <line x1="535" y1="240" x2="650" y2="240" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="589" cy="254" r="2.6" fill="#0f172a"/>
  <line x1="589" y1="254" x2="650" y2="254" stroke="#0f172a" stroke-width="1.4"/>
  <line x1="687" y1="247" x2="770" y2="247" stroke="#15803d" stroke-width="2"/>
  <circle cx="782" cy="247" r="6" fill="#16a34a" stroke="#14532d" stroke-width="1.2"/>
  <text x="796" y="251" font-size="11" font-weight="800" fill="#15803d">G<tspan baseline-shift="sub" font-size="8">B</tspan> = Q₁Q₀'</text>

  <!-- YB = Q1 . Q0 (y=288) -->
  <use href="#and2" x="650" y="288"/>
  <circle cx="535" cy="296" r="2.6" fill="#0f172a"/>
  <line x1="535" y1="296" x2="650" y2="296" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="571" cy="310" r="2.6" fill="#0f172a"/>
  <line x1="571" y1="310" x2="650" y2="310" stroke="#0f172a" stroke-width="1.4"/>
  <line x1="687" y1="303" x2="770" y2="303" stroke="#d97706" stroke-width="2"/>
  <circle cx="782" cy="303" r="6" fill="#f59e0b" stroke="#92400e" stroke-width="1.2"/>
  <text x="796" y="307" font-size="11" font-weight="800" fill="#b45309">Y<tspan baseline-shift="sub" font-size="8">B</tspan> = Q₁Q₀</text>

  <!-- RB = Q1' (direct wire at y=358) -->
  <circle cx="553" cy="358" r="2.6" fill="#0f172a"/>
  <line x1="553" y1="358" x2="770" y2="358" stroke="#dc2626" stroke-width="2"/>
  <circle cx="782" cy="358" r="6" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.2"/>
  <text x="796" y="362" font-size="11" font-weight="800" fill="#b91c1c">R<tspan baseline-shift="sub" font-size="8">B</tspan> = Q₁'</text>
</svg>
`;

// SVG 3: Mod-6 State Diagram + Timing Diagram
const mod6StateSvg = `
<svg viewBox="0 0 740 205" width="100%" style="font-family:'Segoe UI',Arial,sans-serif;">
  <defs>
    <marker id="arr2" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#334155"/>
    </marker>
    <marker id="arr-rec" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#dc2626"/>
    </marker>
  </defs>
  <!-- Valid States 0..5 in a clean horizontal/loop layout -->
  ${[0, 1, 2, 3, 4, 5].map(i => {
    const x = 68 + i * 102;
    const bin = i.toString(2).padStart(3, "0");
    const isTC = i === 5;
    return `
      <g transform="translate(${x},82)">
        <circle r="31" fill="${isTC ? "#fef3c7" : "#eff6ff"}" stroke="${isTC ? "#d97706" : "#2563eb"}" stroke-width="2.1"/>
        <text y="-3" text-anchor="middle" font-size="12.5" font-weight="800" fill="#0f172a">${bin}</text>
        <text y="13" text-anchor="middle" font-size="10" font-weight="700" fill="${isTC ? "#b45309" : "#1d4ed8"}">${isTC ? "5 (TC=1)" : `Count ${i}`}</text>
      </g>
    `;
  }).join("")}
  <!-- Forward arrows 0->1->2->3->4->5 -->
  ${[0, 1, 2, 3, 4].map(i => {
    const x1 = 68 + i * 102 + 32;
    const x2 = 68 + (i + 1) * 102 - 34;
    return `<line x1="${x1}" y1="82" x2="${x2}" y2="82" stroke="#334155" stroke-width="1.8" marker-end="url(#arr2)"/>`;
  }).join("")}
  <!-- Wrap around 5 -> 0 -->
  <path d="M 578 50 C 578 12, 68 12, 68 48" fill="none" stroke="#d97706" stroke-width="2" marker-end="url(#arr2)"/>
  <rect x="255" y="8" width="136" height="17" rx="4" fill="#fff"/>
  <text x="323" y="20" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b45309">TC = 1 (Wrap 5 → 0)</text>

  <!-- Unused self-recovery states 6 (110) and 7 (111) -->
  <g transform="translate(220,165)">
    <circle r="24" fill="#fef2f2" stroke="#dc2626" stroke-width="1.7" stroke-dasharray="4,2"/>
    <text y="-2" text-anchor="middle" font-size="11" font-weight="800" fill="#991b1b">110</text>
    <text y="11" text-anchor="middle" font-size="9" fill="#b91c1c">(6)</text>
  </g>
  <g transform="translate(340,165)">
    <circle r="24" fill="#fef2f2" stroke="#dc2626" stroke-width="1.7" stroke-dasharray="4,2"/>
    <text y="-2" text-anchor="middle" font-size="11" font-weight="800" fill="#991b1b">111</text>
    <text y="11" text-anchor="middle" font-size="9" fill="#b91c1c">(7)</text>
  </g>
  <path d="M 196 165 Q 68 165 68 117" fill="none" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4,2" marker-end="url(#arr-rec)"/>
  <path d="M 326 144 C 280 124, 115 124, 82 110" fill="none" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4,2" marker-end="url(#arr-rec)"/>
  <text x="392" y="162" font-size="10" font-weight="600" fill="#991b1b">Unused states 110, 111 self-recover to 000</text>
  <text x="392" y="177" font-size="10" font-weight="600" fill="#991b1b">in 1 CLK edge (WRAP = 1)</text>
</svg>
`;

// SVG 4: Mod-6 Timing Diagram (8 cycles: 0,1,2,3,4,5,0,1)
const mod6TimingSvg = (() => {
  const ox = 72, cw = 72, n = 8;
  const w = ox + n * cw + 20;
  const h = 185;
  const seq = [0, 1, 2, 3, 4, 5, 0, 1];
  let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="font-family:'Segoe UI',Arial,sans-serif;">`;
  // Grid verticals
  for (let i = 0; i <= n; i++) {
    svg += `<line x1="${ox + i * cw}" y1="15" x2="${ox + i * cw}" y2="175" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3,2"/>`;
  }
  // CLK wave
  svg += `<text x="12" y="34" font-size="11" font-weight="700" fill="#0f172a">CLK</text>`;
  let clkD = `M ${ox} 40`;
  for (let i = 0; i < n; i++) {
    const x0 = ox + i * cw;
    clkD += ` L ${x0} 22 L ${x0 + cw / 2} 22 L ${x0 + cw / 2} 40 L ${x0 + cw} 40`;
  }
  svg += `<path d="${clkD}" fill="none" stroke="#2563eb" stroke-width="1.8"/>`;

  // Helper for digital signal
  function sigWave(label, yBase, bitFn, color) {
    svg += `<text x="12" y="${yBase + 14}" font-size="11" font-weight="700" fill="#0f172a">${label}</text>`;
    let d = "";
    for (let i = 0; i < n; i++) {
      const v = bitFn(seq[i]);
      const y = v ? yBase : yBase + 16;
      const x0 = ox + i * cw;
      if (i === 0) d += `M ${x0} ${y}`;
      else {
        const prev = bitFn(seq[i - 1]);
        if (prev !== v) d += ` L ${x0} ${y}`;
      }
      d += ` L ${x0 + cw} ${y}`;
    }
    svg += `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.8"/>`;
  }

  sigWave("Q₀ (LSB)", 56, v => v & 1, "#0f172a");
  sigWave("Q₁", 84, v => (v >> 1) & 1, "#0f172a");
  sigWave("Q₂ (MSB)", 112, v => (v >> 2) & 1, "#0f172a");
  sigWave("TC (5)", 140, v => (v === 5 ? 1 : 0), "#d97706");

  // State labels at bottom
  for (let i = 0; i < n; i++) {
    const x = ox + i * cw + cw / 2;
    const bin = seq[i].toString(2).padStart(3, "0");
    svg += `<text x="${x}" y="176" text-anchor="middle" font-size="10" font-weight="700" fill="${seq[i] === 5 ? "#b45309" : "#334155"}">${bin} (${seq[i]})</text>`;
  }
  svg += `</svg>`;
  return svg;
})();

// SVG 5: Mod-6 Gate/Flip-Flop Schematic
const mod6SchematicSvg = `
<svg viewBox="0 0 880 390" width="100%" style="font-family:'Segoe UI',Arial,sans-serif;background:#ffffff;">
  <defs>
    <g id="m_and2">
      <path d="M 0 0 L 22 0 A 15 15 0 0 1 22 30 L 0 30 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.7"/>
    </g>
    <g id="m_and3">
      <path d="M 0 0 L 24 0 A 17 17 0 0 1 24 34 L 0 34 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.7"/>
    </g>
    <g id="m_nand2">
      <path d="M 0 0 L 20 0 A 14 14 0 0 1 20 28 L 0 28 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.7"/>
      <circle cx="38" cy="14" r="3.8" fill="#fff" stroke="#0f172a" stroke-width="1.7"/>
    </g>
    <g id="m_or2">
      <path d="M 0 0 Q 10 15 0 30 L 18 30 Q 34 30 42 15 Q 34 0 18 0 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.7"/>
    </g>
    <g id="m_xor2">
      <path d="M -6 0 Q 4 15 -6 30" fill="none" stroke="#0f172a" stroke-width="1.7"/>
      <path d="M 0 0 Q 10 15 0 30 L 18 30 Q 34 30 42 15 Q 34 0 18 0 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.7"/>
    </g>
  </defs>

  <text x="200" y="18" text-anchor="middle" font-size="11" font-weight="700" fill="#2563eb">SYNCHRONOUS NEXT-STATE LOGIC</text>
  <text x="530" y="18" text-anchor="middle" font-size="11" font-weight="700" fill="#2563eb">3-BIT COUNTER REGISTER</text>
  <text x="770" y="18" text-anchor="middle" font-size="11" font-weight="700" fill="#d97706">TERMINAL COUNT</text>

  <!-- 6 Feedback Vertical Rails on left: Q2, Q2', Q1, Q1', Q0, Q0' -->
  <!-- x = 44, 62, 80, 98, 116, 134 -->
  ${[
    { x: 44, lbl: "Q₂" },
    { x: 62, lbl: "Q₂'" },
    { x: 80, lbl: "Q₁" },
    { x: 98, lbl: "Q₁'" },
    { x: 116, lbl: "Q₀" },
    { x: 134, lbl: "Q₀'" }
  ].map(r => `
    <line x1="${r.x}" y1="42" x2="${r.x}" y2="352" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3,2"/>
    <text x="${r.x}" y="35" text-anchor="middle" font-size="9.5" font-weight="700" fill="#334155">${r.lbl}</text>
  `).join("")}

  <!-- D2 = Q2' Q1 Q0 + Q2 Q1' Q0' -->
  <!-- AND3 top: Q2', Q1, Q0 at (200, 48) -->
  <use href="#m_and3" x="200" y="48"/>
  <circle cx="62" cy="56" r="2.6" fill="#0f172a"/><line x1="62" y1="56" x2="200" y2="56" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="80" cy="65" r="2.6" fill="#0f172a"/><line x1="80" y1="65" x2="200" y2="65" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="116" cy="74" r="2.6" fill="#0f172a"/><line x1="116" y1="74" x2="200" y2="74" stroke="#0f172a" stroke-width="1.4"/>

  <!-- AND3 bot: Q2, Q1', Q0' at (200, 96) -->
  <use href="#m_and3" x="200" y="96"/>
  <circle cx="44" cy="104" r="2.6" fill="#0f172a"/><line x1="44" y1="104" x2="200" y2="104" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="98" cy="113" r="2.6" fill="#0f172a"/><line x1="98" y1="113" x2="200" y2="113" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="134" cy="122" r="2.6" fill="#0f172a"/><line x1="134" y1="122" x2="200" y2="122" stroke="#0f172a" stroke-width="1.4"/>

  <!-- OR2 for D2 at (285, 74) -->
  <use href="#m_or2" x="285" y="74"/>
  <path d="M 241 65 L 262 65 L 262 82 L 288 82" fill="none" stroke="#0f172a" stroke-width="1.4"/>
  <path d="M 241 113 L 262 113 L 262 96 L 288 96" fill="none" stroke="#0f172a" stroke-width="1.4"/>
  <path d="M 327 89 L 470 89" fill="none" stroke="#0f172a" stroke-width="1.6"/>
  <text x="398" y="83" text-anchor="middle" font-size="10" font-weight="700" fill="#2563eb">D₂ = Q₂'Q₁Q₀ + Q₂Q₁'Q₀'</text>

  <!-- D1 = Q2' . (Q1 XOR Q0) -->
  <use href="#m_xor2" x="205" y="172"/>
  <circle cx="80" cy="180" r="2.6" fill="#0f172a"/><line x1="80" y1="180" x2="203" y2="180" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="116" cy="194" r="2.6" fill="#0f172a"/><line x1="116" y1="194" x2="203" y2="194" stroke="#0f172a" stroke-width="1.4"/>

  <use href="#m_and2" x="285" y="162"/>
  <circle cx="62" cy="168" r="2.6" fill="#0f172a"/><line x1="62" y1="168" x2="285" y2="168" stroke="#0f172a" stroke-width="1.4"/>
  <path d="M 247 187 L 268 187 L 268 183 L 285 183" fill="none" stroke="#0f172a" stroke-width="1.4"/>
  <path d="M 322 177 L 470 177" fill="none" stroke="#0f172a" stroke-width="1.6"/>
  <text x="398" y="171" text-anchor="middle" font-size="10" font-weight="700" fill="#2563eb">D₁ = Q₂' · (Q₁ ⊕ Q₀)</text>

  <!-- D0 = Q0' . (Q2 . Q1)' -->
  <use href="#m_nand2" x="200" y="236"/>
  <circle cx="44" cy="244" r="2.6" fill="#0f172a"/><line x1="44" y1="244" x2="200" y2="244" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="80" cy="256" r="2.6" fill="#0f172a"/><line x1="80" y1="256" x2="200" y2="256" stroke="#0f172a" stroke-width="1.4"/>

  <use href="#m_and2" x="285" y="246"/>
  <path d="M 242 250 L 265 250 L 265 254 L 285 254" fill="none" stroke="#0f172a" stroke-width="1.4"/>
  <circle cx="134" cy="276" r="2.6" fill="#0f172a"/>
  <path d="M 134 276 L 265 276 L 265 268 L 285 268" fill="none" stroke="#0f172a" stroke-width="1.4"/>
  <path d="M 322 261 L 470 261" fill="none" stroke="#0f172a" stroke-width="1.6"/>
  <text x="398" y="255" text-anchor="middle" font-size="10" font-weight="700" fill="#2563eb">D₀ = Q₀' · (Q₂Q₁)'</text>

  <!-- 3 D Flip-Flops at x=470: FF2 (y=72), FF1 (y=160), FF0 (y=244) -->
  ${[
    { name: "D-FF 2", sub: "Q₂ (MSB)", y: 72, qLbl: "Q₂", qnLbl: "Q₂'" },
    { name: "D-FF 1", sub: "Q₁", y: 160, qLbl: "Q₁", qnLbl: "Q₁'" },
    { name: "D-FF 0", sub: "Q₀ (LSB)", y: 244, qLbl: "Q₀", qnLbl: "Q₀'" }
  ].map(ff => `
    <rect x="470" y="${ff.y}" width="86" height="72" rx="5" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
    <text x="513" y="${ff.y + 32}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1e3a8a">${ff.name}</text>
    <text x="513" y="${ff.y + 46}" text-anchor="middle" font-size="9" fill="#475569">${ff.sub}</text>
    <text x="478" y="${ff.y + 21}" font-size="10" font-weight="700">D</text>
    <text x="548" y="${ff.y + 21}" text-anchor="end" font-size="10" font-weight="700">${ff.qLbl}</text>
    <text x="548" y="${ff.y + 56}" text-anchor="end" font-size="10" font-weight="700">${ff.qnLbl}</text>
    <polygon points="470,${ff.y + 46} 480,${ff.y + 52} 470,${ff.y + 58}" fill="none" stroke="#0f172a" stroke-width="1.4"/>
    <circle cx="513" cy="${ff.y + 76}" r="3.2" fill="#fff" stroke="#0f172a" stroke-width="1.4"/>
  `).join("")}

  <!-- Common CLK & RST_N -->
  <text x="385" y="344" font-size="11" font-weight="700" fill="#0f172a">CLK</text>
  <path d="M 412 340 L 456 340 L 456 124 L 470 124" fill="none" stroke="#0f172a" stroke-width="1.5"/>
  <circle cx="456" cy="212" r="2.6" fill="#0f172a"/><line x1="456" y1="212" x2="470" y2="212" stroke="#0f172a" stroke-width="1.5"/>
  <circle cx="456" cy="296" r="2.6" fill="#0f172a"/><line x1="456" y1="296" x2="470" y2="296" stroke="#0f172a" stroke-width="1.5"/>

  <text x="372" y="370" font-size="11" font-weight="700" fill="#2563eb">RST_N</text>
  <path d="M 412 366 L 513 366 L 513 320" fill="none" stroke="#2563eb" stroke-width="1.4"/>
  <path d="M 440 366 L 440 242 L 513 242 L 513 236" fill="none" stroke="#2563eb" stroke-width="1.4"/>
  <path d="M 440 242 L 440 154 L 513 154 L 513 148" fill="none" stroke="#2563eb" stroke-width="1.4"/>
  <circle cx="440" cy="366" r="2.4" fill="#2563eb"/>
  <circle cx="440" cy="242" r="2.4" fill="#2563eb"/>

  <!-- Output buses on right: x=602(Q2), 618(Q1'), 634(Q0) + feedback connections -->
  <!-- Route Q2, Q2', Q1, Q1', Q0, Q0' back to left rails AND right outputs -->
  <line x1="556" y1="89" x2="650" y2="89" stroke="#0f172a" stroke-width="1.6"/>
  <text x="656" y="93" font-size="10.5" font-weight="800" fill="#0f172a">Q₂ (MSB)</text>

  <line x1="556" y1="177" x2="650" y2="177" stroke="#0f172a" stroke-width="1.6"/>
  <text x="656" y="181" font-size="10.5" font-weight="800" fill="#0f172a">Q₁</text>

  <line x1="556" y1="261" x2="650" y2="261" stroke="#0f172a" stroke-width="1.6"/>
  <text x="656" y="265" font-size="10.5" font-weight="800" fill="#0f172a">Q₀ (LSB)</text>

  <!-- Terminal Count Gate: TC = Q2 . Q1' . Q0 at (735, 195) -->
  <use href="#m_and3" x="735" y="195"/>
  <!-- Q2 tap -->
  <circle cx="602" cy="89" r="2.6" fill="#0f172a"/>
  <path d="M 602 89 L 602 203 L 735 203" fill="none" stroke="#0f172a" stroke-width="1.4"/>
  <!-- Q1' tap -->
  <path d="M 556 212 L 735 212" fill="none" stroke="#0f172a" stroke-width="1.4"/>
  <!-- Q0 tap -->
  <circle cx="622" cy="261" r="2.6" fill="#0f172a"/>
  <path d="M 622 261 L 622 221 L 735 221" fill="none" stroke="#0f172a" stroke-width="1.4"/>
  <!-- TC Output -->
  <line x1="776" y1="212" x2="825" y2="212" stroke="#d97706" stroke-width="2.2"/>
  <text x="832" y="216" font-size="11.5" font-weight="800" fill="#b45309">TC</text>
  <text x="802" y="203" text-anchor="middle" font-size="9.5" font-weight="700" fill="#b45309">Q₂Q₁'Q₀</text>

  <!-- Feedback taps routed cleanly via bottom/top bus to left rails -->
  <path d="M 588 89 L 588 38 L 44 38 L 44 42" fill="none" stroke="#64748b" stroke-width="1.1" stroke-dasharray="3,2"/><circle cx="588" cy="89" r="2.4" fill="#64748b"/>
  <path d="M 556 124 L 574 124 L 574 44 L 62 44" fill="none" stroke="#64748b" stroke-width="1.1" stroke-dasharray="3,2"/>
  <path d="M 588 177 L 588 332 L 80 332" fill="none" stroke="#64748b" stroke-width="1.1" stroke-dasharray="3,2"/><circle cx="588" cy="177" r="2.4" fill="#64748b"/>
  <path d="M 574 212 L 574 340 L 98 340" fill="none" stroke="#64748b" stroke-width="1.1" stroke-dasharray="3,2"/><circle cx="574" cy="212" r="2.4" fill="#64748b"/>
  <path d="M 610 261 L 610 348 L 116 348" fill="none" stroke="#64748b" stroke-width="1.1" stroke-dasharray="3,2"/><circle cx="610" cy="261" r="2.4" fill="#64748b"/>
  <path d="M 556 296 L 566 296 L 566 355 L 134 355" fill="none" stroke="#64748b" stroke-width="1.1" stroke-dasharray="3,2"/>
</svg>
`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Digital Logic Capstone: Traffic-Light Moore FSM & Mod-6 Synchronous Counter</title>
<style>
  @page {
    size: letter;
    margin: 0.52in 0.58in;
  }
  * { box-sizing: border-box; }
  body {
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif;
    color: #0f172a;
    font-size: 10pt;
    line-height: 1.44;
    margin: 0;
    padding: 0;
  }
  .header-banner {
    background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
    color: #ffffff;
    padding: 18px 22px;
    border-radius: 8px;
    margin-bottom: 14px;
  }
  .header-banner .kicker {
    font-size: 8.5pt;
    text-transform: uppercase;
    letter-spacing: 1.4px;
    color: #93c5fd;
    font-weight: 700;
    margin-bottom: 4px;
  }
  .header-banner h1 {
    font-size: 17pt;
    margin: 0 0 6px 0;
    line-height: 1.2;
    font-weight: 800;
  }
  .header-banner .subtitle {
    font-size: 9.5pt;
    color: #e2e8f0;
    margin: 0;
  }
  h2 {
    font-size: 13pt;
    color: #1e3a8a;
    border-bottom: 2px solid #cbd5e1;
    padding-bottom: 4px;
    margin: 14px 0 8px 0;
    page-break-after: avoid;
  }
  h3 {
    font-size: 10.5pt;
    color: #0f172a;
    margin: 10px 0 5px 0;
    page-break-after: avoid;
  }
  p { margin: 0 0 7px 0; }
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 10px;
  }
  .grid-3 {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin-bottom: 10px;
  }
  .card {
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 10px 12px;
    break-inside: avoid;
  }
  .fig-box {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 10px;
    margin: 8px 0 10px 0;
    break-inside: avoid;
  }
  .fig-cap {
    font-size: 8.5pt;
    color: #475569;
    text-align: center;
    margin-top: 5px;
    font-weight: 600;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 8.5pt;
    margin: 6px 0 10px 0;
    break-inside: avoid;
  }
  th, td {
    border: 1px solid #cbd5e1;
    padding: 3.5px 5px;
    text-align: center;
  }
  th {
    background: #1e293b;
    color: #ffffff;
    font-weight: 700;
  }
  .row-even { background: #ffffff; }
  .row-odd { background: #f8fafc; }
  .row-tc { background: #fef3c7; font-weight: 700; }
  .row-unused { background: #fef2f2; color: #991b1b; }
  .hl { background: #eff6ff; font-weight: 700; color: #1d4ed8; }
  .g-on { background: #dcfce7; font-weight: 700; color: #15803d; }
  .y-on { background: #fef3c7; font-weight: 700; color: #b45309; }
  .r-on { background: #fee2e2; font-weight: 700; color: #b91c1c; }
  .tc-on { background: #fde68a; font-weight: 800; color: #92400e; }
  .wrap-on { background: #fee2e2; font-weight: 700; color: #b91c1c; }
  .kmap-card {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 8px;
    text-align: center;
    break-inside: avoid;
  }
  .kmap-title {
    font-size: 9.5pt;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 4px;
  }
  .kmap-eq {
    font-size: 8.8pt;
    color: #1e293b;
    background: #f1f5f9;
    border-radius: 4px;
    padding: 4px 6px;
    margin-top: 4px;
  }
  .proof-box {
    background: #f8fafc;
    border-left: 4px solid #2563eb;
    padding: 9px 12px;
    border-radius: 0 6px 6px 0;
    margin: 8px 0;
    break-inside: avoid;
  }
  .reflection-box {
    background: #f0f9ff;
    border: 1px solid #bae6fd;
    border-left: 4px solid #0284c7;
    border-radius: 0 6px 6px 0;
    padding: 11px 14px;
    margin-top: 8px;
    break-inside: avoid;
  }
  .page-break { page-break-before: always; }
  code {
    font-family: Consolas, 'Courier New', monospace;
    background: #f1f5f9;
    padding: 1px 4px;
    border-radius: 3px;
    font-size: 8.8pt;
  }
  ul { margin: 4px 0 6px 18px; padding: 0; }
  li { margin-bottom: 3px; }
</style>
</head>
<body>

<div class="header-banner">
  <div class="kicker">Digital Logic Design Capstone</div>
  <h1>Two-Road Traffic-Light Controller (Moore FSM) &amp; Mod-6 Synchronous Counter</h1>
  <p class="subtitle">Complete state tables, binary state assignment, Karnaugh-map minimization, gate/flip-flop schematics, wrap-around proof, and architectural reflection.</p>
</div>

<h2>1. Circuit 1: Two-Road Traffic-Light Controller (Moore FSM)</h2>

<div class="grid-2">
  <div class="card">
    <h3 style="margin-top:0;">1.1 Architecture &amp; Signal Specification</h3>
    <ul>
      <li><b>Intersection:</b> Road A (North–South artery) and Road B (East–West cross street).</li>
      <li><b>Inputs:</b> <code>T<sub>A</sub></code>, <code>T<sub>B</sub></code> (vehicle presence sensors: <code>1</code> = car waiting, <code>0</code> = empty), rising-edge <code>CLK</code>, active-low asynchronous reset <code>RST_N</code>.</li>
      <li><b>Moore Outputs (6 active-high lamps):</b> <code>G<sub>A</sub>, Y<sub>A</sub>, R<sub>A</sub></code> and <code>G<sub>B</sub>, Y<sub>B</sub>, R<sub>B</sub></code>.</li>
      <li><b>Policy:</b> Hold Green on the active road while its sensor is asserted; on <code>0</code>, insert a deterministic 1-cycle Yellow phase before granting Green to the cross road.</li>
    </ul>
  </div>
  <div class="card">
    <h3 style="margin-top:0;">1.2 State Assignment (2 D Flip-Flops: Q<sub>1</sub>, Q<sub>0</sub>)</h3>
    <table>
      <tr><th>State</th><th>Q<sub>1</sub> Q<sub>0</sub></th><th>Road A</th><th>Road B</th><th>G<sub>A</sub>Y<sub>A</sub>R<sub>A</sub> G<sub>B</sub>Y<sub>B</sub>R<sub>B</sub></th></tr>
      <tr><td><b>S0</b></td><td class="hl">0 0</td><td class="g-on">GREEN</td><td class="r-on">RED</td><td>1 0 0 &nbsp; 0 0 1</td></tr>
      <tr><td><b>S1</b></td><td class="hl">0 1</td><td class="y-on">YELLOW</td><td class="r-on">RED</td><td>0 1 0 &nbsp; 0 0 1</td></tr>
      <tr><td><b>S2</b></td><td class="hl">1 0</td><td class="r-on">RED</td><td class="g-on">GREEN</td><td>0 0 1 &nbsp; 1 0 0</td></tr>
      <tr><td><b>S3</b></td><td class="hl">1 1</td><td class="r-on">RED</td><td class="y-on">YELLOW</td><td>0 0 1 &nbsp; 0 1 0</td></tr>
    </table>
    <p style="font-size:8.4pt;color:#475569;margin:0;">Notice <code>Q<sub>1</sub></code> directly encodes which road holds right-of-way (<code>0</code> = Road A, <code>1</code> = Road B), simplifying both Red lamps to single wires.</p>
  </div>
</div>

<div class="fig-box">
  ${fsmStateSvg}
  <div class="fig-cap">Figure 1.1: Moore FSM state transition diagram. Lamp outputs depend exclusively on state (inside circles).</div>
</div>

<h3>1.3 Complete State Transition &amp; Output Table</h3>
<table>
  <tr>
    <th rowspan="2">Present State</th><th rowspan="2">Q<sub>1</sub></th><th rowspan="2">Q<sub>0</sub></th>
    <th rowspan="2">T<sub>A</sub></th><th rowspan="2">T<sub>B</sub></th>
    <th rowspan="2">Next State</th><th rowspan="2">D<sub>1</sub> (Q<sub>1</sub><sup>+</sup>)</th><th rowspan="2">D<sub>0</sub> (Q<sub>0</sub><sup>+</sup>)</th>
    <th colspan="3">Road A Outputs</th><th colspan="3">Road B Outputs</th>
  </tr>
  <tr>
    <th>G<sub>A</sub></th><th>Y<sub>A</sub></th><th>R<sub>A</sub></th><th>G<sub>B</sub></th><th>Y<sub>B</sub></th><th>R<sub>B</sub></th>
  </tr>
  ${fsmTableRows}
</table>

<div class="page-break"></div>

<h3>1.4 Karnaugh Maps: Next-State Logic (D<sub>1</sub>, D<sub>0</sub>)</h3>
<div class="grid-2">
  ${kmapD1}
  ${renderKMapD0()}
</div>

<h3>1.5 Karnaugh Maps: Moore Output Logic &amp; Safety Invariant</h3>
<div class="grid-3">
  ${outKmaps}
</div>

<div class="proof-box">
  <b>Mutual-Exclusion Safety Proof:</b> Across all states, <code>R<sub>A</sub> + R<sub>B</sub> = Q<sub>1</sub> + Q<sub>1</sub>' = 1</code> (at least one road is always Red), and <code>(G<sub>A</sub> + Y<sub>A</sub>) · (G<sub>B</sub> + Y<sub>B</sub>) = Q<sub>1</sub>' · Q<sub>1</sub> = 0</code> (conflicting green/yellow lights are algebraically impossible).
</div>

<h3>1.6 Final Gate &amp; Flip-Flop Circuit Diagram (Traffic-Light Controller)</h3>
<div class="fig-box">
  ${fsmSchematicSvg}
  <div class="fig-cap">Figure 1.2: Complete gate-level implementation using 2 rising-edge D flip-flops, 1 XOR, 7 AND, 1 OR, and 2 NOT gates.</div>
</div>

<div class="page-break"></div>

<h2>2. Circuit 2: Mod-6 Synchronous Counter (N = 6, Range 5 ≤ N ≤ 10)</h2>

<div class="grid-2">
  <div class="card">
    <h3 style="margin-top:0;">2.1 Counter Specification</h3>
    <ul>
      <li><b>Modulus:</b> <code>N = 6</code>, requiring <code>⌈log₂(6)⌉ = 3</code> rising-edge D flip-flops (<code>Q<sub>2</sub>, Q<sub>1</sub>, Q<sub>0</sub></code>).</li>
      <li><b>Count Sequence:</b> <code>000 → 001 → 010 → 011 → 100 → 101 → 000</code>.</li>
      <li><b>Terminal Count (<code>TC</code>):</b> Asserted (<code>1</code>) exclusively in state <code>5 = 101₂</code> to trigger wrap-around and cascade downstream stages.</li>
      <li><b>Unused States (<code>110, 111</code>):</b> Explicitly mapped to <code>000</code> for 1-cycle self-recovery (lockout-free).</li>
    </ul>
  </div>
  <div class="card">
    <h3 style="margin-top:0;">2.2 State Transition, TC &amp; Wrap Table</h3>
    <table>
      <tr><th>Dec</th><th>Q<sub>2</sub></th><th>Q<sub>1</sub></th><th>Q<sub>0</sub></th><th>Next</th><th>D<sub>2</sub></th><th>D<sub>1</sub></th><th>D<sub>0</sub></th><th>TC</th><th>WRAP</th><th>Action</th></tr>
      ${mod6Rows}
    </table>
  </div>
</div>

<div class="fig-box">
  ${mod6StateSvg}
  <div class="fig-cap">Figure 2.1: Mod-6 state transition diagram with terminal-count wrap (5 → 0) and 1-cycle self-recovery from unused states (6, 7).</div>
</div>

<h3>2.3 Karnaugh Maps: Next-State Equations &amp; Terminal-Count Logic</h3>
<div class="grid-2">
  ${kmapModD0}
  ${kmapModD1}
  ${kmapModD2}
  ${kmapModTC}
</div>

<div class="proof-box">
  <b>2.4 Algebraic &amp; Inductive Wrap-Around Proof</b><br>
  Let a standard 3-bit synchronous up-counter have increment functions <code>INC<sub>0</sub> = Q<sub>0</sub>'</code>, <code>INC<sub>1</sub> = Q<sub>1</sub> ⊕ Q<sub>0</sub></code>, and <code>INC<sub>2</sub> = Q<sub>2</sub> ⊕ (Q<sub>1</sub>Q<sub>0</sub>)</code>.
  Define Terminal Count <code>TC = Q<sub>2</sub>Q<sub>1</sub>'Q<sub>0</sub></code> and internal synchronous clear <code>WRAP = TC + Q<sub>2</sub>Q<sub>1</sub> = Q<sub>2</sub>(Q<sub>1</sub> + Q<sub>0</sub>)</code>, so <code>WRAP' = Q<sub>2</sub>' + Q<sub>1</sub>'Q<sub>0</sub>'</code>. Gating every flip-flop input by <code>D<sub>i</sub> = INC<sub>i</sub> · WRAP'</code> gives:
  <ul>
    <li><code>D<sub>0</sub> = Q<sub>0</sub>'(Q<sub>2</sub>' + Q<sub>1</sub>'Q<sub>0</sub>') = Q<sub>0</sub>'(Q<sub>2</sub>' + Q<sub>1</sub>') = Q<sub>0</sub>'(Q<sub>2</sub>Q<sub>1</sub>)'</code></li>
    <li><code>D<sub>1</sub> = (Q<sub>1</sub> ⊕ Q<sub>0</sub>)(Q<sub>2</sub>' + Q<sub>1</sub>'Q<sub>0</sub>') = Q<sub>2</sub>'(Q<sub>1</sub> ⊕ Q<sub>0</sub>)</code> &nbsp;(since <code>(Q<sub>1</sub> ⊕ Q<sub>0</sub>)Q<sub>1</sub>'Q<sub>0</sub>' = 0</code>)</li>
    <li><code>D<sub>2</sub> = (Q<sub>2</sub> ⊕ Q<sub>1</sub>Q<sub>0</sub>)(Q<sub>2</sub>' + Q<sub>1</sub>'Q<sub>0</sub>') = Q<sub>2</sub>'Q<sub>1</sub>Q<sub>0</sub> + Q<sub>2</sub>Q<sub>1</sub>'Q<sub>0</sub>'</code></li>
  </ul>
  <b>Proof of Correct Modulo-6 Behavior:</b>
  (1) <i>Count Step (0 ≤ k ≤ 4):</i> Either <code>Q<sub>2</sub> = 0</code> or <code>(Q<sub>2</sub>, Q<sub>1</sub>, Q<sub>0</sub>) = (1, 0, 0)</code>; in all five cases <code>WRAP = 0</code>, so <code>D = INC(Q) = k + 1</code>.
  (2) <i>Terminal Wrap (k = 5 = 101₂):</i> <code>TC = 1 · 1 · 1 = 1 ⇒ WRAP = 1 ⇒ WRAP' = 0</code>, forcing <code>(D<sub>2</sub>, D<sub>1</sub>, D<sub>0</sub>) = (0, 0, 0)</code> so the next rising <code>CLK</code> edge wraps synchronously to <code>000</code>.
  (3) <i>Lockout Immunity (k ∈ {6, 7}):</i> <code>Q<sub>2</sub> = 1</code> and <code>Q<sub>1</sub> = 1 ⇒ WRAP = 1</code>, resetting to <code>000</code> in exactly one clock cycle while keeping <code>TC = 0</code>.
</div>

<div class="page-break"></div>

<h3>2.5 Timing Waveform &amp; Final Gate / Flip-Flop Diagram (Mod-6 Counter)</h3>

<div class="fig-box" style="padding:7px 10px;margin:6px 0;">
  ${mod6TimingSvg.replace('width="100%"', 'width="94%" style="display:block;margin:0 auto;font-family:\'Segoe UI\',Arial,sans-serif;"')}
  <div class="fig-cap">Figure 2.2: Synchronous timing diagram across 8 clock cycles showing TC asserting throughout state 5 (101₂) and clean synchronous wrap to 000₂.</div>
</div>

<div class="fig-box" style="padding:7px 10px;margin:6px 0;">
  ${mod6SchematicSvg.replace('width="100%"', 'width="92%" style="display:block;margin:0 auto;font-family:\'Segoe UI\',Arial,sans-serif;background:#ffffff;"')}
  <div class="fig-cap">Figure 2.3: Complete Mod-6 synchronous counter schematic with 3 D flip-flops, minimized next-state logic, and dedicated Terminal Count (TC) gate.</div>
</div>

<h2 style="margin:10px 0 6px 0;">3. Design Reflection: Why Moore Over Mealy for the Traffic-Light Controller</h2>
<div class="reflection-box" style="padding:9px 12px;margin-top:4px;font-size:9.3pt;line-height:1.38;">
  <p style="margin-bottom:0;">
    A <b>Moore FSM</b> is strongly preferred over a Mealy FSM for a safety-critical traffic-light controller because its outputs (<code>G<sub>A</sub>, Y<sub>A</sub>, R<sub>A</sub>, G<sub>B</sub>, Y<sub>B</sub>, R<sub>B</sub></code>) depend <i>exclusively</i> on the registered flip-flop state (<code>Q<sub>1</sub>, Q<sub>0</sub></code>) rather than directly on combinational inputs (<code>T<sub>A</sub>, T<sub>B</sub></code>). Inductive-loop road sensors are physically noisy and transition asynchronously relative to the system clock; in a Mealy machine, an input pulse or switch bounce on <code>T<sub>A</sub></code> or <code>T<sub>B</sub></code> propagates straight through output gates and can induce hazardous mid-cycle lamp glitches, brief conflicting greens, or truncated yellow intervals. By isolating outputs behind the state registers, the Moore design guarantees glitch-free lamp transitions synchronized strictly to rising clock edges, enforces the algebraic mutual-exclusion invariant (<code>R<sub>A</sub> + R<sub>B</sub> = 1</code>) in every reachable state, and preserves clean timing closure. Furthermore, because this two-road intersection already requires four distinct signal phases (<code>S0–S3</code>), the Moore formulation uses the same two flip-flops as a Mealy alternative while yielding simpler output decoding (<code>R<sub>A</sub> = Q<sub>1</sub></code>, <code>R<sub>B</sub> = Q<sub>1</sub>'</code>) and straightforward formal verification.
  </p>
</div>

</body>
</html>`;

const outHtml = path.join(__dirname, "design_doc.html");
fs.writeFileSync(outHtml, html, "utf8");
console.log("Generated:", outHtml);
