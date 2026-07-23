import ScrollScrubHero from "./components/ScrollScrubHero";

export default function Home() {
  return (
    <>
      <ScrollScrubHero />
      <section className="relative z-10 flex min-h-screen flex-col items-center justify-center overflow-hidden bg-zinc-950 px-6 py-32 text-center">
        <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.4em] text-zinc-500">
          The Residence
        </p>
        <h2 className="max-w-2xl text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl">
          Built into the mountainside, open to the sky.
        </h2>
        <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-400">
          Five suites, a heated infinity pool, and floor-to-ceiling glass facing
          the valley. Every room framed by the ridge line it belongs to.
        </p>
      </section>
    </>
  );
}
