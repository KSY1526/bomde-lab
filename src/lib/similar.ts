// 선수 페이지 끝 '비슷한 선수'(2026-11-29). 빌드 때 계산: 같은 시즌·같은 역할(타자/선발/구원)에서 육각형 백분위 거리가 가까운 3명.
// 후보는 표본 충족(규정 q 또는 구원 30이닝 rq)만. 본인 시즌은 2026, 없으면 마지막 시즌. 백분위가 하나라도 비면 묶음을 숨긴다.
// 본인이 '표본 적음'이면 목록만 숨긴다(SimilarPlayers.astro).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SEASON } from './home';

type Hex = { q: boolean; rq?: boolean; role?: string; war: number | null; vals: [string, number | null, string][] };
type Player = { id: string; name: string; kind: 'b' | 'p'; pos: string; hex: Record<string, Hex>; rows: Record<string, any>[] };
export type Role = '타자' | '선발' | '구원';
export type Similar = { id: string; name: string; team: string; pos: string; war: number | null; sub: number | null };
type Entry = Similar & { v: number[] };

const roleOf = (p: Player, season: string): Role => {
  if (p.kind === 'b') return '타자';
  const role = p.hex[season].role;
  if (role) return role === '선발' ? '선발' : '구원';
  const r = p.rows.filter((x) => String(x.season) === season).at(-1);
  return r && r.gs * 2 >= r.g ? '선발' : '구원';
};
const valsOf = (h: Hex): number[] | null => (h.vals?.length === 6 && h.vals.every((x) => x[1] != null) ? h.vals.map((x) => x[1]!) : null);
const seasonOf = (p: Player): string | undefined => {
  const ys = Object.keys(p.hex).filter((k) => k !== 'career').sort();
  return ys.includes(String(SEASON)) ? String(SEASON) : ys.at(-1);
};

let pools: Map<string, Entry[]> | null = null;
function build(): Map<string, Entry[]> {
  const m = new Map<string, Entry[]>();
  const dir = join(process.cwd(), 'src/data/players');
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    const p: Player = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    if (!p.name?.trim()) continue;
    for (const [season, h] of Object.entries(p.hex)) {
      const v = season !== 'career' && (h.q || h.rq) ? valsOf(h) : null;
      if (!v) continue;
      const r = p.rows.filter((x) => String(x.season) === season).at(-1);
      if (!r) continue;
      const key = `${season}|${roleOf(p, season)}`;
      (m.get(key) ?? m.set(key, []).get(key)!).push({ id: p.id, name: p.name, team: r.team, pos: p.pos, war: h.war, sub: (p.kind === 'b' ? r.ops : r.era) ?? null, v });
    }
  }
  return m;
}

export function similarPlayers(p: Player): { season: string; role: Role; list: Similar[] } | null {
  const season = seasonOf(p);
  if (!season) return null;
  const mine = valsOf(p.hex[season]);
  if (!mine) return null;
  const role = roleOf(p, season);
  pools ??= build();
  const dist = (e: Entry) => e.v.reduce((a, x, i) => a + (x - mine[i]) ** 2, 0);
  const list = (pools.get(`${season}|${role}`) ?? [])
    .filter((e) => e.id !== p.id)
    .map((e) => ({ e, d: dist(e) }))
    .sort((a, b) => a.d - b.d || (b.e.war ?? -99) - (a.e.war ?? -99) || a.e.id.localeCompare(b.e.id))
    .slice(0, 3)
    .map(({ e: { v: _v, ...x } }) => x);
  return list.length === 3 ? { season, role, list } : null;
}
