import { listCakes } from '@/lib/cakes';
import { CakesManager } from '@/components/admin/CakesManager';

export default async function CakesPage() {
  return <CakesManager initial={await listCakes()} />;
}
