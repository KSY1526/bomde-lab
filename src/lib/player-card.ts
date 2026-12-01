// 선수 공유 카드(1080×1350) SVG. DOM 없이 문자열만 만든다. 선수 페이지의 "카드 공유"를 누를 때만 불러온다(player-card-make.ts).
// 2026-11-29 사용자 채택안(_workspace/handoff/community-ideation/share 안 A). 공유 이미지라 design.md의 색·글꼴 밖 예외.
import { silhouette } from './silhouette';
import { teamColor, darken } from './teams';

/** 카드 아래 오른쪽 문구(2026-11-29 사용자 확정). '올해'는 아래 시즌 카드에만, 지난 시즌 카드는 연도로 */
export const cardCta = (season: string, name: string) => `${season} ${name}, 이 정도였어`; // '이 선수' 대신 이름(2026-11-30 사용자)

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
// 밝은 모드판(2026-11-30 사용자 채택: _workspace/handoff/card-light/안-A). 흰 바탕·남색 글자, 팀 색 외곽·상단 띠, 진한 홀로 등급, 옅은 홀로 대표 지표.
// 어두운 판(기본)은 그대로. 링크 미리보기 그림(og)은 늘 어두운 판.
const FOIL_LIGHT: Record<string, Foil> = {
  holo: { s: ['#963c79', '#80651e', '#25745d', '#286a97', '#705294', '#963c79'], hi: '#ffffff', ink: '#0f2a52' },
  gold: { s: ['#6e4c10', '#a87a22', '#7d5814', '#b98a2e', '#6e4c10', '#9a6f1c'], hi: '#ffffff', ink: '#0f2a52' },
  silver: { s: ['#4a5361', '#7b8594', '#56606e', '#8d97a6', '#4a5361', '#6c7684'], hi: '#ffffff', ink: '#0f2a52' },
  bronze: { s: ['#5a321a', '#94592f', '#6b3f22', '#a8683c', '#5a321a', '#7d4a28'], hi: '#ffffff', ink: '#0f2a52' },
};
const NAVY = '#0f2a52', LINE = '#202b3b';
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const onWhite = (h: string) => 1.05 / (lum(h) + 0.05); // 흰 바탕 대비
const mix = (h: string, k: number) => '#' + rgb(h).map((v) => Math.round(v * k + 255 * (1 - k)).toString(16).padStart(2, '0')).join(''); // 흰색에 k만큼
/** 밝은 판의 팀 색: 주색이 검정·남색처럼 거의 까마면(남색 실루엣과 안 갈림) 보조색. 흰 바탕 대비가 약하면(주황·노랑) 진하게 보정.
 *  edge = 외곽·띠(대비 3 이상), ink = 유형 글자·별(대비 6 이상) */
export function lightTeam(team: string): { edge: string; ink: string } {
  const { c, c2 } = teamColor(team);
  const base = lum(c) < 0.016 && lum(c2) > 0.03 && lum(c2) < 0.5 ? c2 : c;
  const deep = (min: number) => { let x = base, k = 0; while (onWhite(x) < min && k < 0.9) x = darken(base, (k += 0.04)); return x; };
  return { edge: deep(3.2), ink: deep(6) };
}
export type CardOpt = { light?: boolean; footer?: boolean };
const foilKey = (g: string) => (g.startsWith('S') ? 'holo' : g.startsWith('A') ? 'gold' : g.startsWith('B') ? 'silver' : 'bronze');

/** 공유 카드 그림. light = 밝은 모드판, footer = 맨 아래 줄(사이트 이름·주소·문구, 공유·저장 그림만. 홈 카드는 뺀다) */
export function cardSVG(p: CardData, opt: CardOpt = {}): string {
  const { season, grade: g } = p;
  const L = !!opt.light, foot = opt.footer !== false;
  const fk = foilKey(g), F = (L ? FOIL_LIGHT : FOIL)[fk];
  const { c, c2 } = teamColor(p.team);
  const lt = lightTeam(p.team);
  // 판마다 다른 색
  const th = L
    ? { bg: '#e9e7e1', panel: '#ffffff', text: NAVY, label: '#4d5969', hiTxt: lt.ink, star: lt.ink, numStroke: '#8c99aa' }
    : { bg: '#05070c', panel: '#0b0f19', text: '#fff', label: '#c8d0de', hiTxt: F.hi, star: F.hi, numStroke: F.hi };
  const H = foot ? 1350 : 1272; // 바닥 줄을 빼면 카드 외곽(1256) 아래만 남긴다
  const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]!);
  const KR = `'IBM Plex Sans KR', sans-serif`, NUM = `'Barlow Condensed', sans-serif`, BIG = `'Black Han Sans', 'IBM Plex Sans KR', sans-serif`;
  const t = (x: number, y: number, s: unknown, size: number, o: TextOpt = {}) =>
    `<text x="${x}" y="${y}" font-family="${o.f || KR}" font-size="${size}" font-weight="${o.w || 700}" fill="${o.c || th.text}" text-anchor="${o.a || 'start'}"${o.i ? ' font-style="italic"' : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.len ? ` textLength="${o.len}" lengthAdjust="spacingAndGlyphs"` : ''}${o.x || ''}>${esc(s)}</text>`;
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
  const nStar = fk === 'holo' ? 26 : fk === 'gold' ? 14 : fk === 'silver' ? 9 : 4;
  const star = (x: number, y: number, r: number) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${th.star}" opacity="${(0.45 + rnd() * 0.5).toFixed(2)}"/>`;
  const stars = Array.from({ length: nStar }, (_, i) => star(Math.round(i % 2 ? 90 + rnd() * 230 : 760 + rnd() * 230), Math.round(270 + rnd() * 450), Math.round(7 + rnd() * 17))).join('');

  const front = L ? NAVY : '#fff'; // 앞 실루엣(번호가 찍히는 쪽)
  const sil = (fill: string, x: number, y: number, op = 1) =>
    silhouette({ pitcher: p.kind === 'p', height: p.height ?? undefined, weight: p.weight ?? undefined, flip: p.left, no: fill === front ? p.no ?? '' : '', numColor: L ? '#ffffff' : c, fill })
      .replace('<svg class="sil"', `<svg x="${x}" y="${y}" width="660" height="644" opacity="${op}"`);

  // 대표 능력: 백분위가 가장 높은 축
  const best = [...p.vals].filter((v) => v[2] !== '-').sort((a, b) => b[1] - a[1])[0];
  const rankText = (q: number) => (q > 60 ? `상위 ${Math.max(1, 100 - q)}%` : null);

  // 6칸: 지표 이름 작게 + 실제 값 크게. 백분위는 숫자 없이 70 이상 칸만 재질색으로 강조
  const cells = p.vals.map(([lab, q, raw], i) => {
    const x = 76 + (i % 3) * 313, y = 944 + Math.floor(i / 3) * 134;
    const hot = q >= 70 && raw !== '-';
    const box = L
      ? `<rect x="${x}" y="${y}" width="302" height="122" rx="10" stroke="#d9dee7" stroke-width="1" fill="${hot ? mix(lt.edge, 0.1) : '#edf0f4'}"/>`
      : `<rect x="${x}" y="${y}" width="302" height="122" rx="10" fill="${hot ? 'url(#foil)' : '#ffffff'}" fill-opacity="${hot ? 1 : 0.07}"/>`;
    return box
      + t(x + 151, y + 37, lab, 28, { a: 'middle', c: hot ? F.ink : th.label })
      + t(x + 151, y + 108, raw, 76, { f: NUM, w: 800, i: true, a: 'middle', c: hot ? F.ink : th.text });
  }).join('');

  const nameLen = [...p.name].length;
  const nameSize = nameLen <= 4 ? 168 : 132;
  const nameW = nameLen > 4 ? 590 : undefined;
  const rank = best && rankText(best[1]);

  // 밝은 판에만 있는 것: 대표 지표 칸의 옅은 홀로, 상단 팀 색 띠
  const pastel = L ? ' <linearGradient id="pastel" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f4dfeb"/><stop offset=".3" stop-color="#f5edca"/><stop offset=".55" stop-color="#dbeee7"/><stop offset=".78" stop-color="#dce9f6"/><stop offset="1" stop-color="#e9ddf1"/></linearGradient>\n' : '';
  const art = L ? '<stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e8ecf2"/>'
    : `<stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${darken(c, 0.6)}"/>`;
  const glow = L ? `<stop offset="0" stop-color="#ffffff" stop-opacity=".75"/><stop offset=".45" stop-color="${lt.edge}" stop-opacity=".10"/><stop offset="1" stop-color="${lt.edge}" stop-opacity="0"/>`
    : `<stop offset="0" stop-color="${F.hi}" stop-opacity=".55"/><stop offset=".45" stop-color="${c2}" stop-opacity=".35"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${H}" viewBox="0 0 1080 ${H}">
<style>text{font-variant-numeric:tabular-nums}</style>
<defs>
${pastel} <linearGradient id="foil" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1080" y2="1350">${stops}</linearGradient>
 <linearGradient id="foil2" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient>
 <linearGradient id="art" x1="0" y1="0" x2="0" y2="1">${art}</linearGradient>
 <radialGradient id="glow" cx="540" cy="440" r="480" gradientUnits="userSpaceOnUse">${glow}</radialGradient>
 <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${th.panel}" stop-opacity="0"/><stop offset="1" stop-color="${th.panel}"/></linearGradient>
 <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset=".30" stop-color="#fff" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity=".14"/><stop offset=".47" stop-color="#fff" stop-opacity="0"/><stop offset=".52" stop-color="#fff" stop-opacity=".09"/><stop offset=".58" stop-color="#fff" stop-opacity="0"/></linearGradient>
 <clipPath id="in"><path d="${cut(52, 48, 976, 1176, 34)}"/></clipPath>
</defs>
<rect width="1080" height="${H}" fill="${th.bg}"/>
<path d="${cut(20, 16, 1040, 1240, 58)}" fill="${L ? lt.edge : 'url(#foil)'}"/>
<path d="${cut(38, 34, 1004, 1204, 46)}" fill="${th.panel}"/>
<path d="${cut(44, 40, 992, 1192, 40)}" fill="${L ? LINE : 'url(#foil)'}"/>
<g clip-path="url(#in)">
 <rect x="52" y="48" width="976" height="1176" fill="${th.panel}"/>
 <rect x="52" y="48" width="976" height="760" fill="url(#art)"/>
 <svg x="52" y="48" width="976" height="760" viewBox="52 48 976 760" overflow="hidden"><path d="${rays}" fill="${L ? lt.edge : '#fff'}" opacity="${L ? '.045' : '.055'}"/></svg>
 <rect x="52" y="48" width="976" height="760" fill="url(#glow)"/>${L ? `<path d="M52 48H1028V68H52Z" fill="${lt.edge}"/><path d="M52 76H1028" stroke="${LINE}" stroke-width="3"/>` : ''}
 ${p.no ? t(540, 660, p.no, 620, { f: NUM, w: 800, i: true, a: 'middle', c: 'none', x: ` stroke="${th.numStroke}" stroke-width="5" opacity="${L ? '.32' : '.38'}"` }) : ''}
 ${sil(L ? lt.edge : c2, 236, 76, L ? 0.75 : 0.95)}
 ${sil(front, 210, 66)}
 ${stars}
 <rect x="52" y="640" width="976" height="169" fill="url(#fade)"/>
 <rect x="52" y="48" width="976" height="760" fill="url(#sheen)"/>
</g>

<!-- 등급 문장 -->
<path d="M72 48H292V250L182 312L72 250Z" fill="url(#foil2)"/>
<path d="M84 48H280V243L182 298L84 243Z" fill="${th.panel}"/>
${t(182, 200, g, 158, { f: NUM, w: 800, i: true, a: 'middle', c: 'url(#foil2)', ...(g.length > 1 ? { len: 160 } : {}) })}
${t(182, 250, `${season} 등급`, 30, { a: 'middle', c: th.text })}

${t(992, 122, p.team, 60, { f: BIG, w: 400, a: 'end' })}
${t(992, 172, `${p.no ? `#${p.no} · ` : ''}${p.pos}`, 34, { a: 'end' })}

<!-- 이름 -->
<!-- 유형: 실루엣 발과 겹쳐도 읽히게 카드 바탕색 테두리(2026-12-01 사용자 55①) -->
${t(76, 728, p.type, 50, { c: th.hiTxt, x: ` stroke="${th.panel}" stroke-width="14" stroke-linejoin="round" paint-order="stroke"`, ...([...p.type].length > 13 ? { len: 590 } : {}) })}
${t(72, 884, p.name, nameSize, { w: 600, ...(nameW ? { len: nameW } : {}) })}
${rank ? `<path d="${cut(696, 736, 312, 176, 22)}" fill="${L ? 'url(#pastel)' : 'url(#foil2)'}"${L ? ` stroke="${LINE}" stroke-width="2"` : ''}/>`
    + t(852, 784, `${best[0]} ${best[2]}`, 30, { a: 'middle', c: F.ink, ...(`${best[0]} ${best[2]}`.length > 11 ? { len: 270 } : {}) })
    + t(852, 884, rank, 82, { f: BIG, w: 400, a: 'middle', c: F.ink, len: 270 })
    : t(1004, 870, `WAR ${p.war?.toFixed(2) ?? '-'}`, 72, { f: NUM, a: 'end' })}
<rect x="76" y="924" width="928" height="4" fill="url(#foil)"/>
${cells}
${foot ? `
<!-- 바닥 -->
${t(30, 1316, '봄데연구소', 46, { f: BIG, w: 400 })}
${t(272, 1314, 'bomdelab.com', 38, { f: NUM, c: th.hiTxt })}
${t(1050, 1314, cardCta(season, p.name), 38, { a: 'end', ...([...p.name].length > 5 ? { len: 560 } : {}) })}` : ''}
</svg>`;
}
