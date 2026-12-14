// Server ishga tushganda bir marta: .env, baza, admin, boshlang'ich tortlar va zaxira nusxa.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { ensureAdmin, cleanupSessions } = await import('./lib/auth');
  const { seedCakes } = await import('./lib/cakes');
  const { pruneEvents } = await import('./lib/analytics');
  const { backupDatabase, removeOrphanImages } = await import('./lib/maintenance');

  ensureAdmin();
  await seedCakes();

  const hourly = async () => {
    try {
      cleanupSessions();
      pruneEvents();
      await backupDatabase();
      await removeOrphanImages();
    } catch (e) {
      console.error('[gsh] xizmat vazifasi xatosi', e);
    }
  };
  await hourly();
  const t = setInterval(hourly, 60 * 60 * 1000);
  t.unref?.();
}
