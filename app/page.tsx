import { connection } from 'next/server';
import { listCakes } from '@/lib/cakes';
import { getSettings } from '@/lib/settings';
import { isConfigError } from '@/lib/db';
import type { PublicCake } from '@/lib/client';
import { Intro } from '@/components/site/Intro';
import { Navbar } from '@/components/site/Navbar';
import { Hero } from '@/components/site/Hero';
import { CakeGrid } from '@/components/site/CakeGrid';
import { Bento, Cta, Footer, Marquee, SectionHead, Steps, Strip } from '@/components/site/Sections';
import { Tracker } from '@/components/site/Tracker';

export default async function HomePage() {
  await connection(); // har so'rovda yangi: CSP nonce + admin paneldagi o'zgarishlar darhol ko'rinadi
  let settings, list;
  try {
    [settings, list] = await Promise.all([getSettings(), listCakes(true)]);
  } catch (e) {
    console.error('[home]', e);
    if (!isConfigError(e)) throw e;
    return (
      <main className="grid min-h-svh place-items-center p-6 text-center">
        <div>
          <h1 className="font-serif text-4xl font-bold">Gulmira Sweet House</h1>
          <p className="mt-3 text-muted">Sayt tez orada ishga tushadi.</p>
        </div>
      </main>
    );
  }
  const cakes: PublicCake[] = list.map(({ visible: _v, sort: _s, ...c }) => c);

  return (
    <>
      <Intro />
      <Tracker />
      <Navbar telegram={settings.telegram} />
      <main>
        <Hero telegram={settings.telegram} />
        <Marquee names={cakes.length ? cakes.map((c) => c.name) : ['Snikers', 'Chocoboom', 'Chizkeyk', 'Bento', 'Minitart']} />
        <Strip variety={settings.variety} />
        <section id="menu" className="mx-auto max-w-[1240px] px-4 pt-16 sm:px-7 sm:pt-24">
          <SectionHead
            eyebrow="Bizning tortlar"
            title="Tanlang — narxini bir bosishda biling"
            text="Tort ostidagi «Narxini ko'rish» tugmasini bosing — narx ochiladi va Telegram orqali darhol buyurtma berasiz."
          />
          <CakeGrid cakes={cakes} telegram={settings.telegram} />
        </section>
        <Bento telegram={settings.telegram} />
        <Steps />
        <Cta telegram={settings.telegram} instagram={settings.instagram} />
      </main>
      <Footer telegram={settings.telegram} instagram={settings.instagram} phone={settings.phone} />
    </>
  );
}
