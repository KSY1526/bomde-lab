// "카드 공유": 미리보기 창(링크 보내기 · 이미지 공유 · 이미지 저장). 그림은 SVG → 1080×1350 PNG. 버튼을 누를 때만 불러온다.
// 만드는 데 시간이 걸리면 iOS Safari가 share를 거부하므로, 다 만든 뒤 '공유' 버튼을 새로 누르게 한다.
import { cardSVG, type CardData } from './player-card';

const FONTS = ['Barlow+Condensed:ital,wght@0,700;1,800', 'Black+Han+Sans', 'IBM+Plex+Sans+KR:wght@600;700'];

const dataUrl = (b: Blob) => new Promise<string>((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(r.result as string);
  r.onerror = () => no(r.error);
  r.readAsDataURL(b);
});
async function get(u: string) {
  const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`${r.status} ${u}`);
  return r;
}

// <img>로 그리는 SVG는 페이지 글꼴을 못 쓴다. 카드에 나오는 글자만 받아(text=) data URI로 SVG 안에 넣는다
async function fontCss(svg: string): Promise<string> {
  const text = [...new Set([...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join('').replace(/&(amp|lt|gt|quot);/g, '&<>"'))].join('');
  const sheets = await Promise.all(FONTS.map(async (f) => (await get(`https://fonts.googleapis.com/css2?family=${f}&text=${encodeURIComponent(text)}`)).text()));
  let css = sheets.join('\n');
  const urls = [...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]))];
  const files = await Promise.all(urls.map(async (u) => dataUrl(await (await get(u)).blob())));
  urls.forEach((u, i) => { css = css.split(`url(${u})`).join(`url(${files[i]})`); });
  return css;
}

// 저장·공유 그림은 지금 보고 있는 화면 모드를 따른다(2026-11-30 사용자: 밝은 모드면 밝은 카드). 판정은 머리말 밝기 버튼(Base.astro)과 같다
const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };

export async function cardPng(d: CardData, light = !isDark()): Promise<Blob> {
  let svg = cardSVG(d, { light });
  const css = await fontCss(svg);
  svg = svg.replace('<style>', () => `<style>${css}`);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = 1080;
    cv.height = 1350;
    const g = cv.getContext('2d')!;
    // Safari는 SVG 안 글꼴이 늦게 풀려 첫 그림에 빠질 수 있다. 잠깐 뒤 한 번 더 그린다
    g.drawImage(img, 0, 0);
    await new Promise((ok) => setTimeout(ok, 250));
    g.clearRect(0, 0, 1080, 1350);
    g.drawImage(img, 0, 0);
    return await new Promise<Blob>((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('toBlob'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

const CSS = `
.cardbox{width:min(92vw,420px);max-height:92vh;max-height:92dvh;padding:12px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--text);text-align:center}
.cardbox::backdrop{background:rgb(0 0 0/.7)}
.cardbox img{display:block;width:auto;max-width:100%;max-height:calc(92vh - 170px);max-height:calc(92dvh - 170px);margin:0 auto}
.cardbox p{margin:28px 0;font-size:15px}
.cardbox div{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:10px}
.cardbox button{font:600 15px/1.4 var(--font);min-width:76px;min-height:40px;padding:6px 14px;border:1px solid var(--line);border-radius:var(--radius);background:transparent;color:var(--text);cursor:pointer}
.cardbox button:hover{border-color:var(--accent)}
.cardbox button[data-link]{flex-basis:100%;min-height:50px;font-size:17px;font-weight:700;border-color:var(--accent);background:var(--accent);color:var(--surface)}
.cardbox [data-msg]{margin:10px 0 0;font-size:14px;overflow-wrap:anywhere;user-select:all}
.cardbox [data-msg]:empty{margin:0}
.cardbox [hidden]{display:none}
`;

const made = new Map<string, Blob>(); // 같은 페이지에서 다시 열면 바로

export async function openCard(d: CardData, log: (name: string, detail?: string) => void): Promise<void> {
  if (!document.getElementById('cardbox-css')) {
    const s = document.createElement('style');
    s.id = 'cardbox-css';
    s.textContent = CSS;
    document.head.append(s);
  }
  const box = document.createElement('dialog');
  box.className = 'cardbox';
  box.setAttribute('aria-label', `${d.name} 선수 카드`);
  box.innerHTML = '<p role="status" data-wait>카드 만드는 중…</p><div><button type="button" data-link>링크 보내기</button><button type="button" data-share hidden>이미지 공유</button><button type="button" data-save hidden>이미지 저장</button><button type="button" data-close>닫기</button></div><p data-msg role="status"></p>';
  document.body.append(box);
  const q = <T extends HTMLElement>(s: string) => box.querySelector<T>(s)!;
  let url = '';
  box.addEventListener('close', () => { if (url) URL.revokeObjectURL(url); box.remove(); });
  q('[data-close]').addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  box.showModal();

  // 링크는 그림을 기다리지 않고 바로 보낼 수 있다. 받은 사람에게는 카드 미리보기 그림이 뜬다
  const link = `https://bomdelab.com/players/${d.id}/?from=card&v=2`;
  q('[data-link]').addEventListener('click', async () => {
    const msg = q('[data-msg]');
    msg.textContent = '';
    if (navigator.share) {
      try {
        await navigator.share({ title: `${d.name} ${d.season} 선수 카드`, url: link });
        log('card_share', 'link');
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return; // 손님이 공유 창을 닫음
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      msg.textContent = '링크를 복사했어요.';
      log('card_share', 'link');
    } catch {
      msg.textContent = link; // 복사도 막힌 환경: 주소를 보여 주고 직접 복사
    }
  });

  const light = !isDark();
  const key = `${d.id}-${d.season}-${light ? 'l' : 'd'}`;
  let blob = made.get(key);
  if (!blob) {
    try {
      blob = await cardPng(d, light);
    } catch (e) {
      console.error(e);
      q('[data-wait]').textContent = '카드를 만들지 못했어요. 잠시 뒤 다시 눌러 주세요.';
      return;
    }
    made.set(key, blob);
    log('card_make', d.season);
  }
  if (!box.isConnected) return; // 만드는 중에 닫음
  url = URL.createObjectURL(blob);
  const img = document.createElement('img');
  img.src = url;
  img.width = 1080;
  img.height = 1350;
  img.alt = `${d.name} ${d.season} 선수 카드, 등급 ${d.grade}`;
  img.style.height = 'auto';
  q('[data-wait]').replaceWith(img);

  const name = `bomdelab-${d.name.replace(/[\\/:*?"<>|\s]+/g, '-')}-${d.season}.png`;
  const save = () => {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    box.append(a);
    a.click();
    a.remove();
    log('card_share', 'save');
  };
  q('[data-save]').hidden = false;
  q('[data-save]').addEventListener('click', save);
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    q('[data-share]').hidden = false;
    q('[data-share]').addEventListener('click', async () => {
      try {
        await navigator.share({ files: [file] }); // 글·주소를 같이 넣으면 이미지가 빠지는 앱이 있어 파일만
        log('card_share', 'share');
      } catch (e) {
        if ((e as Error).name !== 'AbortError') save(); // 공유가 안 되는 환경은 저장
      }
    });
  }
}
