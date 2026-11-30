// 미리 만든 두 선수 비교 페이지 /players/vs/<id1>-<id2>/ (2026-11-30 사용자 승인, 시안 전후5/23 링크 보내기).
// 링크를 보내면 받는 쪽에 두 선수 카드 그림(og/vs/<key>.jpg)이 뜨게, 자주 볼 조합만 빌드 때 만든다(전 조합은 너무 많다).
// 조합(2026 시즌끼리): 비교 화면 추천 대결 + 2026 WAR 상위 10명끼리(타자·투수 따로) + 규정 충족 선수와 그의 '비슷한 선수' 3명(lib/similar.ts).
// key = 작은 id-큰 id(숫자 순). 두 선수 모두 2026 등급이 있어야 한다(카드 그림에 등급·실제 값이 들어간다)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { qualified, SEASON } from './home';
import { similarPlayers } from './similar';
import { gradeOf } from './grade';
import type { CardData } from './player-card';

const Y = String(SEASON);
type P = Parameters<typeof similarPlayers>[0] & {
  team: string; no: string | null; height: number | null; weight: number | null; left: boolean;
  hex: Record<string, { q: boolean; grade: string | null; war: number | null; gwpa?: number | null; type: string; vals: [string, number, string][] }>;
};
const files = new Map<string, P>();
export const loadPlayer = (id: string): P => {
  let p = files.get(id);
  if (!p) { p = JSON.parse(readFileSync(join(process.cwd(), 'src/data/players', `${id}.json`), 'utf8')) as P; files.set(id, p); }
  return p;
};

/** 2026 시즌 카드 값(선수 공유 카드와 같은 모양). 등급이 없거나 '표본 적음'이면 null */
export function card2026(id: string): CardData | null {
  const p = loadPlayer(id);
  const h = p.hex[Y];
  const g = gradeOf(h as never);
  if (!h || !g || g === '표본 적음' || !h.vals?.length) return null;
  const team: string = p.rows.filter((x) => String(x.season) === Y).at(-1)?.team || p.team;
  return {
    id: p.id, name: p.name, kind: p.kind, pos: p.pos, height: p.height, weight: p.weight, left: !!p.left,
    team, no: team === p.team ? p.no : null, season: Y, grade: g, type: h.type, war: h.war, vals: h.vals,
  };
}

export const vsKey = (a: string, b: string) => [a, b].sort((x, y) => Number(x) - Number(y)).join('-');

export type VsPair = { key: string; a: CardData; b: CardData };
let cache: VsPair[] | null = null;

export function vsPairs(): VsPair[] {
  if (cache) return cache;
  const q = qualified();
  const keys = new Set<string>();
  const add = (a: string, b: string) => { if (a !== b) keys.add(vsKey(a, b)); };
  for (const list of [q.b, q.p]) {
    const top = list.slice(0, 10); // 추천 대결(타자·투수 WAR 1·2위)도 여기에 들어간다
    for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) add(top[i].id, top[j].id);
    for (const r of list) {
      const sim = similarPlayers(loadPlayer(r.id));
      if (sim?.season === Y) for (const s of sim.list) add(r.id, s.id);
    }
  }
  const out: VsPair[] = [];
  for (const key of keys) {
    const [x, y] = key.split('-');
    const a = card2026(x), b = card2026(y);
    // 보여 주는 순서는 WAR 높은 선수 먼저(주소 key는 id 순 그대로)
    if (a && b && a.kind === b.kind) out.push((b.war ?? -99) > (a.war ?? -99) ? { key, a: b, b: a } : { key, a, b });
  }
  cache = out.sort((m, n) => m.key.localeCompare(n.key));
  return cache;
}
