// 미리 만든 두 선수 비교 조합 목록(비교 화면 '링크 보내기'가 주소를 고를 때 읽는다, 2026-11-30)
import { vsPairs } from '../../../lib/vs';
export function GET() {
  return new Response(JSON.stringify(vsPairs().map((v) => v.key)), { headers: { 'Content-Type': 'application/json' } });
}
