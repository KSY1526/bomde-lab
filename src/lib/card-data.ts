// 공유 카드에 쓸 선수 값(2026-11-29). 선수 페이지(카드 공유 버튼)와 링크 미리보기 그림(og/players)이 같은 규칙을 쓴다.
import { gradeOf, type GradeHex } from './grade';
import type { CardData } from './player-card';

type CardPlayer = {
  id: string; name: string; kind: 'b' | 'p'; team: string; no: string | null; pos: string;
  height: number | null; weight: number | null; left: boolean; years: number[];
  hex: Record<string, GradeHex & { type: string; vals: [string, number, string][] }>;
  rows: Record<string, any>[];
};

/** 화면의 연도 버튼과 상관없이 등급이 있는 가장 최근 시즌. 없으면(표본 적음뿐) null → 버튼을 두지 않는다 */
export function cardDataOf(p: CardPlayer): CardData | null {
  const season = p.years.map(String).filter((k) => p.hex[k] && ![null, '표본 적음'].includes(gradeOf(p.hex[k]))).at(-1);
  if (!season) return null;
  const h = p.hex[season];
  const team: string = p.rows.find((x) => String(x.season) === season)?.team || p.team;
  return {
    id: p.id, name: p.name, kind: p.kind, pos: p.pos, height: p.height, weight: p.weight, left: p.left,
    team, no: team === p.team ? p.no : null, // 지금과 다른 팀 시절이면 지금 등번호는 쓰지 않는다
    season, grade: gradeOf(h)!, type: h.type, war: h.war, vals: h.vals,
  };
}

/** 링크 미리보기를 카드 그림으로 만드는 시즌(빌드 시간 때문에 지금 시즌만) */
export const OG_CARD_SEASON = '2026';
