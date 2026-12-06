// 오늘의 봄데연구소 선수빙고(2026-11-29). 홈 블록(components/Bingo.astro)이 브라우저에서 쓴다.
// 하루 문제 = /bingo/<YYYY-MM-DD>.json(src/data/bingo/, scripts/make_bingo.py가 120일치를 미리 만든다). 날짜는 한국시간 기준.
// 진행·결과는 localStorage(KEY + 날짜), 참여한 날 목록은 DAYS_KEY(연속 참여일 계산).

export type Cond = { id: string; label: string; note: string };
export type Cell = { n: number; h: string[]; ex: [string, string, number][] };
export type Day = { date: string; round?: number; no: number; teams: string[]; conds: Cond[]; cells: Cell[] };
// g = 시도 [칸번호(1~9), 선수id, 맞음 1/0], f = 맞힌 칸 {칸번호: [선수id, 이름]}
export type State = { g: [number, string, 0 | 1][]; f: Record<string, [string, string]>; done: boolean };

const KEY = 'bomde-bingo26b:';
const DAYS_KEY = 'bomde-bingo:days';

export function kstDate(offset = 0): string {
  return new Date(Date.now() + 9 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10);
}

export async function loadDay(base: string, date: string): Promise<Day[] | null> {
  try {
    const r = await fetch(`${base}bingo/${date}.json`);
    if (!r.ok) return null;
    const data = await r.json();
    return Array.isArray(data.rounds) ? data.rounds : [{ ...data, round: 1 }];
  } catch {
    return null;
  }
}

export function loadState(date: string, round = 1): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY + date + (round === 1 ? '' : `:${round}`)) ?? 'null');
    if (s && Array.isArray(s.g) && s.f) return s as State;
  } catch { /* 깨진 값은 새로 시작 */ }
  return { g: [], f: {}, done: false };
}

export function saveState(date: string, s: State, round = 1): void {
  try {
    localStorage.setItem(KEY + date + (round === 1 ? '' : `:${round}`), JSON.stringify(s));
    const days: string[] = JSON.parse(localStorage.getItem(DAYS_KEY) ?? '[]');
    if (!days.includes(date)) localStorage.setItem(DAYS_KEY, JSON.stringify([...days, date].sort().slice(-400)));
  } catch { /* 사생활 모드 등: 저장 없이 진행 */ }
}

// 연속 참여일: 오늘(했으면) 또는 어제부터 거슬러 하루도 빠지지 않은 날 수
export function streak(): number {
  let days: string[] = [];
  try { days = JSON.parse(localStorage.getItem(DAYS_KEY) ?? '[]'); } catch { /* 없음 */ }
  const set = new Set(days);
  let i = set.has(kstDate()) ? 0 : -1, n = 0;
  while (set.has(kstDate(i))) { n++; i--; }
  return n;
}

export const hits = (s: State) => Object.keys(s.f).length;

// 가로 3·세로 3·대각선 2 중 세 칸이 다 맞은 줄 수
const LINES = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [1, 4, 7], [2, 5, 8], [3, 6, 9], [1, 5, 9], [3, 5, 7]];
export const lines = (s: State) => LINES.filter((l) => l.every((c) => s.f[c])).length;

// 시도 횟수는 제한하지 않는다(2026-11-29 사용자). 9칸을 다 맞히거나 '결과 보기'를 누르면 끝
export const isOver = (s: State) => s.done || hits(s) === 9;

export async function hash(date: string, cell: number, id: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${date}|${cell}|${id}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
}

// 공유 문구의 색 네모는 사용자 허용(화면 아이콘으로는 이모지를 쓰지 않는다)
export function shareText(d: Day, s: State): string {
  const rows = [0, 1, 2].map((r) => [1, 2, 3].map((c) => (s.f[r * 3 + c] ? '🟦' : '⬜')).join('')).join('\n');
  const n = lines(s), md = `${Number(d.date.slice(5, 7))}/${Number(d.date.slice(8, 10))}`;
  return `⚾ 봄데연구소 선수빙고 ${md} ${d.round ?? 1}판\n9칸 중 ${hits(s)}칸 맞힘${n ? `, 빙고 ${n}줄` : ''}\n\n${rows}\n\n너는 몇 칸? https://bomdelab.com/#bingo`;
}

export const ev = (n: string, d?: string) => (window as unknown as { bomdeEvent?: (n: string, d?: string) => void }).bomdeEvent?.(n, d);
