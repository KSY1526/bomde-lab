// 글 본문 선수 이름 → 선수 페이지 링크(2026-11-29). 빌드 때 렌더된 본문 HTML 문자열을 후처리한다(정적 HTML에 링크가 남게).
// - 대상: 문단(p)·목록(li) 안 글자만. 제목(h1~h6)·이미 링크·코드·표 전체·그림(figure/figcaption)·각주(sup, section.footnotes)·svg·script·style은 건드리지 않는다
// - 선수당 첫 등장 1회만. 긴 이름부터 맞추고, 앞은 글자 경계, 뒤는 글자 경계 또는 조사 첫 글자("김도영은", "원태인의")
// - 링크 대상 선수는 호출하는 쪽이 준다(post-players.ts playersOfPost가 고른 선수만, 동명이인 처리 포함)
// 순수 함수라 node로 바로 시험할 수 있다(import 없음).

export type LinkTarget = { id: string; name: string; href: string };

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const SKIP = new Set(['a', 'code', 'pre', 'kbd', 'samp', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'figure', 'figcaption', 'sup', 'svg', 'button', 'label', 'summary', 'textarea', 'select', 'option', 'dl']);
const BODY = new Set(['p', 'li']);
// 이름 바로 뒤에 와도 되는 조사·어미 첫 글자(은/는/이/가/을/를/의/와/과/도/만/에(게·서)/께/(으)로/나/랑/보다/처럼/까지/부터/조차/마저/뿐/밖에/다/였/라/며/고/야/지/한테)
const JOSA = '은는이가을를의와과도만에께로으나랑보처까부조마뿐밖다였라며고야지한';
const WORD = '가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function linkPlayers(html: string, targets: LinkTarget[]): string {
  const byName = new Map<string, LinkTarget>();
  for (const t of targets) if (t.name && !byName.has(t.name)) byName.set(t.name, t);
  if (byName.size === 0) return html;
  const names = [...byName.keys()].sort((a, b) => b.length - a.length);
  const re = new RegExp(`(?<![${WORD}])(${names.map(esc).join('|')})(?=[${JOSA}]|[^${WORD}]|$)`, 'g');
  const done = new Set<string>();

  // 주석·script/style 통째·태그·글자로 나눈다
  const token = /<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/?[A-Za-z][^>]*>|[^<]+|</g;
  const stack: { tag: string; skip: boolean; body: boolean }[] = [];
  let skipDepth = 0;
  let bodyDepth = 0;
  let out = '';
  for (const m of html.matchAll(token)) {
    const s = m[0];
    if (s[0] === '<' && s.length > 1 && s[1] !== '!' && !m[1]) {
      const close = s[1] === '/';
      const tag = (s.match(/^<\/?([A-Za-z][\w:-]*)/)?.[1] ?? '').toLowerCase();
      if (close) {
        const at = stack.map((x) => x.tag).lastIndexOf(tag);
        if (at >= 0) {
          for (const x of stack.splice(at)) { if (x.skip) skipDepth--; if (x.body) bodyDepth--; }
        }
      } else if (!VOID.has(tag) && !s.endsWith('/>')) {
        const skip = SKIP.has(tag) || (tag === 'section' && /\b(data-footnotes|class="[^"]*\bfootnotes\b)/.test(s));
        const body = BODY.has(tag);
        stack.push({ tag, skip, body });
        if (skip) skipDepth++;
        if (body) bodyDepth++;
      }
      out += s;
      continue;
    }
    if (s[0] === '<' || skipDepth > 0 || bodyDepth === 0 || done.size === byName.size) { out += s; continue; }
    out += s.replace(re, (name) => {
      if (done.has(name)) return name;
      done.add(name);
      const t = byName.get(name)!;
      return `<a href="${attr(t.href)}" data-plink="${attr(t.id)}">${name}</a>`;
    });
  }
  return out;
}
