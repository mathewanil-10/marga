import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Clock3, IndianRupee, Leaf, Sparkles } from "lucide-react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Footer, Header, JourneyPlanner, RouteCards } from "@/components/marga";

const searchSchema = z.object({ from: z.string().catch("Indiranagar, Bengaluru"), to: z.string().catch("MG Road, Bengaluru"), preference: z.enum(["cheapest", "fastest", "balanced"]).catch("balanced") });

export const Route = createFileRoute("/results")({
  validateSearch: searchSchema,
  head: () => ({ meta: [
    { title: "Journey Results — MARGA" },
    { name: "description", content: "Compare realistic travel times and fares across six city transport modes." },
    { property: "og:title", content: "Journey Results — MARGA" },
    { property: "og:description", content: "See MARGA's clear comparison of city travel options." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: ResultsPage,
});

import { useQuery } from "@tanstack/react-query";
import { fetchJourney } from "@/lib/api";

function ResultsPage() {
  const search = Route.useSearch();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["journey", search.from, search.to, search.preference],
    queryFn: () => fetchJourney({ source: search.from, destination: search.to, preference: search.preference }),
  });

  const selected = data?.recommendation?.recommended_mode || (search.preference === "cheapest" ? "Bus" : "Metro");

  // Determine top metrics from backend data if available
  const fastest = data?.transport_options?.slice().sort((a, b) => a.estimated_time_minutes - b.estimated_time_minutes)[0];
  const cheapest = data?.transport_options?.slice().sort((a, b) => a.estimated_cost_inr - b.estimated_cost_inr)[0];

  return (
    <main className="min-h-screen bg-background text-foreground">
      <Header />
      <section className="relative px-5 pb-16 pt-28 text-nav-foreground sm:px-8 overflow-hidden">
        <div className="absolute inset-0 bg-nav">
          <video className="h-full w-full object-cover opacity-70" autoPlay muted loop playsInline aria-hidden="true">
            <source src="/videos/vehicles.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-nav/40" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-background" />
        </div>
        <div className="relative mx-auto max-w-[1440px]">
          <Button asChild variant="ghost" className="mb-6 text-nav-muted hover:bg-nav-border hover:text-nav-foreground">
            <Link to="/"><ArrowLeft />Back home</Link>
          </Button>
          <p className="section-kicker text-secondary">Journey results</p>
          <h1 className="mt-4 max-w-4xl font-display text-4xl font-extrabold sm:text-6xl">{search.from} <span className="text-primary">→</span> {search.to}</h1>
          <p className="mt-4 text-nav-muted">Ranked by your {search.preference} preference</p>
          <div className="mt-8 max-w-4xl">
            <JourneyPlanner compact initialFrom={search.from} initialTo={search.to} initialPreference={search.preference} />
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8">
          {isLoading ? (
            <div className="py-20 text-center text-muted-foreground">
              <Sparkles className="mx-auto size-8 animate-pulse text-primary" />
              <p className="mt-4 font-display text-xl font-bold">Calculating optimal routes...</p>
            </div>
          ) : isError ? (
            <div className="py-20 text-center text-destructive">
              <p className="font-display text-xl font-bold">Error finding journey</p>
              <p className="mt-2">{(error as Error).message || "Please check your inputs and try again."}</p>
            </div>
          ) : data ? (
            <>
              <div className="grid gap-5 sm:grid-cols-3">
                <div className="route-card">
                  <Clock3 className="size-5 text-primary"/>
                  <p className="mt-5 text-sm text-muted-foreground">Fastest time</p>
                  <p className="font-display text-3xl font-extrabold">{fastest ? `${fastest.estimated_time_minutes} min` : "--"}</p>
                </div>
                <div className="route-card">
                  <IndianRupee className="size-5 text-secondary"/>
                  <p className="mt-5 text-sm text-muted-foreground">Lowest fare</p>
                  <p className="font-display text-3xl font-extrabold">{cheapest ? `₹${cheapest.estimated_cost_inr}` : "--"}</p>
                </div>
                <div className="route-card">
                  <Leaf className="size-5 text-secondary"/>
                  <p className="mt-5 text-sm text-muted-foreground">Lowest emissions</p>
                  <p className="font-display text-3xl font-extrabold">Walking</p>
                </div>
              </div>

              <div className="mt-16 flex flex-wrap items-end justify-between gap-5">
                <div>
                  <p className="section-kicker text-primary"><Sparkles className="size-4"/>Smart match</p>
                  <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl capitalize">{selected} is your best fit.</h2>
                </div>
                <p className="max-w-md text-muted-foreground">{data.recommendation.reasoning}</p>
              </div>

              <div className="mt-8">
                <RouteCards selected={selected} options={data.transport_options} distanceKm={data.distanceKm} />
              </div>
            </>
          ) : null}
        </div>
      </section>
      <Footer />
    </main>
  );
}
