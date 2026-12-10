// 2027 FA 명단 계산(FA 현황판 /fa/와 홈 FA 판이 같이 쓴다, 2026-12-10).
// 명단·계약은 src/data/fa-2027.json(계약은 scripts/fa_watch.py가 서버 DB와 맞춰 쓴다: contract 문구, signed 팀·총액).
// 예상 총액 = 그 선수 FA 글이 참조하는 JSON의 봄데연구소 예상(fa.bomde·price.bomde), 없으면 글에서 쓴 계약 기간의 모델 값, 그래도 없으면 명단의 pred.
import { publishedPosts } from './posts';
import { url } from './site';
import roster from '../data/fa-2027.json';

type Signed = { team: string; years: number; plus: number; total: number; date: string };
type Row = { id: string; name: string; team: string; grade: string; pred: number | null; contract?: string | null; signed?: Signed | null };

const raw = import.meta.glob('../content/posts/2027-fa-*.mdx', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
const data = import.meta.glob('../data/posts/2027-fa-*.json', { eager: true, import: 'default' }) as Record<string, any>;
// 해당 글에서 사용한 계약 기간. 금액은 글이 참조하는 JSON에서 읽는다.
const periods: Record<string, number> = { '문승원': 2, '최재훈': 2, '전병우': 3, '박상원': 4, '박치국': 4 };

export async function faPlayers() {
  const posts = (await publishedPosts()).filter((p) => p.id.startsWith('2027-fa-'));
  return (roster as Row[]).map((p) => {
    const article = posts.find((x) => x.id !== '2027-fa-preview' && (x.data.thumb?.player === p.name || x.data.tags.includes(p.name)));
    const slug = article?.id ?? '2027-fa-preview';
    const d = data[`../data/posts/${slug}.json`];
    const years = periods[p.name];
    const estimate = article ? (d?.fa?.bomde ?? d?.price?.bomde ?? (years ? d?.price?.[`total${years}`] : null)) : null;
    const pred: number | null = estimate ?? p.pred;
    const source = raw[`../content/posts/${slug}.mdx`] ?? '';
    const ids: string[] = article?.data.youtube.map((v: { id: string }) => v.id) ?? [];
    for (const m of source.matchAll(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/g)) ids.push(m[1]);
    // 영상은 선수별 글에서만 가져온다(시장 전체 영상의 잘못된 선수 대응 방지).
    const videos = article ? [...new Set(ids)] : [];
    return { id: p.id, name: p.name, team: p.team, grade: p.grade, pred,
      source: estimate != null && !d?.price?.bomde && !d?.fa?.bomde ? '모델 예상' : '봄데연구소 예상',
      contract: p.contract ?? null, signed: p.signed ?? null,
      href: url(`posts/${slug}`), playerHref: url(`players/${p.id}`), videos };
  }).sort((a, b) => (b.pred ?? -1) - (a.pred ?? -1));
}
export type FaPlayer = Awaited<ReturnType<typeof faPlayers>>[number];
