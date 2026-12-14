import { listCakes } from '@/lib/cakes';
import { CakesManager } from '@/components/admin/CakesManager';

export default function CakesPage() {
  return <CakesManager initial={listCakes()} />;
}
