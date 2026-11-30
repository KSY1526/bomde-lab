// 글이 아닌 페이지의 링크 미리보기 그림(2026-11-30 사용자 D안, 시안 _workspace/handoff/og-design/안-D.html).
// 페이지 경로 → 그림 이름·큰 글자 두 줄·오른쪽 표시. 그림은 src/pages/og/page/[name].png.ts가 빌드 때 만든다(lib/og.ts ogPagePng).
// 선수 개인·글·미리 만든 비교(vs)는 각자 그림이 있어 여기 없다. 404·카드 없는 선수 페이지는 예전 기본 그림 그대로
import { CATEGORIES, SITE } from './site';

export type PageIcon = 'search' | 'bars' | 'list' | 'hex' | 'doc';
export type PageOg = { name: string; lines: string[]; icon: PageIcon; sub: string };

const two = (label: string) => { const w = label.split(' '); return w.length >= 2 ? [w.slice(0, -1).join(' '), w.at(-1)!] : [label]; };

export const PAGE_OGS: PageOg[] = [
  { name: 'home', lines: ['봄데', '연구소'], icon: 'search', sub: SITE.tagline },
  { name: 'players', lines: ['선수', '검색'], icon: 'search', sub: SITE.title },
  { name: 'rankings', lines: ['선수', '순위'], icon: 'bars', sub: SITE.title },
  { name: 'teams', lines: ['팀', '순위'], icon: 'list', sub: SITE.title },
  { name: 'compare', lines: ['육각형', '비교'], icon: 'hex', sub: SITE.title },
  { name: 'columns', lines: ['칼럼'], icon: 'doc', sub: SITE.title },
  { name: 'about', lines: ['소개'], icon: 'doc', sub: SITE.tagline },
  { name: 'search', lines: ['글', '검색'], icon: 'search', sub: SITE.title },
  ...Object.entries(CATEGORIES).map(([k, label]) => ({ name: `cat-${k}`, lines: two(label), icon: 'doc' as const, sub: SITE.title })),
];

/** base를 뺀 경로('/rankings/2025/')로 그림 이름. 해당 없으면 null */
export function pageOgName(path: string): string | null {
  const p = path.replace(/\/?$/, '/');
  if (p === '/') return 'home';
  if (p === '/players/') return 'players';
  if (p === '/players/compare/') return 'compare';
  if (/^\/rankings\/(\d{4}\/)?$/.test(p)) return 'rankings';
  if (/^\/teams\/(\d{4}\/)?$/.test(p)) return 'teams';
  if (p === '/columns/') return 'columns';
  if (p === '/about/') return 'about';
  if (p === '/search/') return 'search';
  const c = p.match(/^\/category\/([^/]+)\/$/);
  if (c && CATEGORIES[c[1]]) return `cat-${c[1]}`;
  return null;
}
