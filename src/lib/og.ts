// 공유 썸네일(og:image, 1200×630) — 빌드 때 satori(SVG) → resvg(PNG)로 만든다 (2026-10-16).
// 카톡·인스타·페북에 링크를 붙이면 이 그림이 미리보기로 나온다.
// 2026-10-19 새 단장: 블로그 화면과 같은 미색 바탕 + 연한 남색 숫자판(.claude/rules/design.md)
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { SITE } from './site';
import { cardSVG, type CardData } from './player-card';
import { teamColor } from './teams';
import type { PageOg } from './og-pages';

// 빌드 때는 번들 위치가 바뀌어 import.meta.url 기준 경로가 깨진다 → 프로젝트 루트(빌드 실행 위치) 기준
const font = (f: string) => readFileSync(join(process.cwd(), 'src/assets/fonts', f));
const FONTS = [
  { name: 'Plex', data: font('IBMPlexSansKR-SemiBold.ttf'), weight: 600 as const, style: 'normal' as const },
  { name: 'Plex', data: font('IBMPlexSansKR-Bold.ttf'), weight: 700 as const, style: 'normal' as const },
  { name: 'Barlow', data: font('BarlowCondensed-Bold.ttf'), weight: 700 as const, style: 'normal' as const },
];

// global.css 라이트 토큰과 같은 값
const BG = '#f3f2ee';
const TEXT = '#1c2433';
const MUTED = '#67675f';
const NAVY = '#0f2a52';
const BOARD = '#e2e6ee';
const RED = '#c4202f';

// satori는 React 없이 { type, props } 객체도 받는다
type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});

const logo = (size: number): Node => ({
  type: 'svg',
  props: {
    width: size, height: size, viewBox: '0 0 64 64',
    children: [
      { type: 'circle', props: { cx: 32, cy: 32, r: 29, fill: '#fff', stroke: RED, 'stroke-width': 4 } },
      { type: 'path', props: { d: 'M15 15c8 8 8 26 0 34M49 15c-8 8-8 26 0 34', fill: 'none', stroke: RED, 'stroke-width': 3, 'stroke-dasharray': '4 3' } },
    ],
  },
});

export type Stat = { value: string; label: string; short?: string; items?: { v: string; cap: string }[]; sep?: string };

/** 글 제목이 길면 글자 크기를 줄인다 */
function titleSize(title: string, withStat: boolean): number {
  const n = [...title].length;
  if (withStat) return n <= 20 ? 52 : n <= 30 ? 46 : 40;
  if (n <= 16) return 76;
  if (n <= 24) return 66;
  if (n <= 34) return 58;
  return 50;
}

/** "146.4km/h"처럼 끝에 영문 단위가 붙으면 숫자만 크게 */
const unitSplit = (v: string) => v.match(/^([-+\d.,]+)([a-zA-Z/%]{2,})$/)?.slice(1) ?? [v, ''];

/** 숫자판: 비교 값이면 칸을 나눠 숫자 아래 꼬리표, 아니면 숫자 하나. 아래에 한 줄 설명(label) */
function board(stat: Stat): Node {
  const big = { fontFamily: 'Barlow', fontWeight: 700, color: NAVY, lineHeight: 1 };
  let row: Node;
  if (stat.items?.length) {
    const len = Math.max(...stat.items.map((it) => [...it.v].length));
    const size = len <= 3 ? 150 : len <= 5 ? 120 : 96;
    const cols: Node[] = [];
    stat.items.forEach((it, k) => {
      if (k > 0) cols.push(h('div', { ...big, fontSize: stat.sep === 'vs' ? 44 : 64, opacity: 0.5, padding: '0 28px', paddingBottom: 40 }, stat.sep ?? '→'));
      cols.push(h('div', { display: 'flex', flexDirection: 'column', alignItems: 'center' }, [
        h('div', { ...big, fontSize: size }, it.v),
        h('div', { fontSize: 28, fontWeight: 600, color: NAVY, opacity: 0.8, marginTop: 6 }, it.cap),
      ]));
    });
    row = h('div', { display: 'flex', alignItems: 'center' }, cols);
  } else {
    const [main, unit] = unitSplit(stat.value);
    const n = [...main].length;
    row = h('div', { display: 'flex', alignItems: 'baseline', gap: 8 }, [
      h('div', { ...big, fontSize: n <= 5 ? 170 : n <= 8 ? 140 : 110 }, main),
      ...(unit ? [h('div', { fontSize: 40, fontWeight: 700, color: NAVY }, unit)] : []),
    ]);
  }
  return h('div', {
    display: 'flex', flexDirection: 'column', alignItems: 'flex-start', alignSelf: 'flex-start',
    background: BOARD, borderRadius: 6, padding: '26px 40px 24px',
  }, [row, h('div', { fontSize: 28, fontWeight: 600, color: NAVY, opacity: 0.85, marginTop: 10 }, stat.label)]);
}

export async function ogPng(opts: { title: string; label?: string; stat?: Stat }): Promise<Uint8Array> {
  const { title, label, stat } = opts;
  const tree = h('div', {
    width: 1200, height: 630, display: 'flex', flexDirection: 'column',
    background: BG, color: TEXT, fontFamily: 'Plex', padding: '52px 72px 40px', boxSizing: 'border-box',
  }, [
    label ? h('div', { fontSize: 30, fontWeight: 700, color: RED }, label) : h('div', { display: 'flex' }, ''),
    h('div', { display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', gap: 28 }, [
      ...(stat ? [board(stat)] : []),
      h('div', { fontSize: titleSize(title, !!stat), fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.02em', wordBreak: 'keep-all' }, title),
    ]),
    h('div', { display: 'flex', alignItems: 'center', gap: 16, borderTop: `3px solid ${NAVY}`, paddingTop: 22 }, [
      logo(52),
      h('div', { fontSize: 30, fontWeight: 700 }, SITE.title),
      h('div', { fontSize: 22, fontWeight: 600, color: MUTED, marginLeft: 6 }, SITE.tagline),
    ]),
  ]);
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts: FONTS });
  return new Resvg(svg).render().asPng();
}

// ── 선수 페이지 공유 썸네일(2026-11-29 사용자 채택안 B) ──────────────────────
// 세로 공유 카드(lib/player-card.ts) 실물이 기울어 놓이고 옆에 짧은 글. 카드가 SVG 글자라 satori 없이 resvg로 바로 그린다.
// 시스템 글꼴을 끄므로(GitHub 빌드에서도 같게) 카드가 쓰는 글꼴·굵기를 여기에 모두 적는다. 새 글꼴은 OFL만
const CARD_FONTS = [
  'IBMPlexSansKR-SemiBold.ttf', 'IBMPlexSansKR-Bold.ttf', 'BarlowCondensed-Bold.ttf',
  'BarlowCondensed-ExtraBoldItalic.ttf', 'BlackHanSans-Regular.ttf',
];
// resvg는 장마다 글꼴 파일을 다시 읽는다. 느린 디스크(/mnt/f)면 장당 2초라 임시 폴더에 한 번 복사해 쓴다(0.2초)
let cardFontFiles: string[] | null = null;
function cardFonts(): string[] {
  if (!cardFontFiles) {
    const dir = join(tmpdir(), 'bomde-og-fonts');
    mkdirSync(dir, { recursive: true });
    cardFontFiles = CARD_FONTS.map((f) => {
      copyFileSync(join(process.cwd(), 'src/assets/fonts', f), join(dir, f));
      return join(dir, f);
    });
  }
  return cardFontFiles;
}
const CARD_ASK = ['내 선수는', '몇 등급?']; // 왼쪽 큰 글
const GOLD = ['#8a6420', '#f8e19a', '#b98a2e', '#fff4c4', '#a87a22', '#f3d681'];

export function ogCardSvg(d: CardData): string {
  const { c, c2 } = teamColor(d.team);
  const cut = (x: number, y: number, w: number, hh: number, k: number) => `M${x + k} ${y}H${x + w - k}L${x + w} ${y + k}V${y + hh - k}L${x + w - k} ${y + hh}H${x + k}L${x} ${y + hh - k}V${y + k}Z`;
  const H = 1264; // 세로 카드 아래 문구 띠는 잘라 낸다(승인 시안, 왼쪽에 이미 이름이 있다)
  const shape = cut(0, 0, 1080, H, 60);
  const place = (x: number, y: number, deg: number) => `translate(${x} ${y}) rotate(${deg}) scale(.46) translate(-540 ${-H / 2})`;
  const card = cardSVG(d).replace('width="1080" height="1350" ', 'width="1080" height="1350" overflow="hidden" ');
  const BIG = `'Black Han Sans'`, KR = `'IBM Plex Sans KR'`;
  const star = (x: number, y: number, r: number, o: number) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#ffe9a6" opacity="${o}"/>`;
  // 그림자: 흐림 필터는 장당 렌더가 느려 옅은 면 몇 겹으로
  const shadow = [50, 34, 18].map((k) => `<path d="${cut(-k, -k, 1080 + k * 2, H + k * 2, 60 + k)}" transform="translate(-24 30)" fill="#000" opacity=".16"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs>
 <linearGradient id="og-gold" x1="0" y1="0" x2="1" y2="1">${GOLD.map((s, i) => `<stop offset="${i / (GOLD.length - 1)}" stop-color="${s}"/>`).join('')}</linearGradient>
 <radialGradient id="og-glow" cx="870" cy="310" r="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${c2}" stop-opacity=".75"/><stop offset=".45" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
 <clipPath id="og-card"><path d="${shape}"/></clipPath>
</defs>
<rect width="1200" height="630" fill="#070a12"/>
<rect width="1200" height="630" fill="url(#og-glow)"/>
<g transform="${place(772, 336, -15)}">
 ${shadow}
 <path d="${shape}" fill="url(#og-gold)"/>
 <path d="${cut(32, 32, 1016, H - 64, 42)}" fill="#10162a"/>
 <path d="${cut(66, 66, 948, H - 132, 28)}" fill="none" stroke="url(#og-gold)" stroke-width="5" opacity=".55"/>
 <text x="170" y="800" font-family="${BIG}" font-size="300" text-anchor="middle" fill="url(#og-gold)">?</text>
</g>
<g transform="${place(888, 315, -4)}">
 ${shadow}
 <g clip-path="url(#og-card)">${card}</g>
 <path d="${shape}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="4"/>
</g>
${star(1162, 120, 22, 0.95)}${star(1156, 545, 13, 0.7)}${star(524, 92, 16, 0.85)}${star(560, 138, 8, 0.6)}
<text x="76" y="158" font-family="${KR}" font-weight="700" font-size="46" fill="#fff">${d.season} 선수 카드</text>
<text x="72" y="300" font-family="${BIG}" font-size="112" fill="#fff">${CARD_ASK[0]}</text>
<text x="72" y="430" font-family="${BIG}" font-size="112" fill="url(#og-gold)">${CARD_ASK[1]}</text>
<rect x="76" y="478" width="72" height="6" fill="url(#og-gold)"/>
<text x="74" y="550" font-family="${BIG}" font-size="54" fill="#fff">${SITE.title.replace(/ /g, '')}</text>
</svg>`;
}

export function ogCardPng(d: CardData): Uint8Array {
  return new Resvg(ogCardSvg(d), { font: { fontFiles: cardFonts(), loadSystemFonts: false, defaultFontFamily: 'IBM Plex Sans KR' } }).render().asPng();
}

// ── 두 선수 비교 공유 썸네일 /og/vs/<key>.jpg (2026-11-30 사용자 승인, 시안 전후5/23) ──────────────
// 선수 공유 카드 두 장을 마주 보게 놓고 가운데 VS. 카드 안 값은 그 선수 2026 실제 기록(lib/vs.ts card2026)
export function ogVsSvg(a: CardData, b: CardData): string {
  // 2026-11-30: 글이 아닌 페이지 그림(D안)과 같은 톤 — 미색 바탕, 위 '봄데연구소 · bomdelab.com'과 남색 선, 그 아래 카드 두 장과 가운데 VS
  const cut = (x: number, y: number, w: number, hh: number, k: number) => `M${x + k} ${y}H${x + w - k}L${x + w} ${y + k}V${y + hh - k}L${x + w - k} ${y + hh}H${x + k}L${x} ${y + hh - k}V${y + k}Z`;
  const H = 1264; // 카드 아래 문구 띠는 잘라 낸다(선수 썸네일과 같다)
  const shape = cut(0, 0, 1080, H, 60);
  const S = 0.36;
  const place = (x: number, y: number, deg: number) => `translate(${x} ${y}) rotate(${deg}) scale(${S}) translate(-540 ${-H / 2})`;
  const one = (d: CardData, id: string) => {
    // 카드 두 장이 한 SVG에 들어가므로 카드 안 id(그라데이션 등)가 겹치지 않게 앞에 붙인다
    const card = cardSVG(d).replace('width="1080" height="1350" ', 'width="1080" height="1350" overflow="hidden" ')
      .replace(/id="([\w-]+)"/g, `id="${id}-$1"`).replace(/url\(#([\w-]+)\)/g, `url(#${id}-$1)`).replace(/href="#([\w-]+)"/g, `href="#${id}-$1"`);
    return `<clipPath id="${id}"><path d="${shape}"/></clipPath>
 <path d="${cut(-18, -18, 1116, H + 36, 72)}" transform="translate(0 22)" fill="${NAVY}" opacity=".18"/>
 <g clip-path="url(#${id})">${card}</g>`;
  };
  const KR = `'IBM Plex Sans KR'`, NUMF = `'Barlow Condensed'`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="#e9e7e1"/>
<text x="58" y="84" font-family="${KR}" font-weight="700" font-size="30" fill="${NAVY}" letter-spacing="-1">${SITE.title}</text>
<text x="1142" y="82" font-family="${KR}" font-weight="600" font-size="23" fill="${NAVY}" text-anchor="end">bomdelab.com</text>
<rect x="58" y="110" width="1084" height="2" fill="${NAVY}"/>
<g transform="${place(330, 368, -3)}">${one(a, 'vs-ca')}</g>
<g transform="${place(870, 368, 3)}">${one(b, 'vs-cb')}</g>
<text x="600" y="392" font-family="${NUMF}" font-weight="700" font-size="104" text-anchor="middle" fill="${NAVY}">VS</text>
<text x="600" y="438" font-family="${KR}" font-weight="700" font-size="25" text-anchor="middle" fill="${NAVY}">${a.season} 비교</text>
</svg>`;
}

export function ogVsPng(a: CardData, b: CardData): Uint8Array {
  return new Resvg(ogVsSvg(a, b), { font: { fontFiles: cardFonts(), loadSystemFonts: false, defaultFontFamily: 'IBM Plex Sans KR' } }).render().asPng();
}

// ── 글이 아닌 페이지 링크 미리보기(2026-11-30 사용자 D안, _workspace/handoff/og-design/안-D.html) ──────────
// 미색 바탕 + 남색: 위 '봄데연구소 · bomdelab.com'과 선, 왼쪽 큰 두 줄(페이지 이름), 세로 선 오른쪽에 표시 그림과 한 줄
const D_BG = '#e9e7e1';
const pageIcon = (icon: PageOg['icon']): Node => {
  const N = NAVY;
  const kids: Record<PageOg['icon'], unknown[]> = {
    search: [
      { type: 'circle', props: { cx: 142, cy: 142, r: 85, fill: 'none', stroke: N, 'stroke-width': 24 } },
      { type: 'path', props: { d: 'M205 205L284 284', stroke: N, 'stroke-width': 28, 'stroke-linecap': 'round' } },
    ],
    bars: [
      { type: 'rect', props: { x: 40, y: 170, width: 64, height: 130, rx: 4, fill: N } },
      { type: 'rect', props: { x: 132, y: 65, width: 64, height: 235, rx: 4, fill: N } },
      { type: 'rect', props: { x: 224, y: 125, width: 64, height: 175, rx: 4, fill: N } },
    ],
    list: [0, 1, 2, 3].flatMap((i) => [
      { type: 'rect', props: { x: 40, y: 52 + i * 66, width: 46, height: 46, rx: 4, fill: i === 0 ? N : D_BG, stroke: N, 'stroke-width': 4 } },
      { type: 'rect', props: { x: 108, y: 66 + i * 66, width: 212 - i * 34, height: 18, rx: 4, fill: N } },
    ]),
    hex: [
      { type: 'path', props: { d: 'M180 40L301 110V250L180 320L59 250V110Z', fill: 'none', stroke: N, 'stroke-width': 14, 'stroke-linejoin': 'round' } },
      { type: 'path', props: { d: 'M180 92L262 140L238 228L180 280L112 226L104 132Z', fill: N, opacity: 0.85 } },
    ],
    doc: [
      { type: 'path', props: { d: 'M70 36H230L290 96V324H70Z', fill: 'none', stroke: N, 'stroke-width': 18, 'stroke-linejoin': 'round' } },
      ...[150, 200, 250].map((y, i) => ({ type: 'rect', props: { x: 112, y, width: i === 2 ? 96 : 136, height: 18, rx: 4, fill: N } })),
    ],
  };
  return { type: 'svg', props: { width: 265, height: 265, viewBox: '0 0 360 360', children: kids[icon] } };
};

export async function ogPagePng(o: PageOg): Promise<Uint8Array> {
  const longest = Math.max(...o.lines.map((l) => [...l].length));
  const size = longest <= 2 ? 139 : longest <= 3 ? 124 : 100;
  const tree = h('div', {
    width: 1200, height: 630, display: 'flex', flexDirection: 'column', background: D_BG, color: NAVY,
    fontFamily: 'Plex', fontWeight: 700, padding: '42px 58px', boxSizing: 'border-box',
  }, [
    h('div', { display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `2px solid ${NAVY}`, paddingBottom: 25 }, [
      h('div', { fontSize: 30, letterSpacing: -1 }, SITE.title),
      h('div', { fontSize: 23, fontWeight: 600 }, 'bomdelab.com'),
    ]),
    h('div', { display: 'flex', flex: 1, paddingTop: 34, gap: 48 }, [
      h('div', { display: 'flex', flexDirection: 'column', width: 570, justifyContent: 'center' },
        o.lines.map((l) => h('div', { fontSize: size, lineHeight: 1.14, letterSpacing: -7 }, l))),
      h('div', { display: 'flex', flexDirection: 'column', flex: 1, borderLeft: `2px solid ${NAVY}`, paddingLeft: 42 }, [
        h('div', { display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }, [pageIcon(o.icon)]),
        h('div', { display: 'flex', flexDirection: 'column', fontSize: 27, fontWeight: 600, padding: '15px 0 3px', lineHeight: 1.5 },
          (o.sub === SITE.tagline ? ['KBO 선수 기록 검색과', '숫자로 읽는 칼럼'] : [o.sub]).map((t) => h('div', {}, t))),
      ]),
    ]),
  ]);
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts: FONTS });
  return new Resvg(svg).render().asPng();
}
