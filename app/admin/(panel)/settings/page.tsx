import { getSettings } from '@/lib/settings';
import { SettingsForm } from '@/components/admin/SettingsForm';

export default function SettingsPage() {
  return <SettingsForm initial={getSettings()} />;
}
