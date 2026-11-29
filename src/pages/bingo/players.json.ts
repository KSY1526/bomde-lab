// 선수빙고 결과판의 작은 실루엣 값(2026-11-29). 2026년에 뛴 선수 전원 {id: [투수 1/0, 키, 몸무게, 등번호, 좌 1/0]}.
// 정답만 추리지 않고 전원을 담아 어느 칸 정답인지 드러나지 않는다. 결과 화면에서만 받는다.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import index from '../../data/player-index.json';

export function GET() {
  const out: Record<string, [0 | 1, number, number, string, 0 | 1]> = {};
  for (const r of index as unknown[][]) {
    if (r[6] !== 2026) continue;
    const f = join(process.cwd(), 'src/data/players', `${r[0]}.json`);
    if (!existsSync(f)) continue;
    const p: { kind: 'b' | 'p'; height?: number | null; weight?: number | null; no?: string | null; left?: boolean } = JSON.parse(readFileSync(f, 'utf8'));
    out[r[0] as string] = [p.kind === 'p' ? 1 : 0, p.height ?? 0, p.weight ?? 0, p.no ?? '', p.left ? 1 : 0];
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
