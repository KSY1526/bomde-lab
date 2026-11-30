// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { isThinPlayer } from './src/lib/thin-player.mjs';

// sitemap lastmod: 글 frontmatter의 updated(없으면 date). 검색엔진이 다시 수집할 때 참고한다 (2026-10-16)
const POSTS_DIR = new URL('./src/content/posts/', import.meta.url);
const lastmod = Object.fromEntries(
  readdirSync(POSTS_DIR)
    .filter((f) => /\.mdx?$/.test(f))
    .map((f) => {
      const fm = readFileSync(new URL(f, POSTS_DIR), 'utf8').split('---')[1] ?? '';
      const get = (k) => fm.match(new RegExp(`^${k}:\\s*["']?([0-9-]{10})`, 'm'))?.[1];
      return [f.replace(/\.mdx?$/, ''), get('updated') ?? get('date')];
    }),
);

// 검색 제외 선수(src/lib/thin-player.mjs)는 사이트맵에서도 뺀다(2026-11-30)
const PLAYERS_DIR = new URL('./src/data/players/', import.meta.url);
const thinIds = new Set(existsSync(PLAYERS_DIR)
  ? readdirSync(PLAYERS_DIR).filter((f) => f.endsWith('.json'))
    .filter((f) => isThinPlayer(JSON.parse(readFileSync(new URL(f, PLAYERS_DIR), 'utf8')))).map((f) => f.replace('.json', ''))
  : []);

// GitHub Pages + 개인 도메인 https://bomdelab.com (2026-10-18). 옛 주소 ksy1526.github.io/bomde-lab/... 는 GitHub가 같은 경로로 301 이동시킨다
export default defineConfig({
  site: 'https://bomdelab.com',
  trailingSlash: 'always',
  // 선수빙고 상세 페이지는 없애고 홈 블록에서 한다(2026-11-29 사용자). 이미 공유된 /bingo/ 링크는 홈 블록으로. sitemap에서는 뺀다
  redirects: { '/bingo': '/#bingo' },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !page.endsWith('/bingo/') && !thinIds.has(page.match(/\/players\/(\d+)\/$/)?.[1] ?? ''),
      serialize(item) {
        const slug = item.url.match(/\/posts\/([^/]+)\/$/)?.[1];
        if (slug && lastmod[slug]) item.lastmod = lastmod[slug];
        return item;
      },
    }),
  ],
});
