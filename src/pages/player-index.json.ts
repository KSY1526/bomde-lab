import index from '../data/player-index.json';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { topGradeOf } from '../lib/grade';

// 선수검색 색인(scripts/export_players.py가 만듦). 선수 검색창(PlayerSearch.astro)이 처음 입력할 때 받아 브라우저 안에서 찾는다.
// 줄 = [id, 이름, b|p(타자·투수), 마지막 팀, 포지션, 첫 시즌, 마지막 시즌, 뛴 팀들, ''(빈 칸), 통산 규모, 등급, 2026 WAR, 2010년 이후 통산 WAR 합]
// 끝의 WAR 두 칸은 검색 후보 순서용(lib/player-order.ts, 2026-11-29). 칸을 늘릴 때는 끝에 붙인다
// 등급(2026-11-03 사용자): 2026(없으면 마지막 시즌) 등급이 S+·S일 때만 그 글자, 아니면 ''. 목록류에서는 S+·S만 보인다.
// 등급 계산은 선수 페이지와 같은 lib/grade.ts(타자·선발은 WAR, 구원투수는 WAR 기반 + WPA 보너스). 표본 적음·등급 없음은 ''
type Hex = { grade: string | null; war: number | null; gwpa?: number | null };
type Player = { years: number[]; hex: Record<string, Hex>; rows: { season: number; war: number | null }[] };
const sum = (vals: number[]) => (vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) * 100) / 100 : null);
export function extras(id: string): [string, number | null, number | null] {
  const f = join(process.cwd(), 'src/data/players', `${id}.json`);
  if (!existsSync(f)) return ['', null, null];
  const p: Player = JSON.parse(readFileSync(f, 'utf8'));
  const key = p.hex['2026'] ? '2026' : p.years.map(String).filter((y) => p.hex[y]).at(-1);
  const wars = (from: number, to: number) => sum(p.rows.filter((r) => r.season >= from && r.season <= to && r.war != null).map((r) => r.war!));
  return [topGradeOf(key ? p.hex[key] : undefined), wars(2026, 2026), wars(2010, 2026)];
}

export function GET() {
  const rows = (index as unknown[][]).map((r) => [...r, ...extras(r[0] as string)]);
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
