// 선수 페이지 공유 썸네일: /og/players/<id>.jpg (2026-11-03, 2026-11-29 카드 그림으로 바꿈)
// 카드 공유 버튼이 있는 모든 선수(과거 시즌 포함, 2026-11-29 1,254명). 용량 때문에 JPG(한 장 약 90KB).
// 조건은 lib/card-data.ts에 있고 src/pages/players/[id].astro의 image 줄도 같은 것을 쓴다
import type { APIContext } from 'astro';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { cardDataOf } from '../../../lib/card-data';
import type { CardData } from '../../../lib/player-card';
import { ogCardPng } from '../../../lib/og';

export function getStaticPaths() {
  const dir = join(process.cwd(), 'src/data/players');
  const only = process.env.PLAYERS_ONLY?.split(',');
  return readdirSync(dir).filter((f) => f.endsWith('.json') && (!only || only.includes(f.slice(0, -5))))
    .flatMap((f) => {
      const card = cardDataOf(JSON.parse(readFileSync(join(dir, f), 'utf8')));
      return card ? [{ params: { id: f.slice(0, -5) }, props: { card } }] : [];
    });
}

export async function GET({ props }: APIContext) {
  const jpg = await sharp(ogCardPng((props as { card: CardData }).card)).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Response(jpg as BodyInit, { headers: { 'Content-Type': 'image/jpeg' } });
}
