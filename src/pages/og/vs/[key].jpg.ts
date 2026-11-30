// 두 선수 비교 공유 썸네일: /og/vs/<id1>-<id2>.jpg (2026-11-30). 조합은 lib/vs.ts, 그림은 lib/og.ts ogVsPng
import type { APIContext } from 'astro';
import sharp from 'sharp';
import { vsPairs, type VsPair } from '../../../lib/vs';
import { ogVsPng } from '../../../lib/og';

export function getStaticPaths() {
  return vsPairs().map((v) => ({ params: { key: v.key }, props: { v } }));
}

export async function GET({ props }: APIContext) {
  const { a, b } = (props as { v: VsPair }).v;
  const jpg = await sharp(ogVsPng(a, b)).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Response(jpg as BodyInit, { headers: { 'Content-Type': 'image/jpeg' } });
}
