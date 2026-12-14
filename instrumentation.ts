// Server ishga tushganda bir marta: baza jadvallari, admin, boshlang'ich tortlar va xizmat vazifalari.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { ensureAdmin, cleanupSessions } = await import('./lib/auth');
  const { seedCakes } = await import('./lib/cakes');
  const { pruneEvents } = await import('./lib/analytics');
  const { backupDatabase, removeOrphanImages } = await import('./lib/maintenance');

  // Xato bo'lsa ham server yiqilmasin — sabab logda ko'rinadi, sahifa esa tushunarli xabar beradi
  try {
    await ensureAdmin();
    await seedCakes();
  } catch (e) {
    console.error('[gsh] ishga tushirishda xato:', (e as Error).message);
    return;
  }

  const chores = async () => {
    try {
      await cleanupSessions();
      await pruneEvents();
      await backupDatabase();
      await removeOrphanImages();
    } catch (e) {
      console.error('[gsh] xizmat vazifasi xatosi', e);
    }
  };
  if (process.env.VERCEL) { void chores(); return; } // serverless: har ishga tushishda bir marta
  await chores();
  const t = setInterval(chores, 60 * 60 * 1000);
  t.unref?.();
}
