// 글이 아닌 페이지 링크 미리보기: /og/page/<이름>.png (2026-11-30 사용자 D안). 목록·경로 대응은 lib/og-pages.ts
import type { APIContext } from 'astro';
import { PAGE_OGS, type PageOg } from '../../../lib/og-pages';
import { ogPagePng } from '../../../lib/og';

export function getStaticPaths() {
  return PAGE_OGS.map((o) => ({ params: { name: o.name }, props: { o } }));
}

export async function GET({ props }: APIContext) {
  const png = await ogPagePng((props as { o: PageOg }).o);
  return new Response(png as BodyInit, { headers: { 'Content-Type': 'image/png' } });
}
