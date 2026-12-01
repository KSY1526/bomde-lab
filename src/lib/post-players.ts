// 글 ↔ 선수 연결(2026-11-03, 요청 K). 글 frontmatter tags 중 선수 이름과 같은 것을 빌드 때 찾는다(하드코딩 없음).
// 동명이인은 글 날짜 연도에 뛴 선수만 남기고, 그래도 여럿이거나 0명이면 연결하지 않는다(heldBack에 남김).
// 글 frontmatter playerIds(이름 → id)가 있으면 그 선수로 정한다(2026-12-01).
// 글 화면(bodyPlayers)은 태그에 더해 본문에 이름이 나온 선수도 연결한다(2026-11-29). 선수 페이지 '관련 글'은 태그만.
import type { CollectionEntry } from 'astro:content';
import playerIndex from '../data/player-index.json';
import { countNames } from './link-players';
import { publishedPosts } from './posts';

type Row = [string, string, string, string, string, number, number, string[]];
export type PostPlayer = { id: string; name: string };

const byName = new Map<string, Row[]>();
for (const r of playerIndex as unknown as Row[]) {
  if (!r[1]) continue;
  (byName.get(r[1]) ?? byName.set(r[1], []).get(r[1])!).push(r);
}

const postYear = (post: CollectionEntry<'posts'>) => new Date(post.data.date.getTime() + 9 * 3600 * 1000).getUTCFullYear();
/** 이름의 후보 행: 글이 지정한 id가 있으면 그 하나, 없으면 그해 뛴 선수(이름이 하나뿐이면 그대로) */
const candidates = (post: CollectionEntry<'posts'>, name: string, rows: Row[], year: number): Row[] => {
  const pick = post.data.playerIds[name];
  if (pick) return rows.filter((r) => r[0] === pick);
  return rows.length === 1 ? rows : rows.filter((r) => r[5] <= year && year <= r[6]);
};

/** 본문 HTML까지 본 '이 글의 선수'. 많이 나온 순(같으면 태그 선수, 그다음 먼저 나온 순).
 *  본문에만 나온 이름은 그해 뛴 선수가 정확히 한 명일 때만 */
export function bodyPlayers(post: CollectionEntry<'posts'>, html: string): PostPlayer[] {
  if (post.data.tags.includes('감독')) return [];
  const year = postYear(post);
  const tagged = playersOfPost(post);
  const found = new Map<string, PostPlayer>(tagged.players.map((q) => [q.name, q]));
  const tags = new Set(post.data.tags);
  for (const [name, rows] of byName) {
    if (found.has(name) || tags.has(name) || name.length < 2 || !html.includes(name)) continue; // 태그인데 확정 못 한 이름은 본문에서도 보류
    const ok = post.data.playerIds[name] ? candidates(post, name, rows, year) : rows.filter((r) => r[5] <= year && year <= r[6]);
    if (ok.length === 1) found.set(name, { id: ok[0][0], name });
  }
  const seen = countNames(html, [...found.keys()]);
  const isTag = new Set(tagged.players.map((q) => q.name));
  return [...found.values()]
    .filter((q) => isTag.has(q.name) || seen.has(q.name))
    .sort((a, b) => (seen.get(b.name)?.n ?? 0) - (seen.get(a.name)?.n ?? 0)
      || Number(isTag.has(b.name)) - Number(isTag.has(a.name))
      || (seen.get(a.name)?.at ?? 0) - (seen.get(b.name)?.at ?? 0));
}

export function playersOfPost(post: CollectionEntry<'posts'>): { players: PostPlayer[]; held: string[] } {
  const year = postYear(post);
  const players: PostPlayer[] = [];
  const held: string[] = [];
  // 감독 글: 감독 이름이 같은 이름의 선수로 잘못 연결된다(김태형 감독 ≠ 투수 김태형) → 연결하지 않는다
  if (post.data.tags.includes('감독')) return { players, held };
  for (const t of post.data.tags) {
    const c = byName.get(t);
    if (!c) continue;
    const ok = candidates(post, t, c, year);
    if (ok.length === 1) { if (!players.some((q) => q.id === ok[0][0])) players.push({ id: ok[0][0], name: t }); }
    else held.push(`${t}(${c.map((r) => r[0]).join('·')})`);
  }
  return { players, held };
}

/** 선수 id → 그 선수를 다룬 글(최신순) */
export async function postsByPlayer(): Promise<Map<string, CollectionEntry<'posts'>[]>> {
  const m = new Map<string, CollectionEntry<'posts'>[]>();
  for (const post of await publishedPosts()) {
    for (const q of playersOfPost(post).players) (m.get(q.id) ?? m.set(q.id, []).get(q.id)!).push(post);
  }
  return m;
}
