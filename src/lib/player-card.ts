// 선수 공유 카드(1080×1350) SVG. DOM 없이 문자열만 만든다. 선수 페이지의 "카드 저장·공유"를 누를 때만 불러온다(player-card-make.ts).
// 2026-11-29 사용자 채택안(_workspace/handoff/community-ideation/share 안 A). 공유 이미지라 design.md의 색·글꼴 밖 예외.
import { silhouette } from './silhouette';
import { teamColor, darken } from './teams';

/** 카드 아래 오른쪽 문구(2026-11-29 사용자 확정). '올해'는 아래 시즌 카드에만, 지난 시즌 카드는 연도로 */
const THIS_YEAR = '2026';
export const cardCta = (season: string) => `${season === THIS_YEAR ? '올해' : `${season}년`} 이 선수, 이 정도였어`;

export type CardData = {
  id: string; name: string; kind: 'b' | 'p'; team: string; no: string | null; pos: string;
  height: number | null; weight: number | null; left: boolean;
  season: string; grade: string; type: string; war: number | null;
  vals: [string, number, string][]; // [지표, 백분위, 실제 값]
};
type TextOpt = { f?: string; w?: number; c?: string; a?: string; i?: boolean; ls?: number; len?: number; x?: string };

// 등급 → 테두리 재질
type Foil = { s: string[]; hi: string; ink: string };
const FOIL: Record<string, Foil> = {
  holo: { s: ['#ff8ad8', '#ffe27a', '#8dffc4', '#7fd4ff', '#c79bff', '#ff8ad8'], hi: '#ffffff', ink: '#141225' },
  gold: { s: ['#8a6420', '#f8e19a', '#b98a2e', '#fff4c4', '#a87a22', '#f3d681'], hi: '#ffe9a6', ink: '#2a1c02' },
  silver: { s: ['#68717f', '#eef2f8', '#8d97a6', '#ffffff', '#7b8594', '#d8dee8'], hi: '#e6ecf5', ink: '#151b26' },
  bronze: { s: ['#6b3f22', '#e8b48a', '#94592f', '#f6d0ae', '#7d4a28', '#d29a70'], hi: '#f0c2a0', ink: '#24120a' },
};
const foilOf = (g: string) => (g.startsWith('S') ? FOIL.holo : g.startsWith('A') ? FOIL.gold : g.startsWith('B') ? FOIL.silver : FOIL.bronze);

export function cardSVG(p: CardData): string {
  const { season, grade: g } = p;
  const F = foilOf(g);
  const { c, c2 } = teamColor(p.team);
  const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]!);
  const KR = `'IBM Plex Sans KR', sans-serif`, NUM = `'Barlow Condensed', sans-serif`, BIG = `'Black Han Sans', 'IBM Plex Sans KR', sans-serif`;
  const t = (x: number, y: number, s: unknown, size: number, o: TextOpt = {}) =>
    `<text x="${x}" y="${y}" font-family="${o.f || KR}" font-size="${size}" font-weight="${o.w || 700}" fill="${o.c || '#fff'}" text-anchor="${o.a || 'start'}"${o.i ? ' font-style="italic"' : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.len ? ` textLength="${o.len}" lengthAdjust="spacingAndGlyphs"` : ''}${o.x || ''}>${esc(s)}</text>`;
  // 모서리를 깎은 카드 외곽
  const cut = (x: number, y: number, w: number, hh: number, k: number) => `M${x + k} ${y}H${x + w - k}L${x + w} ${y + k}V${y + hh - k}L${x + w - k} ${y + hh}H${x + k}L${x} ${y + hh - k}V${y + k}Z`;
  const stops = F.s.map((col, i) => `<stop offset="${i / (F.s.length - 1)}" stop-color="${col}"/>`).join('');

  // 뒤 햇살
  const rays = Array.from({ length: 30 }, (_, i) => {
    const a = (i * Math.PI * 2) / 30, b = a + Math.PI / 42, R = 1100;
    return `M540 440L${540 + R * Math.cos(a)} ${440 + R * Math.sin(a)}L${540 + R * Math.cos(b)} ${440 + R * Math.sin(b)}Z`;
  }).join('');
  // 반짝임(선수 id로 고정 배치, 등급이 높을수록 많이)
  let seed = Number(p.id) || 7;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const nStar = F === FOIL.holo ? 26 : F === FOIL.gold ? 14 : F === FOIL.silver ? 9 : 4;
  const star = (x: number, y: number, r: number) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${F.hi}" opacity="${(0.45 + rnd() * 0.5).toFixed(2)}"/>`;
  const stars = Array.from({ length: nStar }, (_, i) => star(Math.round(i % 2 ? 90 + rnd() * 230 : 760 + rnd() * 230), Math.round(270 + rnd() * 450), Math.round(7 + rnd() * 17))).join('');

  const sil = (fill: string, x: number, y: number, op = 1) =>
    silhouette({ pitcher: p.kind === 'p', height: p.height ?? undefined, weight: p.weight ?? undefined, flip: p.left, no: fill === '#fff' ? p.no ?? '' : '', numColor: c, fill })
      .replace('<svg class="sil"', `<svg x="${x}" y="${y}" width="660" height="644" opacity="${op}"`);

  // 대표 능력: 백분위가 가장 높은 축
  const best = [...p.vals].filter((v) => v[2] !== '-').sort((a, b) => b[1] - a[1])[0];
  const rankText = (q: number) => (q > 60 ? `상위 ${Math.max(1, 100 - q)}%` : null);

  // 6칸: 지표 이름 작게 + 실제 값 크게. 백분위는 숫자 없이 70 이상 칸만 재질색으로 강조
  const cells = p.vals.map(([lab, q, raw], i) => {
    const x = 76 + (i % 3) * 313, y = 944 + Math.floor(i / 3) * 134;
    const hot = q >= 70 && raw !== '-';
    return `<rect x="${x}" y="${y}" width="302" height="122" rx="10" fill="${hot ? 'url(#foil)' : '#ffffff'}" fill-opacity="${hot ? 1 : 0.07}"/>`
      + t(x + 151, y + 37, lab, 28, { a: 'middle', c: hot ? F.ink : '#c8d0de' })
      + t(x + 151, y + 108, raw, 76, { f: NUM, w: 800, i: true, a: 'middle', c: hot ? F.ink : '#fff' });
  }).join('');

  const nameLen = [...p.name].length;
  const nameSize = nameLen <= 4 ? 168 : 132;
  const nameW = nameLen > 4 ? 590 : undefined;
  const rank = best && rankText(best[1]);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
<style>text{font-variant-numeric:tabular-nums}</style>
<defs>
 <linearGradient id="foil" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1080" y2="1350">${stops}</linearGradient>
 <linearGradient id="foil2" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient>
 <linearGradient id="art" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${darken(c, 0.6)}"/></linearGradient>
 <radialGradient id="glow" cx="540" cy="440" r="480" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${F.hi}" stop-opacity=".55"/><stop offset=".45" stop-color="${c2}" stop-opacity=".35"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></radialGradient>
 <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0f19" stop-opacity="0"/><stop offset="1" stop-color="#0b0f19"/></linearGradient>
 <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset=".30" stop-color="#fff" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity=".14"/><stop offset=".47" stop-color="#fff" stop-opacity="0"/><stop offset=".52" stop-color="#fff" stop-opacity=".09"/><stop offset=".58" stop-color="#fff" stop-opacity="0"/></linearGradient>
 <clipPath id="in"><path d="${cut(52, 48, 976, 1176, 34)}"/></clipPath>
</defs>
<rect width="1080" height="1350" fill="#05070c"/>
<path d="${cut(20, 16, 1040, 1240, 58)}" fill="url(#foil)"/>
<path d="${cut(38, 34, 1004, 1204, 46)}" fill="#0b0f19"/>
<path d="${cut(44, 40, 992, 1192, 40)}" fill="url(#foil)"/>
<g clip-path="url(#in)">
 <rect x="52" y="48" width="976" height="1176" fill="#0b0f19"/>
 <rect x="52" y="48" width="976" height="760" fill="url(#art)"/>
 <svg x="52" y="48" width="976" height="760" viewBox="52 48 976 760" overflow="hidden"><path d="${rays}" fill="#fff" opacity=".055"/></svg>
 <rect x="52" y="48" width="976" height="760" fill="url(#glow)"/>
 ${p.no ? t(540, 660, p.no, 620, { f: NUM, w: 800, i: true, a: 'middle', c: 'none', x: ` stroke="${F.hi}" stroke-width="5" opacity=".38"` }) : ''}
 ${sil(c2, 236, 76, 0.95)}
 ${sil('#fff', 210, 66)}
 ${stars}
 <rect x="52" y="640" width="976" height="169" fill="url(#fade)"/>
 <rect x="52" y="48" width="976" height="760" fill="url(#sheen)"/>
</g>

<!-- 등급 문장 -->
<path d="M72 48H292V250L182 312L72 250Z" fill="url(#foil2)"/>
<path d="M84 48H280V243L182 298L84 243Z" fill="#0b0f19"/>
${t(182, 200, g, 158, { f: NUM, w: 800, i: true, a: 'middle', c: 'url(#foil2)', ...(g.length > 1 ? { len: 160 } : {}) })}
${t(182, 250, `${season} 등급`, 30, { a: 'middle', c: '#fff' })}

${t(992, 122, p.team, 60, { f: BIG, w: 400, a: 'end' })}
${t(992, 172, `${p.no ? `#${p.no} · ` : ''}${p.pos}`, 34, { a: 'end' })}

<!-- 이름 -->
${t(76, 744, p.type, 50, { c: F.hi, ...([...p.type].length > 13 ? { len: 590 } : {}) })}
${t(70, 898, p.name, nameSize, { f: BIG, w: 400, ...(nameW ? { len: nameW } : {}), x: ' paint-order="stroke" stroke="#0b0f19" stroke-width="10" stroke-linejoin="round"' })}
${rank ? `<path d="${cut(696, 736, 312, 176, 22)}" fill="url(#foil2)"/>`
    + t(852, 784, `${best[0]} ${best[2]}`, 30, { a: 'middle', c: F.ink, ...(`${best[0]} ${best[2]}`.length > 11 ? { len: 270 } : {}) })
    + t(852, 884, rank, 82, { f: BIG, w: 400, a: 'middle', c: F.ink, len: 270 })
    : t(1004, 870, `WAR ${p.war?.toFixed(2) ?? '-'}`, 72, { f: NUM, a: 'end' })}
<rect x="76" y="924" width="928" height="4" fill="url(#foil)"/>
${cells}

<!-- 바닥 -->
${t(30, 1316, '봄데연구소', 46, { f: BIG, w: 400 })}
${t(272, 1314, 'bomdelab.com', 38, { f: NUM, c: F.hi })}
${t(1050, 1314, cardCta(season), 38, { a: 'end' })}
</svg>`;
}
