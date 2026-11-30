import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgeIndianRupee, MapPinned, Route as RouteIcon, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Footer, Header } from "@/components/marga";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({ meta: [
    { title: "How MARGA Works — Smarter City Travel" },
    { name: "description", content: "Learn how MARGA compares time, fare, and convenience across urban transport modes." },
    { property: "og:title", content: "How MARGA Works — Smarter City Travel" },
    { property: "og:description", content: "From two locations to one confident route in three simple steps." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: HowItWorksPage,
});

const steps = [
  { icon: MapPinned, number: "01", title: "Tell us where you're going", copy: "Enter your starting point and destination. MARGA understands neighbourhoods, landmarks, and transit stops." },
  { icon: SlidersHorizontal, number: "02", title: "Choose what matters today", copy: "Prioritise the lowest fare, shortest travel time, or a balanced route that respects both." },
  { icon: RouteIcon, number: "03", title: "Compare every practical option", copy: "See metro, bus, cab, auto, bike, and walking in one consistent view with no hidden trade-offs." },
];

function HowItWorksPage() {
  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <Header />
      <section className="relative px-5 pb-20 pt-32 text-foreground sm:px-8 sm:pb-28 overflow-hidden">
        {/* Ambient atmospheric red glow */}
        <div className="pointer-events-none absolute -top-32 right-1/4 size-96 rounded-full bg-primary/15 blur-3xl" />
        <div className="mx-auto max-w-[1440px] relative">
          <p className="section-kicker text-primary">How MARGA works</p>
          <h1 className="mt-5 max-w-4xl font-serif text-5xl font-bold sm:text-7xl tracking-tight text-foreground">
            From uncertainty to <span className="italic text-primary font-normal">one clear route</span>.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            MARGA brings every mode into the same view, so you can make a better decision without switching between apps.
          </p>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20">
          <div className="grid gap-6 lg:grid-cols-3">
            {steps.map(({ icon: Icon, number, title, copy }) => (
              <article key={number} className="velvet-card p-8">
                <div className="flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-2xl border border-primary/30 bg-primary/10 text-primary shadow-xs">
                    <Icon className="size-6" />
                  </span>
                  <span className="font-serif text-4xl font-bold text-muted-foreground/30">{number}</span>
                </div>
                <h2 className="mt-8 font-serif text-2xl font-bold text-foreground">{title}</h2>
                <p className="mt-3 leading-relaxed text-muted-foreground text-sm">{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-border/60 bg-card/40 py-20 relative overflow-hidden">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="section-kicker text-primary">
              <BadgeIndianRupee className="size-4" /> Transparent comparison
            </p>
            <h2 className="mt-4 font-serif text-4xl font-bold sm:text-5xl text-foreground">
              The recommendation explains itself.
            </h2>
            <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-muted-foreground">
              Every suggestion shows the time, fare, changes, distance, and why it ranks above the alternatives.
            </p>
            <Button asChild variant="cta" size="xl" className="mt-8 text-xs uppercase tracking-wider font-extrabold px-8">
              <Link to="/" hash="planner">
                Plan a journey <ArrowRight className="size-4 ml-2" />
              </Link>
            </Button>
          </div>

          <div className="journey-timeline velvet-card p-6 sm:p-8">
            <div className="section-kicker text-primary">Balanced choice</div>
            <p className="mt-4 font-serif text-3xl font-bold text-foreground">Metro · 18 min · ₹60</p>
            <div className="mt-6 grid gap-4 text-sm">
              <div className="flex justify-between border-b border-border/60 pb-3">
                <span className="text-muted-foreground">Time saved vs bus</span>
                <strong className="text-primary font-bold">13 min</strong>
              </div>
              <div className="flex justify-between border-b border-border/60 pb-3">
                <span className="text-muted-foreground">Money saved vs cab</span>
                <strong className="text-primary font-bold">₹160</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Changes</span>
                <strong className="text-foreground">1 simple transfer</strong>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
