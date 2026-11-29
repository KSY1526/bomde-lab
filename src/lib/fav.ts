// 관심 선수·최근 본 선수(2026-11-30 사용자). 이 브라우저(localStorage)에만 둔다.
export type FavPlayer = { id: string; name: string; team: string };

const read = <T>(key: string): T[] => {
  try { const v = JSON.parse(localStorage.getItem(key) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};
const write = (key: string, v: unknown[]) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* 저장소가 막혀 있으면 이번 화면에서만 */ } };

const FAV = 'bomde.fav', RECENT = 'bomde.recent';
export const favs = () => read<FavPlayer>(FAV);
export const recents = () => read<FavPlayer>(RECENT);
export const setFav = (p: FavPlayer, on: boolean) => {
  const rest = favs().filter((x) => x.id !== p.id);
  write(FAV, on ? [p, ...rest] : rest);
};
export const addRecent = (p: FavPlayer) => write(RECENT, [p, ...recents().filter((x) => x.id !== p.id)].slice(0, 8));

// 숫자 장부(선수 id 목록): counted = 이 브라우저가 이미 1을 올림(다시 올리지 않는다), off = 직접 뺌(서버에 남은 좋아요로 되살리지 않는다)
export const marked = (key: 'counted' | 'off', id: string) => read<string>(`${FAV}.${key}`).includes(id);
export const mark = (key: 'counted' | 'off', id: string, on: boolean) => {
  const rest = read<string>(`${FAV}.${key}`).filter((x) => x !== id);
  write(`${FAV}.${key}`, on ? [...rest, id] : rest);
};
