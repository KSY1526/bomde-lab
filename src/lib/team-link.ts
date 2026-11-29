// 팀 이름 → 그 팀 선수 순위 주소(2026-11-30). 순위표·팀 표·선수 페이지가 같이 쓴다. 팀 이름은 데이터에서 이미 지금 이름으로 통일돼 있다
import { url } from './site';
import { SEASON } from './home';

export const TEAMS = ['KIA', '삼성', 'LG', '두산', 'KT', 'SSG', '롯데', '한화', 'NC', '키움'];

export const rankingsUrl = (season: number) => (season === SEASON ? url('rankings') : url(`rankings/${season}`));

export const teamRankHref = (team: string, season: number, kind: 'b' | 'p' = 'b') =>
  `${rankingsUrl(season)}?team=${encodeURIComponent(team)}${kind === 'p' ? '#pitchers' : ''}`;
