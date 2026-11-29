// 선수빙고 하루 문제(src/data/bingo/<날짜>.json, scripts/make_bingo.py). 홈 선수빙고 블록(components/Bingo.astro)이 한국시간 오늘 날짜로 받는다.
// 정답은 칸별 해시(sha256 "날짜|칸번호|선수id" 앞 12자)와 대표 3명뿐이라 그대로 내보낸다.
const days = import.meta.glob<{ default: unknown }>('../../data/bingo/*.json', { eager: true });

export function getStaticPaths() {
  return Object.keys(import.meta.glob('../../data/bingo/*.json')).map((f) => ({ params: { day: f.split('/').pop()!.replace('.json', '') } }));
}

export function GET({ params }: { params: { day: string } }) {
  const d = days[`../../data/bingo/${params.day}.json`];
  return new Response(JSON.stringify(d?.default ?? null), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
