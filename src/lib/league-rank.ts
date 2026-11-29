// 선수 페이지 '리그 10위 안' 줄(2026-11-30). 순위표(lib/rankings.ts)와 같은 값·같은 규정으로 계산한다:
// 규정타석·규정이닝을 채웠으면 그 안에서, 못 채운 구원 30이닝 이상 투수는 순위표 '불펜' 보기 안에서. 10위 밖이면 없음.
import { COLS, FIRST_SEASON, seasonRankings, type RankRow } from './rankings';
import { SEASON } from './home';

const TOP = 10;
const ZERO_SKIP = new Set(['hr', 'sb', 'w', 'sv', 'hld']); // 0개는 순위로 치지 않는다
const SKIP = { q: new Set(['pa', 'sv', 'hld']), rel: new Set(['pa', 'w', 'ip']) }; // 타석은 기록이 아니라 뺀다. 세이브·홀드는 불펜끼리만

const cache = new Map<number, Map<string, string>>();
function build(season: number): Map<string, string> {
  const out = new Map<string, string>();
  const data = seasonRankings(season);
  for (const k of ['b', 'p'] as const) {
    const pools: ['q' | 'rel', RankRow[]][] = [['q', data[k].filter((r) => r.q)], ['rel', data[k].filter((r) => r.rel)]];
    for (const [kind, pool] of pools) {
      const parts = new Map<string, string[]>();
      COLS[k].forEach((c, i) => {
        if (SKIP[kind].has(c.key)) return;
        const vals = pool.map((r) => r.cells[i].s).filter((v): v is number => v != null);
        for (const r of pool) {
          const v = r.cells[i].s;
          if (v == null || (v === 0 && ZERO_SKIP.has(c.key))) continue;
          const rank = 1 + vals.filter((o) => (c.low ? o < v : o > v)).length;
          if (rank <= TOP) (parts.get(r.id) ?? parts.set(r.id, []).get(r.id)!).push(`${c.label} ${rank}위`);
        }
      });
      for (const r of pool) {
        if (kind === 'rel' && r.q) continue; // 규정을 채운 투수는 규정 쪽 순위만
        const p = parts.get(r.id);
        if (p) out.set(r.id, `${kind === 'rel' ? '불펜 ' : ''}${p.join(' · ')}`);
      }
    }
  }
  return out;
}

export function leagueRank(id: string, season: number): string {
  if (!(season >= FIRST_SEASON && season <= SEASON)) return '';
  let m = cache.get(season);
  if (!m) cache.set(season, (m = build(season)));
  return m.get(id) ?? '';
}
