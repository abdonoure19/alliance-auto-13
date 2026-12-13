import { Button } from '@/components/ui/button'
import logo from '@/assets/brand/logo.jpg'

/**
 * Phase 0 placeholder — visual check of the Stitch tokens only.
 * Replaced in Phase 1 by the router (public FR/AR + /admin) and layout shells.
 */
const swatches = [
  ['navy-950', 'bg-navy-950'],
  ['navy-900', 'bg-navy-900'],
  ['navy-800', 'bg-navy-800'],
  ['blue-600', 'bg-blue-600'],
  ['blue-500', 'bg-blue-500'],
  ['blue-300', 'bg-blue-300'],
  ['silver-300', 'bg-silver-300'],
  ['graphite-700', 'bg-graphite-700'],
  ['graphite-500', 'bg-graphite-500'],
  ['graphite-100', 'bg-graphite-100'],
  ['success', 'bg-success'],
  ['warning', 'bg-warning'],
  ['danger', 'bg-danger'],
  ['whatsapp', 'bg-whatsapp'],
] as const

export default function App() {
  return (
    <main>
      <header className="sticky top-0 z-40 h-14 border-b border-silver-300/20 bg-navy-950 text-white md:h-[72px]">
        <div className="container-page flex h-full items-center gap-md">
          <img src={logo} alt="ALLIANCE AUTO 13" className="size-9 rounded-full border border-silver-300/40 object-cover md:size-11" />
          <span className="font-display text-headline-sm-mobile italic">ALLIANCE AUTO 13</span>
        </div>
      </header>

      <section className="bg-navy-950 py-3xl text-white md:py-4xl">
        <div className="container-page flex flex-col gap-lg">
          <p className="font-label text-label-sm uppercase text-blue-300">Phase 0 · tokens Stitch</p>
          <h1 className="hero-slant font-display text-display-lg-mobile italic md:text-display-lg">
            Votre prochaine voiture est déjà chez nous.
          </h1>
          <div className="flex flex-wrap gap-base">
            <Button>Voir les véhicules</Button>
            <Button variant="whatsapp">WhatsApp</Button>
            <Button variant="outline-dark">FR / ع</Button>
          </div>
        </div>
      </section>

      <section className="container-page grid grid-cols-2 gap-base py-3xl sm:grid-cols-4 lg:grid-cols-7">
        {swatches.map(([name, cls]) => (
          <div key={name} className="overflow-hidden rounded border border-graphite-100 shadow-soft">
            <div className={`h-16 ${cls}`} />
            <p className="p-sm font-label text-label-sm text-graphite-500">{name}</p>
          </div>
        ))}
      </section>

      <section className="container-page pb-4xl">
        <article className="max-w-(--container-sm) overflow-hidden rounded border border-graphite-100 bg-white shadow-soft">
          <div className="cut-8deg-sm relative aspect-[16/10] bg-navy-800">
            <span className="absolute start-sm top-sm rounded-sm bg-blue-600 px-sm py-xs font-label text-label-sm uppercase text-white">
              Neuf
            </span>
          </div>
          <div className="flex flex-col gap-xs p-base">
            <p className="font-label text-label-sm uppercase text-graphite-500">Marque</p>
            <h3 className="font-headline text-headline-sm-mobile text-navy-900">Modèle Version</h3>
            <p className="font-price text-price-md text-navy-900"><span className="num">7 850 000</span> DA</p>
            <p className="font-label text-label-sm text-graphite-500"><span className="num">785</span> millions</p>
          </div>
        </article>
      </section>
    </main>
  )
}
