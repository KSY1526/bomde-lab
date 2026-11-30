// 검색 제외(noindex) 선수 기준(2026-11-30 사용자 위임 결정): 통산 타자 100타석·투수 30이닝 미만이면서 마지막 시즌이 2023년 이전.
// 구글이 선수 페이지를 시험 노출했다가 거둔 뒤, 내용이 아주 적은 페이지 수백 개가 사이트 평가를 깎지 않게 한다.
// 페이지는 그대로 두고 검색에만 안 나온다. 선수 페이지([id].astro)와 사이트맵(astro.config.mjs)이 같이 쓴다.
const outs = (ip) => { const [a, b = '0'] = String(ip ?? '0').split('.'); return Number(a || 0) * 3 + Number(b || 0); };
export const THIN_LAST_YEAR = 2023;
export function isThinPlayer(d) {
  const t = d.total ?? {};
  const last = Number((d.years ?? []).at(-1) ?? 0);
  const small = d.kind === 'b' ? (t.pa ?? 0) < 100 : outs(t.ip) < 90;
  return small && last <= THIN_LAST_YEAR;
}
