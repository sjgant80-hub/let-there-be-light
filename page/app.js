// app.js — the page. The kernels above it are this build's gated code, inlined byte for byte; the house kit draws.
// Every status, count and number it writes is worked out here from the records in DATA (the same files as data/*.json)
// by the kernels. Nothing says "red" or "green" by hand: a status is a function of an organ's counts.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n0 = (n) => Number(n).toLocaleString('en-GB', { maximumFractionDigits: 0 });
const S = { crystal: null, yaw: 0.62, pitch: 0.42, spin: true, sel: 7, depth: 1, drag: null, trace: { round: 1, table: true }, dreamt: null, woke: null };
const organs = DATA.status.organs, byId = Object.fromEntries(organs.map((o) => [o.id, o]));
const STATUS_WORD = { proved: 'proved', mixed: 'mixed', red: 'red', built: 'built', design: 'design' };
const LAYER_ORDER = ['body', 'mind-law', 'self', 'spine'];
const STACK_ID = { body: 'organBody', 'mind-law': 'organMind', self: 'organSelf', spine: 'organSpine' };

// ---------------------------------------------------------------- the organism, organ by organ
function tags(o, st) {
  const c = ORGANS.counts(o), g = o.gate, out = [];
  if (st === 'design') out.push('<span class="tag gd">design<i class="sep"></i>not built</span>');
  else if (st === 'red') out.push(`<span class="tag rd">${c.failed} failed<i class="sep"></i>kept</span>`);
  else if (st === 'mixed') out.push(`<span class="tag cy">${c.passed} passed</span><span class="tag rd">${c.failed} failed<i class="sep"></i>kept</span>`);
  else if (st === 'proved') out.push(`<span class="tag cy">proved<i class="sep"></i>${c.passed} claim${c.passed > 1 ? 's' : ''}</span>`);
  else out.push('<span class="tag off">built</span>');
  if (g) out.push(`<span class="tag off">gate ${g.killed}/${g.total}${g.baselined ? ` +${g.baselined} reviewed` : ''}</span>`);
  return out.join('');
}
function more(o) {
  const rc = o.receipts.map((r) => `<li><b>${esc(r.value)}</b> ${esc(r.label)} ${r.private ? '<span class="tag off">private</span>' : `<a class="src" href="${esc(r.src)}">source ↗</a>`}</li>`).join('');
  const rd = o.reds.map((r) => `<li class="rd"><b>${esc(r.id)}</b> ${esc(r.text)}</li>`).join('');
  const cr = (o.credit || []).map((k) => `<li>${esc(k === 'gary' ? CRED.CREDIT.gary : CRED.CREDIT.thomas)}</li>`).join('');
  return `<details class="more"><summary>receipts, the failures in full, credit</summary>`
    + `<p>${esc(o.line)}</p>`
    + (rc ? `<h5>Receipts</h5><ul>${rc}</ul>` : '<h5>Receipts</h5><p class="dim">None: nothing is sealed for this organ.</p>')
    + (rd ? `<h5>Kept failures</h5><ul>${rd}</ul>` : '')
    + (o.note ? `<p class="dim">${esc(o.note)}</p>` : '')
    + (cr ? `<h5>Credit</h5><ul>${cr}</ul>` : '')
    + (o.live ? `<p><a class="src" href="${esc(o.live)}">the organ's own live page ↗</a></p>` : '')
    + '</details>';
}
function organRow(o, i) {
  const st = ORGANS.statusOf(o), cls = st === 'red' || st === 'mixed' ? 'red' : st === 'design' ? 'gold' : '';
  const shorts = o.reds.map((r) => `<span class="tag rd" title="${esc(r.text)}">${esc(r.id)}<i class="sep"></i>${esc(r.short)}</span>`).join('');
  return `<div class="srow ${cls}" id="o-${esc(o.id)}"><div class="d">${String(i + 1).padStart(2, '0')}</div><div class="nm"><b>${esc(o.name)}</b><span>${esc(o.tag)}</span>${tags(o, st)}${shorts}${more(o)}</div></div>`;
}
function stacks() {
  let k = 0;
  for (const layer of LAYER_ORDER) $(STACK_ID[layer]).innerHTML = organs.filter((o) => o.layer === layer).map((o) => organRow(o, k++)).join('');
}

// ---------------------------------------------------------------- the blueprint (an SVG made from the same records)
function blueprint() {
  const rows = ['self', 'mind-law', 'body'], W = 960, H = 470, col = { proved: '#49e8c8', built: '#49e8c8', mixed: '#ff6b6b', red: '#ff6b6b', design: '#ffcf6a' };
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="The organism in four layers: self above mind-law above body, with the spine of receipts under all three. Each organ is outlined in cyan when built and passing, red when a claim failed, gold when it is only a design.">`;
  rows.forEach((layer, li) => {
    const list = organs.filter((o) => o.layer === layer), y = 18 + li * 118, w = (W - 130) / list.length;
    svg += `<text x="10" y="${y + 52}" fill="#6f8698" font-family="JetBrains Mono, monospace" font-size="11" letter-spacing="2">${esc(ORGANS.LAYER_NAMES[layer].toUpperCase())}</text>`;
    list.forEach((o, k) => {
      const st = ORGANS.statusOf(o), x = 120 + k * w, name = o.name.replace(/^The /, '');
      svg += `<g><rect x="${x + 4}" y="${y}" width="${w - 10}" height="92" rx="10" fill="#081320" stroke="${col[st]}" stroke-width="${st === 'design' ? 1.2 : 2}"${st === 'design' ? ' stroke-dasharray="5 4"' : ''}/>`
        + `<text x="${x + w / 2 - 1}" y="${y + 40}" text-anchor="middle" fill="#e9f2f6" font-family="Fraunces, serif" font-size="${list.length > 6 ? 12 : 14}">${esc(name.length > 22 ? name.slice(0, 21) + '…' : name)}</text>`
        + `<text x="${x + w / 2 - 1}" y="${y + 62}" text-anchor="middle" fill="${col[st]}" font-family="JetBrains Mono, monospace" font-size="10.5">${esc(STATUS_WORD[st])}${o.reds.length ? ` · ${o.reds.length} red` : ''}</text></g>`;
    });
  });
  svg += `<rect x="120" y="${18 + 3 * 118 - 4}" width="${W - 130}" height="52" rx="10" fill="#081320" stroke="#49e8c8" stroke-width="2"/><text x="10" y="${18 + 3 * 118 + 26}" fill="#6f8698" font-family="JetBrains Mono, monospace" font-size="11" letter-spacing="2">SPINE</text>`
    + `<text x="${120 + (W - 130) / 2}" y="${18 + 3 * 118 + 26}" text-anchor="middle" fill="#e9f2f6" font-family="Fraunces, serif" font-size="15">witness and receipts: every organ above carries one, and anyone can re-run it</text></svg>`;
  $('blueprint').innerHTML = svg;
}

// ---------------------------------------------------------------- the rest of what is baked: claims, receipts, the crystal
function verdictRows() {
  return S.verdicts.map((v) => `<div class="srow ${v.pass === false ? 'red' : v.pass === null ? 'gold' : ''}"><div class="d">${v.id}</div><div class="nm"><b>${esc(v.name)}</b><span>${esc(v.result)}</span>${v.pass === true ? '<span class="tag cy">pass</span>' : v.pass === false ? '<span class="tag rd">fail<i class="sep"></i>kept</span>' : '<span class="tag gd">sealing now</span>'}</div></div>`).join('');
}
function render() {
  S.verdicts = CLAIMS.verdicts(DATA.run);
  const rc = CLAIMS.receipts(DATA.run);
  $('receipts').innerHTML = rc.length ? rc.map((r) => `<div class="stat reveal"><div class="n"><span class="now">${esc(r.n)}</span></div><div class="lab">${esc(r.label)}</div><a class="src" href="data/run.json">receipt ↗</a></div>`).join('') : '<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The first sealed run. <span class="tag gd">sealing now</span></div></div>';
  $('claimStack').innerHTML = verdictRows();
  stacks(); blueprint();
  $('inFlight').innerHTML = DATA.status.inFlight.map((x) => `<b>In flight.</b> ${esc(x.text)}`).join(' ');
  const g = DATA.gates;
  $('gateLine').innerHTML = g ? `${n0(g.killed)} of ${n0(g.total)} mutants killed over ${Object.keys(g.files).length} gated files; ${g.clean ? 'every gate clean, nothing baselined' : 'NOT CLEAN'}.` : 'The mutation gate is sealing now.';
  const n = (p) => S.verdicts.filter((v) => v.pass === p).length, roll = ORGANS.rollup(organs);
  $('facet').innerHTML = 'Each lit face is a tested claim · point at one';
  $('walkList').innerHTML = DATA.walk ? DATA.walk.points.map((p) => `<li><b>${esc(p.who)}</b> ${esc(p.found)} <span class="${p.fixed ? 'pass' : 'pend'}">${p.fixed ? 'fixed: ' : 'answered: '}${esc(p.how)}</span></li>`).join('') : '<li>The buyer walk is sealing now.</li>';
  $('walkLine').innerHTML = DATA.walk ? `${DATA.walk.points.length} points from ${DATA.walk.readers.length} readers; ${DATA.walk.points.filter((p) => p.fixed).length} fixed, the rest answered.` : 'The buyer walk is sealing now.';
  if (S.crystal) S.crystal.setFaces(faces());
}
function faces() {
  const f = Array.from({ length: 32 }, () => 0);
  S.verdicts.forEach((v, i) => { f[i] = v.pass === true ? 1 : v.pass === false ? 3 : 2; });
  organs.forEach((o, i) => { if (9 + i < 32) { const st = ORGANS.statusOf(o); f[9 + i] = st === 'red' || st === 'mixed' ? 3 : st === 'design' ? 2 : 1; } });
  return f;
}
function faceText(i) {
  if (i < 9) { const v = S.verdicts[i]; return v ? `<b>${v.id} ${esc(v.name)}</b> · ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL, kept' : 'sealing now'} · ${esc(v.result)}` : ''; }
  const o = organs[i - 9]; return o ? `<b>${esc(o.name)}</b> · ${esc(STATUS_WORD[ORGANS.statusOf(o)])}${o.reds.length ? ` · ${o.reds.length} failure${o.reds.length > 1 ? 's' : ''} kept` : ''}` : '';
}

// ---------------------------------------------------------------- the cube: the body's real cube, drawn by the cube kernel
const CUBE_COL = { code: '#1f6a60', red: '#ff6b6b', gold: '#ffcf6a', cyan: '#49e8c8' };
function laneColour(v) {
  if (v.kind !== 'femto') return CUBE_COL.code;
  const gap = v.lane.frontier - v.lane.femto;
  return gap > 20 ? CUBE_COL.red : gap > 5 ? CUBE_COL.gold : CUBE_COL.cyan;
}
function drawCube() {
  const cv = $('cubeCanvas');
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext('2d'), dpr = (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1, w = cv.clientWidth || 640, h = cv.clientHeight || 420;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  const size = Math.min(w, h) * (w < 520 ? 0.22 : 0.3), cx = w / 2, cy = h / 2, V = DATA.cube.vertices;
  const P = (p) => { const q = CUBE.project(CUBE.rotate(p, S.yaw, S.pitch), size, 5); return { x: cx + q.x, y: cy + q.y, s: q.s }; };
  S.pts = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => P(CUBE.vertex(i)));
  ctx.lineWidth = 1.4; ctx.font = '500 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
  for (const [a, b] of DATA.cube.wires) { ctx.strokeStyle = 'rgba(174,190,203,.34)'; ctx.beginPath(); ctx.moveTo(S.pts[a].x, S.pts[a].y); ctx.lineTo(S.pts[b].x, S.pts[b].y); ctx.stroke(); }
  const c = P([0, 0, 0]);
  ctx.strokeStyle = '#ffcf6a'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5; for (const i of [S.sel]) { ctx.beginPath(); ctx.moveTo(S.pts[i].x, S.pts[i].y); ctx.lineTo(S.pts[CUBE.opposite(i)].x, S.pts[CUBE.opposite(i)].y); ctx.stroke(); } ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(c.x, c.y, 11, 0, 7); ctx.strokeStyle = '#ffcf6a'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = 'rgba(255,207,106,.14)'; ctx.fill();
  ctx.fillStyle = '#ffcf6a'; ctx.textAlign = 'left'; ctx.fillText('gate', c.x + 16, c.y + 4); ctx.textAlign = 'center';
  [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => S.pts[a].s - S.pts[b].s).forEach((i) => {
    const p = S.pts[i], v = V[i], r = 8 + 5 * p.s;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fillStyle = laneColour(v); ctx.globalAlpha = i === S.sel ? 1 : 0.86; ctx.fill(); ctx.globalAlpha = 1;
    if (i === S.sel) { ctx.strokeStyle = '#e9f2f6'; ctx.lineWidth = 2; ctx.stroke(); }
    const tx = (s) => Math.max(ctx.measureText(s).width / 2 + 4, Math.min(w - ctx.measureText(s).width / 2 - 4, p.x));
    ctx.fillStyle = '#e9f2f6'; ctx.fillText(CUBE.compass(i), p.x, p.y - r - 6);
    ctx.fillStyle = '#aebecb'; ctx.fillText(v.name, tx(v.name), p.y + r + 14);
  });
  if (S.depth === 2) {
    const p = S.pts[S.sel], k = size * 0.36;
    for (const [a, b] of CUBE.EDGES) { const q = (i) => { const r = CUBE.project(CUBE.rotate(CUBE.vertex(i).map((x) => x * 0.5), S.yaw + 0.5, S.pitch), k, 5); return { x: p.x + r.x, y: p.y + r.y }; }; ctx.strokeStyle = 'rgba(73,232,200,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(q(a).x, q(a).y); ctx.lineTo(q(b).x, q(b).y); ctx.stroke(); }
  }
}
function cubeText() {
  const v = DATA.cube.vertices[S.sel], i = S.sel, wires = DATA.cube.wires.filter(([a, b]) => a === i || b === i).map(([a, b, k]) => `${k} ${a === i ? 'to' : 'from'} ${DATA.cube.vertices[a === i ? b : a].name}`);
  const lane = v.kind === 'femto' ? ` Round five, on fresh test items: this femto ${v.lane.femto}%, the frontier model ${v.lane.frontier}%, the full-size teacher ${v.lane.teacher}%.` : ' Plain code, no model, and gated.';
  $('cubeOut').innerHTML = `<b>${CUBE.compass(i)} · ${esc(v.name)}</b>: ${esc(v.role)}.${lane} Wires: ${esc(wires.join('; '))}. Far corner through the centre: ${CUBE.compass(CUBE.opposite(i))} (${esc(DATA.cube.vertices[CUBE.opposite(i)].name)}).${S.depth === 2 ? ` Every corner is itself a cube, so two levels down there are ${CUBE.nodes(2)} corner nodes; the inner cube here is drawn, not built.` : ''}`;
}
function cubeLoop() {
  if (S.spin && !S.drag) S.yaw += 0.006;
  drawCube();
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(cubeLoop);
}
function wireCube() {
  const cv = $('cubeCanvas');
  cubeText();
  if (!cv || !cv.getBoundingClientRect || typeof requestAnimationFrame !== 'function') return;
  cv.addEventListener('pointerdown', (e) => { S.drag = { x: e.clientX, y: e.clientY, moved: false }; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!S.drag) return; const dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) S.drag.moved = true; S.yaw += dx * 0.01; S.pitch = Math.max(-1.4, Math.min(1.4, S.pitch + dy * 0.01)); S.drag.x = e.clientX; S.drag.y = e.clientY; });
  cv.addEventListener('pointerup', (e) => {
    const moved = S.drag && S.drag.moved; S.drag = null;
    if (moved) return;
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let best = -1, d = 28; S.pts.forEach((p, i) => { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = i; } });
    if (best >= 0) { S.sel = best; cubeText(); }
  });
  cubeLoop();
}

// ---------------------------------------------------------------- how it works: one real line of the tongue, traced
function cellSvg(v) {
  const rows = DOTS.dotRows(v);
  return `<svg class="cellsvg" viewBox="0 0 26 36" role="img" aria-label="cell number ${v}, ${DOTS.lit(v)} of six dots lit">${rows.map((r, ri) => r.map((on, ci) => `<circle cx="${8 + ci * 10}" cy="${7 + ri * 11}" r="3.6" ${on ? 'fill="#49e8c8"' : 'fill="none" stroke="#6f8698"'}/>`).join('')).join('')}</svg>`;
}
const pill = (k, v, ok) => `<span class="pill${ok === false ? ' bad' : ''}"><i>${esc(k)}</i> ${v === null ? '<s>nothing</s>' : esc(v)}</span>`;
function traceHtml() {
  const t = DATA.trace, r = t.rounds.find((x) => x.round === S.trace.round) || t.rounds[0], table = S.trace.table ? { signs: t.signs, ligatures: t.ligatures } : {};
  const read = DOTS.decode(r.code, table), m = t.meaning, ok = DOTS.DIMS.every((d) => read[d] === m[d]);
  const cells = Array.from(r.code).map((g) => (g === '\n' ? '<span class="br"></span>' : `<span class="cell">${cellSvg(DOTS.cellValue(g))}<b>${esc(g)}</b><i>cell ${DOTS.cellValue(g)}</i></span>`)).join('');
  const eb = DOTS.utf8Bytes(t.english), cb = DOTS.utf8Bytes(r.code);
  return `<ol class="trace">`
    + `<li><h5>1 · English</h5><p class="big">${esc(t.english)}</p></li>`
    + `<li><h5>2 · Cells, ${r.nested ? 'ring and gold joined' : 'one for each'}</h5><div class="cells">${cells}</div><p class="dim">${eb} bytes of English, ${cb} of cells: ${(eb / cb).toFixed(2)} times shorter.</p></li>`
    + `<li><h5>3 · Read back ${S.trace.table ? 'with' : 'without'} the table</h5><div>${DOTS.DIMS.map((d) => pill(d, read[d], read[d] === m[d])).join('')}</div><p class="${ok ? 'pass' : 'fail'}">${ok ? 'All four come back exactly, by code.' : 'Nothing can be read: the meaning lives in the table.'}</p></li>`
    + `</ol>`;
}
function traceRender() { $('traceOut').innerHTML = traceHtml(); $('traceTable').textContent = S.trace.table ? 'Take the table away' : 'Give the table back'; }

// ---------------------------------------------------------------- the mind-law, as toys (design demos, not shipped claims)
const GEP_TASKS = {
  commit: { label: 'a commit message', out: { 'femto-commit': [0.62, 0.2, 0.1, 0.08], 'femto-scaffold': [0.3, 0.28, 0.22, 0.2], 'femto-config': [0.26, 0.25, 0.25, 0.24] } },
  brief: { label: 'a project brief', out: { 'femto-commit': [0.34, 0.3, 0.2, 0.16], 'femto-scaffold': [0.84, 0.08, 0.05, 0.03], 'femto-config': [0.28, 0.26, 0.24, 0.22] } },
  config: { label: 'a configuration file', out: { 'femto-commit': [0.3, 0.3, 0.2, 0.2], 'femto-scaffold': [0.33, 0.27, 0.22, 0.18], 'femto-config': [0.93, 0.04, 0.02, 0.01] } },
};
function gepRender() {
  const task = GEP_TASKS[$('gepTask').value] || GEP_TASKS.commit, grad = Number($('gepGrad').value) || 0;
  const outs = Object.entries(task.out).map(([id, probs]) => ({ id, probs })), r = GEP.route(outs);
  const bars = outs.map((o) => { const h = GEP.entropy(o.probs); return `<div class="bar${o.id === r.id ? ' on' : ''}"><span>${esc(o.id)}</span><i style="width:${Math.round((h / 2) * 100)}%"></i><b>${h.toFixed(2)} bits</b></div>`; }).join('');
  const dS = GEP.deltaS({ D: 1, C: 1, R: 1, E: 0.4, alpha: 0.5, beta: 0.3, gradS: grad }), step = GEP.act(1, grad, 0.5);
  $('gepOut').innerHTML = `<div class="bars">${bars}</div><p>Input: <b>${esc(task.label)}</b>. The most decided femto speaks: <b class="pass">${esc(r.id)}</b>${r.margin === null ? '' : `, ${r.margin.toFixed(2)} bits clearer than the next`}. Lower bar, more decided.</p>`
    + `<p>The gradient has gone from 1.0 to <b>${grad.toFixed(1)}</b>. The centre should <b class="${step === 'intervene' ? 'pend' : 'pass'}">${step === 'intervene' ? 'step in' : 'coast'}</b> (it steps in only when the gradient steepens by more than 0.5). Entropy step: <b>${dS.toFixed(3)}</b>.</p>`;
}
const MEMS = [
  { id: 'late delivery', tags: ['supplier', 'delay', 'refund'] }, { id: 'refund policy', tags: ['refund', 'policy', 'customer'] },
  { id: 'supplier contract', tags: ['supplier', 'contract', 'delay', 'refund'] }, { id: 'customer complaint', tags: ['customer', 'refund', 'delay'] },
  { id: 'staff rota', tags: ['staff', 'rota', 'holiday'] }, { id: 'holiday cover', tags: ['staff', 'holiday', 'policy'] },
];
const joinLine = (c, word) => `<li>${esc(c.a)} + ${esc(c.b)} <b>${c.score.toFixed(2)}</b> <span class="tag ${word === 'kept' ? 'cy' : word === 'forgotten' ? 'off' : 'gd'}">${word}</span></li>`;
function dreamRender() {
  const found = S.dreamt, w = S.woke;
  let html = '<p class="dim">Six example memories. Joins are scored by the share of tags two memories have in common.</p>';
  if (!found) html += '<p>Press <b>Dream tonight</b>: the bar for a join drops from 0.7 to 0.3 and loose joins are found.</p>';
  else if (!w) html += `<p>${found.length} joins dreamed. Each is <b class="pend">inert</b>: it cannot act yet.</p><ul>${found.map((c) => joinLine(c, 'inert')).join('')}</ul>`;
  else html += `<p>Waking review, bar back at 0.7: <b>${w.kept.length} kept</b>, ${w.flagged.length} flagged for a person, ${w.forgotten.length} forgotten.</p><ul>${w.kept.map((c) => joinLine(c, 'kept')).join('')}${w.flagged.map((c) => joinLine(c, 'flagged')).join('')}${w.forgotten.map((c) => joinLine(c, 'forgotten')).join('')}</ul>`;
  $('dreamOut').innerHTML = html;
}
function ethicsRender() {
  const pos = Number($('ethPos').value), harm = Number($('ethHarm').value), toa = $('ethToa').checked, known = $('ethKnown').checked;
  const parts = { observed: 0.1, sensitive: 0.1, stable: 0.1, persistent: 0.1, irreversible: harm, unknown: known ? 0.1 : undefined };
  const c = { positive: pos, parts, toa: { truth: toa, openness: toa, accountability: toa } };
  const d = ETHICS.dispatch(c, ['femto-commit', 'femto-scaffold', 'femto-config']), why = { PASS: 'all three tests hold, no part of the harm map is severe, and the good evidence is strong enough.', BLOCK: toa ? 'the worst part of the harm map is severe. The good evidence cannot buy it off.' : 'truth, openness and accountability are a hard gate, and one is not met.', PENDING: known ? 'the good evidence is not strong enough yet.' : 'one part of the harm map is not known, and "I do not know" is a real answer.' };
  $('ethOut').innerHTML = `<p>Verdict: <b class="${d.verdict === 'PASS' ? 'pass' : d.verdict === 'BLOCK' ? 'fail' : 'pend'}">${d.verdict}</b>. ${esc(why[d.verdict])}</p><p>Organs that fired: <b>${d.fired.length ? esc(d.fired.join(', ')) : 'none'}</b>. The check ran first and there is no way round it in this code.</p>`;
}

// ---------------------------------------------------------------- proof: judge it again, try to cheat, ask it, cost it
function rejudge() {
  const t0 = typeof performance === 'object' ? performance.now() : 0, again = EXPERIMENTS.runAll({ status: DATA.status, trace: DATA.trace, seal: DATA.run.seal });
  const same = SPINE.digest(again) === SPINE.digest(DATA.run), v = CLAIMS.verdicts(again), ms = typeof performance === 'object' ? Math.round(performance.now() - t0) : 0;
  $('rejudgeOut').innerHTML = `<span class="${same ? 'pass' : 'fail'}">${same ? 'The run you just made here is byte for byte the recorded one.' : 'The run made here DIFFERS from the recorded one.'}</span> Hash ${esc(SPINE.digest(again).slice(0, 16))}… in ${ms} ms, with ${n0(again.ethics.cases)} generated checks and ${n0(again.dream.cases)} generated nights.<br>${v.map((x) => `${x.id} ${x.pass === true ? 'pass' : x.pass === false ? 'FAIL' : 'pending'}`).join(' · ')}`;
}
function cheat() {
  const id = $('cheatOrgan').value, how = $('cheatHow').value, o = byId[id];
  const edited = organs.map((x) => (x.id !== id ? x : how === 'hide' ? { ...x, claims: { ...x.claims, failed: 0 } } : how === 'erase' ? { ...x, claims: { ...x.claims, passed: x.claims.passed + x.claims.failed, failed: 0 }, reds: [] } : { ...x, claims: { ...x.claims, passed: 3 }, receipts: [] }));
  const rules = ORGANS.problems(edited), now = SPINE.digest(edited), sealed = DATA.status.seal.digest;
  if (now === sealed) { $('cheatOut').innerHTML = `<p class="pend">That changes nothing: ${esc(o.name)} ${how === 'prove' ? 'is already' : 'has no failures to hide'}. Pick another organ or another lie.</p>`; return; }
  const caught = rules.length > 0 || now !== sealed;
  const after = edited.find((x) => x.id === id), st1 = ORGANS.statusOf(after), c1 = after.claims;
  $('cheatOut').innerHTML = `<p>You edited <b>${esc(o.name)}</b>: it now claims ${c1.passed} passed and ${c1.failed} failed, and reads <b class="${st1 === 'red' || st1 === 'mixed' ? 'fail' : 'pass'}">${esc(st1)}</b> (it read <b>${esc(ORGANS.statusOf(o))}</b>).</p>`
    + `<p>The consistency rules: ${rules.length ? `<b class="fail">${rules.length} caught</b> (${esc(rules.map((r) => r.rule).join(', '))}).` : '<b class="pend">none caught</b>: the edit is consistent with itself.'}</p>`
    + `<p>The sealed hash: <b class="${now === sealed ? 'pass' : 'fail'}">${now === sealed ? 'matches' : 'does not match'}</b> (${esc(now.slice(0, 10))}… against ${esc(sealed.slice(0, 10))}…).</p>`
    + `<p class="${caught ? 'pass' : 'fail'}"><b>${caught ? 'REFUSED.' : 'GOT THROUGH.'}</b> ${caught && !rules.length ? 'The rules cannot see a lie that agrees with itself. The sealed hash can: it was fixed before you edited.' : caught ? 'Two walls, and both held.' : ''}</p>`;
}
function ask() {
  const q = $('askQ').value, hits = ORGANS.find(organs, q);
  $('askOut').innerHTML = hits.length ? hits.map((h) => { const o = byId[h.id], st = ORGANS.statusOf(o); return `<p><b>${esc(o.name)}</b> · ${esc(STATUS_WORD[st])}${o.reds.length ? ` · ${o.reds.length} kept failure${o.reds.length > 1 ? 's' : ''}: ${esc(o.reds.map((r) => `${r.id} ${r.short}`).join('; '))}` : ''}. ${esc(o.line)} <a class="src" href="#o-${esc(o.id)}">see its row</a></p>`; }).join('') : '<p class="dim">Nothing in the records matches. Try a word from an organ’s name: fold, tongue, witness, memory.</p>';
}
function costRender() {
  const v = (id) => Number($(id).value);
  const r = COST.annual({ seats: v('cSeats'), seatFee: v('cSeatFee'), cloudUnits: v('cCloud'), cloudPrice: v('cCloudPrice'), seatShare: v('cSeatShare') / 100, cloudShare: v('cCloudShare') / 100, hardware: v('cHardware'), years: v('cYears'), hours: v('cHours'), hourRate: v('cHourRate') });
  $('costOut').innerHTML = `<p class="dim">Worked from the numbers typed above. The starting numbers are examples, not a quote.</p><div class="two"><div class="box"><h4>You pay now, a year</h4><p class="big">${n0(r.nowYear)}</p></div><div class="box"><h4>With the share moved, a year</h4><p class="big">${n0(r.withYear)}</p></div></div>`
    + `<p>Difference over a year: <b class="${r.savingYear >= 0 ? 'pass' : 'fail'}">${r.savingYear >= 0 ? 'saves ' : 'costs '}${n0(Math.abs(r.savingYear))}</b> (${Math.abs(r.savingShare * 100).toFixed(0)}% of what you pay now). ${r.paybackMonths === null ? 'The machines do not pay back at these numbers.' : `The machines pay back in ${r.paybackMonths.toFixed(1)} months.`} ${r.shareNeeded === null ? '' : `The saving reaches zero when ${(r.shareNeeded * 100).toFixed(0)}% of today’s spend has moved.`}</p>`;
}

// ---------------------------------------------------------------- start
const ready = (async () => {
  render(); traceRender(); gepRender(); dreamRender(); ethicsRender(); costRender();
  $('rejudgeOut').innerHTML = 'Press the button: this tab will make the whole run again and compare it with the recorded one.';
  $('cheatOut').innerHTML = 'Pick an organ and a way to lie about it.';
  $('askOut').innerHTML = 'Type a question in plain words.';
  $('saveResult').addEventListener('click', saveResult);
  $('rejudge').addEventListener('click', rejudge);
  $('cheat').addEventListener('click', cheat);
  $('askGo').addEventListener('click', ask);
  $('traceR1').addEventListener('click', () => { S.trace.round = 1; traceRender(); });
  $('traceR3').addEventListener('click', () => { S.trace.round = 3; traceRender(); });
  $('traceTable').addEventListener('click', () => { S.trace.table = !S.trace.table; traceRender(); });
  $('dreamGo').addEventListener('click', () => { S.dreamt = DREAM.dream(MEMS); S.woke = null; dreamRender(); });
  $('dreamWake').addEventListener('click', () => { if (!S.dreamt) S.dreamt = DREAM.dream(MEMS); S.woke = DREAM.wake(S.dreamt); dreamRender(); });
  $('dreamAct').addEventListener('click', () => {
    const c = S.woke ? S.woke.kept[0] : S.dreamt ? S.dreamt[0] : null;
    $('dreamActOut').innerHTML = !c ? 'There is nothing dreamed yet to act on.' : DREAM.canAct(c) ? `<span class="pass">Acted on “${esc(c.a)} + ${esc(c.b)}”: the waking review kept it.</span>` : `<span class="fail">Refused: “${esc(c.a)} + ${esc(c.b)}” is inert until the waking review keeps it.</span>`;
  });
  $('cubeSpin').addEventListener('click', () => { S.spin = !S.spin; $('cubeSpin').textContent = S.spin ? 'Stop turning' : 'Turn it'; });
  $('cubeDive').addEventListener('click', () => { S.depth = S.depth === 1 ? 2 : 1; $('cubeDive').textContent = S.depth === 2 ? 'Back out' : 'Dive into this corner'; cubeText(); });
  for (const id of ['gepTask', 'gepGrad']) $(id).addEventListener('input', gepRender);
  for (const id of ['ethPos', 'ethHarm', 'ethToa', 'ethKnown']) $(id).addEventListener('input', ethicsRender);
  for (const id of ['cSeats', 'cSeatFee', 'cCloud', 'cCloudPrice', 'cSeatShare', 'cCloudShare', 'cHardware', 'cYears', 'cHours', 'cHourRate']) $(id).addEventListener('input', costRender);
  $('askQ').addEventListener('keydown', (e) => { if (e.key === 'Enter') ask(); });
  wireCube();
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { S.crystal.setFaces(faces()); S.crystal.onHover((i) => { const t = faceText(i); if (t) $('facet').innerHTML = t; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
  if (typeof navigator === 'object' && navigator.serviceWorker && typeof location === 'object' && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
window.__build = { ready, S, render, rejudge, cheat, ask };

// save what is on the glass, as it stands: every answer, and what the visitor typed
function saveResult() {
  const lines = [document.title, location.href.split('#')[0], new Date().toISOString(), ''];
  for (const g of document.querySelectorAll('.glass')) {
    lines.push(g.innerText.trim());
    for (const el of g.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=password]),select,textarea')) if (el.value) lines.push((el.getAttribute('aria-label') || (el.labels && el.labels[0] && el.labels[0].innerText.split('\n')[0].trim()) || el.id) + ': ' + el.value);
    lines.push('', '---', '');
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain' }));
  a.download = 'let-there-be-light-result.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
