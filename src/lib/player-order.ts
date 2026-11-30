// 선수 이름 검색 후보 순서(2026-11-29 사용자). 선수 검색창(머리말 통합 검색 포함)·비교 페이지·선수빙고가 같이 쓴다.
// 묶음: ① 입력한 이름과 정확히 같은 선수 ② 이름이 입력 글자로 시작하는 선수 ③ 나머지(이름 중간에 든 선수 등)
//   (2026-11-30 3차: '이'를 치면 레이예스·화이트가 이씨보다 먼저 나오던 문제)
// 각 묶음 안: 2026 기록이 있는 선수 2026 WAR 높은 순 → 2026 기록이 없는 선수 2010년 이후 통산 WAR 합 높은 순. WAR가 없으면 맨 뒤.
// first(선택): 그보다 먼저 볼 조건(빙고: 그 칸 팀에서 뛴 선수 먼저).
// 색인 /player-index.json 줄: r[1] 이름, r[6] 마지막 시즌, r[11] 2026 WAR, r[12] 통산 WAR 합(pages/player-index.json.ts가 붙임)
type Row = readonly unknown[];

export function byQuery(words: string[], first?: (r: Row) => boolean) {
  const group = (r: Row) => {
    const n = r[1] as string;
    return words.includes(n) ? 0 : words.some((w) => n.startsWith(w)) ? 1 : 2;
  };
  return (a: Row, b: Row): number => {
    if (first) { const f = Number(first(b)) - Number(first(a)); if (f) return f; }
    const g = group(a) - group(b);
    if (g) return g;
    const na = (a[6] as number) >= 2026, nb = (b[6] as number) >= 2026;
    if (na !== nb) return na ? -1 : 1;
    const i = na ? 11 : 12;
    const x = a[i] as number | null | undefined, y = b[i] as number | null | undefined;
    if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
    return y - x;
  };
}
