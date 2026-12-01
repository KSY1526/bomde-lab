// 2026 골든글러브 예측 계산(골든글러브 페이지와 홈 바로가기 판이 같이 쓴다, 2026-12-01).
// 숫자는 칼럼 '2026 골든글러브, 열 자리의 주인은 누구일까'와 같은 스냅샷(src/data/posts/2026-10-20-golden-glove.json).
// 예상 수상자·경쟁자는 칼럼 '필자의 예측' 표 그대로. 치열한 정도 = 예상 수상자 WAR − 가장 강한 경쟁자 WAR
// (박빙 0.5 미만·역전 포함, 우세 0.5~1.5, 확실 1.5 이상). 단 외야 세 자리는 WAR 차이와 무관하게 '우세'로 고정
// (2026-12-01 사용자 결정: 외야는 WAR만으로 수상하지 않는다). 차이 숫자 표시는 그대로 둔다.
import d from '../data/posts/2026-10-20-golden-glove.json';

export const gg = d;
export type R = { id: string; name: string; team: string; war: number; wrc_plus?: number; ops?: number; era?: number; so?: number };
const idx = new Map<string, R>([...d.bat, ...d.pit].map((r: any) => [r.name, r as R]));
const get = (n: string) => { const r = idx.get(n); if (!r) throw new Error(`골든글러브 데이터에 없는 선수: ${n}`); return r; };

type Pos = { key: string; label: string; short: string; kind: 'b' | 'p'; win: string[]; riv: string[] };
const POS: Pos[] = [
  { key: 'p', label: '투수', short: '투수', kind: 'p', win: ['곽빈'], riv: ['고영표', '올러', '네일'] },
  { key: 'c', label: '포수', short: '포수', kind: 'b', win: ['허인서'], riv: ['김형준'] },
  { key: '1b', label: '1루수', short: '1루', kind: 'b', win: ['오스틴'], riv: ['데이비슨', '디아즈'] },
  { key: '2b', label: '2루수', short: '2루', kind: 'b', win: ['박민우'], riv: ['류지혁'] },
  { key: 'ss', label: '유격수', short: '유격', kind: 'b', win: ['박성한'], riv: ['김주원', '박찬호'] },
  { key: '3b', label: '3루수', short: '3루', kind: 'b', win: ['김도영'], riv: ['노시환', '허경민'] },
  { key: 'dh', label: '지명타자', short: '지명', kind: 'b', win: ['강백호'], riv: ['최형우'] },
  { key: 'of', label: '외야수', short: '외야', kind: 'b', win: ['구자욱', '힐리어드', '레이예스'], riv: ['최원준', '나성범'] },
];
export type Lv = { k: 'close' | 'lead' | 'sure'; t: string };
const LEAD: Lv = { k: 'lead', t: '우세' };
const byGap = (g: number): Lv => (g >= 1.5 ? { k: 'sure', t: '확실' } : g >= 0.5 ? LEAD : { k: 'close', t: '박빙' });
// 외야 예외(2026-12-01 사용자 결정): 외야 세 자리는 계산과 무관하게 '우세'
const level = (key: string, g: number): Lv => (key === 'of' ? LEAD : byGap(g));
const RANK = { close: 0, lead: 1, sure: 2 } as const;

export const rows = POS.map((p) => {
  const win = p.win.map(get), riv = p.riv.map(get);
  const top = Math.max(...riv.map((r) => r.war));
  const gap = Math.min(...win.map((r) => r.war)) - top; // 외야는 세 번째 자리 기준
  return { ...p, winR: win, rivR: riv, gap, lv: level(p.key, gap), topRiv: riv.find((r) => r.war === top)! };
});
export type Row = (typeof rows)[number];
// '치열한 자리부터': 치열한 정도(박빙→우세→확실) 순, 같은 정도 안에서는 차이가 작은 순
export const byClose = [...rows].sort((a, b) => RANK[a.lv.k] - RANK[b.lv.k] || a.gap - b.gap);

// 필드 명찰 자리(시안 A 좌표, %). 외야는 선수마다 하나씩, 차이는 그 선수 WAR − 외야 경쟁자 최고 WAR
const of = rows.find((r) => r.key === 'of')!;
export const plates = [
  { r: of, who: of.winR[0], x: 20, y: 26.4 },
  { r: of, who: of.winR[1], x: 50, y: 8.7 },
  { r: of, who: of.winR[2], x: 80, y: 26.4 },
  ...([['ss', 33.5, 45.2], ['2b', 66.5, 45.2], ['3b', 15.5, 65.1], ['p', 50, 65.1], ['1b', 84.5, 65.1], ['c', 50, 93.2]] as const)
    .map(([k, x, y]) => { const r = rows.find((z) => z.key === k)!; return { r, who: r.winR[0], x, y }; }),
].map((p) => { const g = p.who.war - p.r.topRiv.war; return { ...p, g, lv: level(p.r.key, g) }; });
export const dh = rows.find((r) => r.key === 'dh')!;
// 자리 수로 센다(외야 세 자리는 선수마다). 열 자리 합이 10
export const count = (k: Lv['k']) => [...plates.map((p) => p.lv.k), dh.lv.k].filter((x) => x === k).length;
