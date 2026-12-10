// 2027 FA 명단 계산(FA 현황판 /fa/와 홈 FA 판이 같이 쓴다, 2026-12-10).
// 명단·계약·2026 연봉은 src/data/fa-2027.json(계약은 scripts/fa_watch.py가 서버 DB와 맞춰 쓴다: contract 문구, signed 팀·총액).
// 예상 총액은 모두 4년 기준(2026-12-10 사용자): 글의 예상 연평균 × 4.
//   연평균 = 봄데연구소 예상(fa.bomde·price.bomde·미리보기 bomde) ÷ 그 예상의 계약 기간, 봄데연구소 예상이 없으면 모델 연평균(글 price.aav, 글도 없으면 src/data/fa-2027-model.json).
//   글이 2·3년으로 본 선수(양의지·문승원·최재훈·전병우·김상수 등)는 글의 숫자와 다르다 → 화면에 4년 환산이라고 적는다.
// 보상(원소속 구단에 주는 것, 2026 연봉 기준. 등급 규정은 2027-fa-preview.json grade_rule):
//   A = 연봉 200% + 보호 20인 밖 선수 1명, 또는 300% / B = 100% + 25인 밖 1명, 또는 200% / C = 150%(선수 없음)
import { publishedPosts } from './posts';
import { url } from './site';
import roster from '../data/fa-2027.json';
import preview from '../data/posts/2027-fa-preview.json';
import fill from '../data/fa-2027-model.json'; // 글·미리보기 예상이 없는 선수의 모델 연평균(2026-12-10 사용자: 같은 기준으로 다 채움)

type Signed = { team: string; years: number; plus: number; total: number; date: string };
type Row = { id: string; name: string; team: string; grade: string; pred: number | null; salary: number; contract?: string | null; signed?: Signed | null };

const raw = import.meta.glob('../content/posts/2027-fa-*.mdx', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
const data = import.meta.glob('../data/posts/2027-fa-*.json', { eager: true, import: 'default' }) as Record<string, any>;
const pv = new Map((preview.players as { name: string; years: number; bomde: number }[]).map((p) => [p.name, p]));
const r1 = (n: number) => Math.round(n * 10) / 10;

export const RULE = preview.grade_rule as { A: { protect: number; pct_with: number; pct_only: number }; B: { protect: number; pct_with: number; pct_only: number }; C: { pct_only: number } };
/** 보상: withPlayer = 선수 1명과 같이 줄 때 금액(C는 null), only = 돈으로만 줄 때 금액(억) */
export function compensation(grade: string, salary: number) {
  if (grade === 'A' || grade === 'B') {
    const g = RULE[grade];
    return { withPlayer: r1(salary * g.pct_with / 100), protect: g.protect, only: r1(salary * g.pct_only / 100) };
  }
  return { withPlayer: null, protect: null, only: r1(salary * RULE.C.pct_only / 100) };
}

export async function faPlayers() {
  const posts = (await publishedPosts()).filter((p) => p.id.startsWith('2027-fa-'));
  return (roster as Row[]).map((p) => {
    const article = posts.find((x) => x.id !== '2027-fa-preview' && (x.data.thumb?.player === p.name || x.data.tags.includes(p.name)));
    const slug = article?.id ?? '2027-fa-preview';
    const d = article ? data[`../data/posts/${slug}.json`] : null;
    // 봄데연구소 예상과 그 기간 → 연평균. 없으면 모델 연평균
    const mine: [number, number] | null = d?.fa?.bomde ? [d.fa.bomde, d.fa.years ?? 4]
      : d?.price?.bomde ? [d.price.bomde, d.price.years ?? 4]
      : pv.get(p.name) ? [pv.get(p.name)!.bomde, pv.get(p.name)!.years] : null;
    const aav: number | null = mine ? mine[0] / mine[1] : (d?.price?.aav ?? (fill.players as Record<string, { aav: number }>)[p.name]?.aav ?? null);
    const pred = aav == null ? null : mine ? r1(aav * 4) : (d?.price?.total4 ?? r1(aav * 4)); // 모델 4년 값이 글에 있으면 그 값(반올림 차이 방지)
    const source = raw[`../content/posts/${slug}.mdx`] ?? '';
    const ids: string[] = article?.data.youtube.map((v: { id: string }) => v.id) ?? [];
    for (const m of source.matchAll(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/g)) ids.push(m[1]);
    // 영상은 선수별 글에서만 가져온다(시장 전체 영상의 잘못된 선수 대응 방지).
    const videos = article ? [...new Set(ids)] : [];
    return { id: p.id, name: p.name, team: p.team, grade: p.grade, pred, model: !mine && aav != null,
      salary: p.salary, comp: compensation(p.grade, p.salary),
      contract: p.contract ?? null, signed: p.signed ?? null,
      href: url(`posts/${slug}`), playerHref: url(`players/${p.id}`), videos };
  }).sort((a, b) => (b.pred ?? -1) - (a.pred ?? -1));
}
export type FaPlayer = Awaited<ReturnType<typeof faPlayers>>[number];
