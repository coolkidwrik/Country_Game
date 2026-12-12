import Link from "next/link";
import { HomeGlobe } from "@/components/home/HomeGlobe";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

const MODES = [
  {
    href: "/play/find",
    title: "Find",
    description: "We name a country, you click it on the globe. Fast answers score more.",
    available: true,
  },
  {
    href: "/play/name",
    title: "Name",
    description: "The globe flies to a highlighted country. Type its name.",
    available: true,
  },
  {
    href: "/play/outline",
    title: "Outline",
    description: "Name the country from its shape alone.",
    available: true,
  },
  {
    href: "/play/flag",
    title: "Flags",
    description: "We show a flag. Find the country on the globe, or type its name.",
    available: true,
  },
  {
    href: "/play/merge",
    title: "Spot the merge",
    description: "Two neighbours have been fused into one shape. Which two?",
    available: true,
  },
  {
    href: "/play/all",
    title: "Name them all",
    description: "Every country in a region, against the clock.",
    available: true,
  },
] as const;

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <HomeGlobe />
      <main className="relative z-10 mx-auto flex min-h-dvh max-w-4xl flex-col gap-8 px-5 pt-28 pb-16 sm:gap-10 sm:px-6 sm:pt-36">
        <section className="space-y-3">
          <h1 className="max-w-2xl text-2xl leading-snug font-bold tracking-tight sm:text-4xl">
            Quick-fire geography challenges on a 3D globe.
          </h1>
          <p className="max-w-xl text-base text-neutral-300 sm:text-lg">
            Pick a mode, choose a region, and see how fast you really are.
          </p>
        </section>

        <section aria-labelledby="modes-heading" className="space-y-4">
          <h2
            id="modes-heading"
            className="text-sm font-semibold tracking-wide text-neutral-400 uppercase"
          >
            Modes
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {MODES.map((mode) => (
              <li key={mode.title}>
                {mode.available ? (
                  <Link
                    href={mode.href}
                    className="block h-full rounded-xl border border-neutral-700 bg-neutral-900 p-4 transition hover:border-sky-400 hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-sky-400 sm:p-5"
                  >
                    <h3 className="text-lg font-semibold sm:text-xl">{mode.title}</h3>
                    <p className="mt-1 text-sm text-neutral-300 sm:mt-2">{mode.description}</p>
                  </Link>
                ) : (
                  <div className="h-full rounded-xl border border-dashed border-neutral-800 bg-neutral-950 p-4 text-neutral-500 sm:p-5">
                    <h3 className="text-lg font-semibold sm:text-xl">
                      {mode.title} <span className="ml-1 text-xs font-normal">coming soon</span>
                    </h3>
                    <p className="mt-1 text-sm sm:mt-2">{mode.description}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
