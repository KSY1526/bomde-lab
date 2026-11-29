// 터치 기기에서 용어 설명 보기(2026-11-30): [data-tip]을 누르면 바로 아래에 이름+설명 상자. 다른 곳을 누르거나 밀면 닫힌다.
// PC(마우스)는 title로 이미 보이므로 아무것도 하지 않는다. 설명 글은 표에 원래 있던 title 그대로. 모양은 global.css .termtip
let on = false;

export function termTips() {
  if (on || !matchMedia('(hover: none)').matches) return;
  on = true;
  let box: HTMLDivElement | null = null;
  let from: Element | null = null;
  const close = () => { box?.remove(); box = null; from = null; };
  document.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tip]');
    if (!el) { if (!box?.contains(e.target as Node)) close(); return; }
    const same = from === el;
    close();
    if (same) return;
    from = el;
    box = document.createElement('div');
    box.className = 'termtip';
    box.setAttribute('role', 'status');
    const b = document.createElement('b');
    b.textContent = el.textContent;
    box.append(b, document.createTextNode(el.dataset.tip!));
    document.body.append(box);
    const r = el.getBoundingClientRect(), w = box.offsetWidth;
    box.style.left = `${scrollX + Math.max(8, Math.min(r.left + r.width / 2 - w / 2, document.documentElement.clientWidth - w - 8))}px`;
    box.style.top = `${scrollY + r.bottom + 6}px`;
  });
  // 정렬하면서 표가 다시 그려져도 머리글 자리는 그대로라 상자는 두고, 손가락으로 밀면 닫는다
  document.addEventListener('touchmove', close, { passive: true });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}
