import { adminRoute } from '@/lib/api';
import { stats, type Range } from '@/lib/analytics';
import { json } from '@/lib/security';

const RANGES: Range[] = ['day', 'week', 'month', 'year'];

export const GET = adminRoute((req) => {
  const q = req.nextUrl.searchParams.get('range') as Range;
  return json(stats(RANGES.includes(q) ? q : 'week'));
});
