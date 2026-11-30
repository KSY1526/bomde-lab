// 투수 '공이 어떻게 휘나' 그림의 자리 계산과 구종 계열(2026-11-30 5차).
// situ.ts(그리기)와 scripts/check_move_labels.mjs(전 투수 겹침 검사)가 같이 쓴다. 다른 파일을 import하지 않는다(노드에서 바로 읽게).

// 구종 계열(사용자 분류): 직구 계열 · 오프스피드 · 브레이킹볼. 데이터의 구종 이름 전부(scripts/export_players.py pitch_arsenal)
export type Fam = 'fast' | 'off' | 'brk' | 'etc';
const FAM: Record<string, Fam> = {
  포심: 'fast', 투심: 'fast', 싱커: 'fast', 커터: 'fast',
  체인지업: 'off', 포크: 'off', 스플리터: 'off', 너클볼: 'off',
  슬라이더: 'brk', 스위퍼: 'brk', 커브: 'brk', 너클커브: 'brk', 슬러브: 'brk',
};
export const famOf = (t: string): Fam => FAM[t] ?? 'etc';
export const FAM_LABEL: [Fam, string][] = [['fast', '직구 계열'], ['off', '오프스피드'], ['brk', '브레이킹볼']];
// 구종 이름이 빈 줄(분류 안 된 공)
export const pitchName = (t: string) => t || '기타';

export const W = 320, H = 320, M = 30, K = 2.4;
const R_DOT = 7, R_LG = 6.5, GAP = 3, FS = 12;

type Box = { x0: number; y0: number; x1: number; y1: number };
type Seg = { x0: number; y0: number; x1: number; y1: number; w: number };
export type Dot = { t: string; x: number; y: number; fam: Fam };
export type Lg = { x: number; y: number };
export type Label = { t: string; x: number; y: number; anchor: 'start' | 'middle' | 'end'; box: Box; lead?: [number, number, number, number] };
export type MoveLayout = { dots: Dot[]; lgs: Lg[]; arrows: Seg[]; labels: Label[]; statics: Box[] };

// 글자 폭 어림(IBM Plex Sans KR 12px 600): 한글 1em, 그 밖 0.6em
export const textW = (s: string) => [...s].reduce((a, c) => a + (/[가-힣]/.test(c) ? FS : FS * 0.6), 0);
const boxAt = (x: number, base: number, w: number, anchor: Label['anchor']): Box => {
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return { x0, y0: base - 10.5, x1: x0 + w, y1: base + 2.5 };
};
const inflate = (b: Box, p: number): Box => ({ x0: b.x0 - p, y0: b.y0 - p, x1: b.x1 + p, y1: b.y1 + p });
const boxBox = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const boxCirc = (b: Box, cx: number, cy: number, r: number) => {
  const dx = cx - Math.max(b.x0, Math.min(cx, b.x1)), dy = cy - Math.max(b.y0, Math.min(cy, b.y1));
  return dx * dx + dy * dy < r * r;
};
// 선분과 상자(선 두께만큼 상자를 키워 Liang-Barsky)
const boxSeg = (b0: Box, s: Seg) => {
  const b = inflate(b0, s.w / 2);
  let t0 = 0, t1 = 1;
  const dx = s.x1 - s.x0, dy = s.y1 - s.y0;
  for (const [p, q] of [[-dx, s.x0 - b.x0], [dx, b.x1 - s.x0], [-dy, s.y0 - b.y0], [dy, b.y1 - s.y0]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
};
const segSeg = (a: Seg, b: Seg) => {
  const o = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
  return o(a.x0, a.y0, a.x1, a.y1, b.x0, b.y0) !== o(a.x0, a.y0, a.x1, a.y1, b.x1, b.y1) && o(b.x0, b.y0, b.x1, b.y1, a.x0, a.y0) !== o(b.x0, b.y0, b.x1, b.y1, a.x1, a.y1);
};

// 그림에 늘 있는 글자(눈금·축 설명). situ.ts move()가 같은 자리에 그린다
export function staticTexts(armLeft: boolean): { t: string; x: number; y: number; anchor: Label['anchor']; cls: string }[] {
  const [a, b] = armLeft ? ['← 던지는 팔 쪽', '반대쪽 →'] : ['← 반대쪽', '던지는 팔 쪽 →'];
  return [
    { t: '40cm', x: W / 2 + 3, y: H / 2 - 40 * K - 3, anchor: 'start', cls: 'tk' },
    { t: '덜 떨어짐(위로 솟음)', x: W / 2, y: M - 10, anchor: 'middle', cls: 'tk' },
    { t: '더 떨어짐', x: W / 2, y: H - M + 20, anchor: 'middle', cls: 'tk' },
    { t: a, x: M, y: H - M + 20, anchor: 'start', cls: armLeft ? 'tk arml' : 'tk' },
    { t: b, x: W - M, y: H - M + 20, anchor: 'end', cls: armLeft ? 'tk' : 'tk arml' },
  ];
}

// 캡처 출처 표식(2026-11-30): 오른쪽 위 모서리. 위 가운데 축 글자보다 위·오른쪽이고, 이름표가 피해 가도록 statics에 넣는다
export const WM = { t: 'bomdelab.com', x: W - 3, y: 12, fs: 11 };

type Ars = [string, number, ...unknown[]][];
export function layoutMove(ars: Ars, lgm: Record<string, [number, number]>, throws: 'L' | 'R'): MoveLayout {
  const sx = (x: number) => W / 2 + x * K, sy = (y: number) => H / 2 - y * K;
  const statics = staticTexts(throws === 'R').map((s) => boxAt(s.x, s.y, textW(s.t) * (11 / FS), s.anchor));
  statics.push(boxAt(WM.x, WM.y, textW(WM.t) * (WM.fs / FS), 'end'));
  const dots: Dot[] = [], lgs: Lg[] = [], arrows: Seg[] = [];
  for (const r of ars) {
    const t = r[0], hm = r[4] as number | null, vm = r[5] as number | null;
    if (hm == null || vm == null) continue;
    const x = Math.max(M, Math.min(W - M, sx(hm))), y = Math.max(M, Math.min(H - M, sy(vm))), L = lgm[t];
    dots.push({ t, x, y, fam: famOf(t) });
    if (L) {
      const lx = sx(L[0]), ly = sy(L[1]);
      lgs.push({ x: lx, y: ly });
      if (Math.hypot(x - lx, y - ly) > 9) arrows.push({ x0: lx, y0: ly, x1: x, y1: y, w: 6 });
    }
  }
  // 이름표 후보: 점 둘레 8방향(가까이) → 더 멀리 + 지시선. 겹침이 없으면서 가까운 자리를 고른다
  type Cand = { lab: Label; cost: number };
  const cands = (d: Dot): Cand[] => {
    const name = pitchName(d.t), w = textW(name), out: Cand[] = [];
    const rr = R_DOT + GAP, dg = (rr + 2) * 0.707;
    const near: [number, number, Label['anchor'], number][] = [
      [d.x + rr, d.y + 4, 'start', 0], [d.x - rr, d.y + 4, 'end', 0],
      [d.x, d.y - rr - 2.5, 'middle', 1], [d.x, d.y + rr + 10.5, 'middle', 1],
      [d.x + dg, d.y - dg - 2.5, 'start', 2], [d.x - dg, d.y - dg - 2.5, 'end', 2],
      [d.x + dg, d.y + dg + 10.5, 'start', 2], [d.x - dg, d.y + dg + 10.5, 'end', 2],
    ];
    for (const [x, b, a, c] of near) out.push({ lab: { t: name, x, y: b, anchor: a, box: boxAt(x, b, w, a) }, cost: c });
    for (const dist of [16, 26, 38, 52, 68, 86]) {
      for (let k = 0; k < 24; k++) {
        const ang = (k / 24) * Math.PI * 2, cx = Math.cos(ang), cy = Math.sin(ang);
        const bx = d.x + cx * (dist + w / 2), by = d.y + cy * (dist + 6.5);
        const box = { x0: bx - w / 2, y0: by - 6.5, x1: bx + w / 2, y1: by + 6.5 };
        // 지시선: 점 가장자리 → 상자에서 가장 가까운 점
        const px = Math.max(box.x0, Math.min(d.x, box.x1)), py = Math.max(box.y0, Math.min(d.y, box.y1));
        const len = Math.hypot(px - d.x, py - d.y) || 1;
        const lead: Label['lead'] = [d.x + ((px - d.x) / len) * (R_DOT + 1), d.y + ((py - d.y) / len) * (R_DOT + 1), px, py];
        out.push({ lab: { t: name, x: bx, y: by + 4, anchor: 'middle', box, lead }, cost: 10 + dist / 4 });
      }
    }
    return out;
  };
  const leadSeg = (l: Label): Seg | null => (l.lead ? { x0: l.lead[0], y0: l.lead[1], x1: l.lead[2], y1: l.lead[3], w: 1.5 } : null);
  // 한 이름표가 다른 것들과 부딪치는 수(자기 점 제외)
  const hits = (lab: Label, own: number, placed: (Label | null)[]) => {
    const b = inflate(lab.box, 1.5);
    let n = 0;
    if (b.x0 < 1 || b.y0 < 1 || b.x1 > W - 1 || b.y1 > H - 1) n++;
    dots.forEach((d, i) => { if (boxCirc(b, d.x, d.y, R_DOT + 1)) n++; });
    for (const g of lgs) if (boxCirc(b, g.x, g.y, R_LG)) n++;
    for (const s of arrows) if (boxSeg(b, s)) n++;
    for (const s of statics) if (boxBox(b, s)) n++;
    const ls = leadSeg(lab);
    placed.forEach((p, i) => {
      if (!p || i === own) return;
      if (boxBox(b, p.box)) n++;
      const ps = leadSeg(p);
      if (ps && boxSeg(lab.box, ps)) n++;
      if (ls && boxSeg(p.box, ls)) n++;
      if (ls && ps && segSeg(ls, ps)) n++;
    });
    if (ls) {
      dots.forEach((d, i) => { if (i !== own && boxSeg({ x0: d.x - R_DOT, y0: d.y - R_DOT, x1: d.x + R_DOT, y1: d.y + R_DOT }, ls)) n++; });
      for (const s of statics) if (boxSeg(s, ls)) n++;
    }
    return n;
  };
  const all = dots.map(cands);
  const placed: (Label | null)[] = dots.map(() => null);
  // 붐비는 점(가까운 점이 많은 점)부터
  const crowd = (i: number) => dots.filter((e, j) => j !== i && Math.hypot(e.x - dots[i].x, e.y - dots[i].y) < 60).length;
  const order = dots.map((_, i) => i).sort((a, b) => crowd(b) - crowd(a));
  const best = (i: number) => {
    let pick = all[i][0], score = Infinity;
    for (const c of all[i]) {
      const s = hits(c.lab, i, placed) * 1000 + c.cost;
      if (s < score) { score = s; pick = c; }
    }
    placed[i] = pick.lab;
    return score;
  };
  const run = (ord: number[]) => {
    placed.fill(null);
    for (const i of ord) best(i);
    // 겹침이 남으면 몇 바퀴 다시 고른다
    let bad = 0;
    for (let round = 0; round < 6; round++) {
      bad = 0;
      for (const i of ord) if (hits(placed[i]!, i, placed) > 0) { bad++; best(i); }
      if (!bad) break;
    }
    return ord.reduce((a, i) => a + hits(placed[i]!, i, placed), 0);
  };
  // 그래도 남으면 고르는 차례를 바꿔 다시(고정 씨앗이라 빌드마다 같은 결과)
  let left = run(order), seed = 7, keep = placed.slice(), tries = 0;
  while (left && tries++ < 40) {
    const ord = order.slice();
    for (let i = ord.length - 1; i > 0; i--) { seed = (seed * 16807) % 2147483647; const j = seed % (i + 1); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    const n = run(ord);
    if (n < left) { left = n; keep = placed.slice(); }
  }
  placed.splice(0, placed.length, ...keep);
  return { dots, lgs, arrows, labels: placed as Label[], statics };
}

// 검사: 이름표가 다른 글자·점·평균 표식·화살표·지시선과 겹친 수(scripts/check_move_labels.mjs)
export function countOverlaps(m: MoveLayout): number {
  let n = 0;
  const { dots, lgs, arrows, labels, statics } = m;
  const lead = (l: Label): Seg | null => (l.lead ? { x0: l.lead[0], y0: l.lead[1], x1: l.lead[2], y1: l.lead[3], w: 1.5 } : null);
  labels.forEach((l, i) => {
    const b = l.box;
    if (b.x0 < 0 || b.y0 < 0 || b.x1 > W || b.y1 > H) n++;
    dots.forEach((d) => { if (boxCirc(b, d.x, d.y, R_DOT)) n++; });
    for (const g of lgs) if (boxCirc(b, g.x, g.y, 5.75)) n++;
    for (const s of arrows) if (boxSeg(b, { ...s, w: 2 })) n++;
    for (const s of statics) if (boxBox(b, s)) n++;
    labels.forEach((o, j) => {
      if (j <= i) return;
      if (boxBox(b, o.box)) n++;
    });
    labels.forEach((o, j) => {
      const s = lead(o);
      if (j !== i && s && boxSeg(b, s)) n++;
    });
  });
  return n;
}
