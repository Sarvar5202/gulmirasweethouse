import { connection } from 'next/server';
import { listCakes } from '@/lib/cakes';
import { getSettings } from '@/lib/settings';
import type { PublicCake } from '@/lib/client';
import { Intro } from '@/components/site/Intro';
import { Navbar } from '@/components/site/Navbar';
import { Hero } from '@/components/site/Hero';
import { CakeGrid } from '@/components/site/CakeGrid';
import { Bento, Cta, Footer, Marquee, SectionHead, Steps, Strip } from '@/components/site/Sections';
import { Tracker } from '@/components/site/Tracker';

export default async function HomePage() {
  await connection(); // har so'rovda yangi: CSP nonce + admin paneldagi o'zgarishlar darhol ko'rinadi
  const settings = getSettings();
  const cakes: PublicCake[] = listCakes(true).map(({ visible: _v, sort: _s, ...c }) => c);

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
