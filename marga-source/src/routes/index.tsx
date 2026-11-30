import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, Sparkles, Play, Pause } from "lucide-react";
import { useState, useRef } from "react";

import cityPoster from "@/assets/marga-city-poster.jpg";
import { Button } from "@/components/ui/button";
import { Footer, Header, JourneyPlanner, Recommendation, RouteCards } from "@/components/marga";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "MARGA — Smart Travel. Better Decisions." },
    { name: "description", content: "Compare metro, bus, cab, auto, bike, and walking routes with one smart journey planner." },
    { property: "og:title", content: "MARGA — Smart Travel. Better Decisions." },
    { property: "og:description", content: "Compare every way through your city and choose the route that fits." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: HomePage,
});

function HomePage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);

  const toggleVideoPlayback = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  return (
    <main className="relative min-h-screen text-foreground overflow-x-hidden selection:bg-primary selection:text-white">
      {/* FULL-PAGE IMMERSIVE VIDEO BACKGROUND */}
      <div className="fixed inset-0 -z-10 h-screen w-screen overflow-hidden pointer-events-none">
        <video
          ref={videoRef}
          className="h-full w-full object-cover brightness-[0.80] contrast-[1.10] saturate-[1.12] transition-opacity duration-700"
          poster={cityPoster}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
        >
          <source src="/videos/traffic.mp4" type="video/mp4" />
        </video>

        {/* Clear, High-Visibility Cinematic Tint Overlays (no blur, crisp video definition) */}
        <div className="absolute inset-0 bg-black/35" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-background/90" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_50%_at_50%_0%,oklch(0.54_0.22_25/0.18),transparent_70%)]" />
      </div>

      <Header />

      {/* Hero Section */}
      <section className="relative flex min-h-[94svh] items-end overflow-hidden">
        <div className="relative mx-auto w-full max-w-[1440px] px-5 pb-24 pt-32 sm:px-8 sm:pb-36 sm:pt-44">
          <div className="hero-rise max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/75 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] backdrop-blur-xl text-foreground shadow-sm">
              <span className="size-2 rounded-full bg-primary animate-pulse" />
              Smart Travel. Better Decisions.
            </div>
            <h1 className="mt-6 max-w-3xl font-serif text-4xl font-bold leading-[1.05] sm:text-7xl tracking-tight text-foreground drop-shadow-xl">
              Move through the city, <span className="italic text-primary font-normal">on your terms</span>.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-foreground/90 sm:mt-5 sm:text-xl sm:leading-8 drop-shadow-md">
              Compare bus, metro, cab, auto, bike and walking in one calm glance—then choose the route that actually fits.
            </p>
          </div>
          <div id="planner" className="hero-rise [animation-delay:120ms] mt-8">
            <JourneyPlanner />
          </div>
        </div>
        <a
          href="#modes"
          className="absolute inset-x-0 bottom-5 mx-auto flex w-fit flex-col items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.24em] text-muted-foreground hover:text-foreground transition-colors"
        >
          Compare six ways
          <ArrowDown className="size-4 animate-bounce text-primary" />
        </a>
      </section>

      {/* Modes Overview Section */}
      <section id="modes" className="relative text-foreground py-20 sm:py-24 border-t border-border/50 bg-[#0e0a09]/40 backdrop-blur-xs">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
          <div className="grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <p className="section-kicker text-primary">All your options</p>
              <h2 className="mt-4 font-serif text-4xl font-bold sm:text-5xl text-foreground">Six ways to get there.</h2>
            </div>
            <p className="max-w-md text-muted-foreground text-sm leading-relaxed">
              Realistic demo fares and times for Indiranagar to MG Road. Select any mode to inspect journey details.
            </p>
          </div>
          <div className="mt-10">
            <RouteCards />
          </div>
        </div>
      </section>

      {/* Recommendation Section */}
      <Recommendation />

      {/* How it works Section */}
      <section className="relative text-foreground py-20 sm:py-24 border-t border-border/50 bg-[#0e0a09]/40 backdrop-blur-xs">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
            <div>
              <p className="section-kicker text-primary">
                <Sparkles className="size-4" /> Simple by design
              </p>
              <h2 className="mt-4 font-serif text-4xl font-bold sm:text-5xl text-foreground">How it works.</h2>
              <p className="mt-4 max-w-md text-base sm:text-lg leading-relaxed text-muted-foreground">
                One unified search brings every practical route and cost trade-off into instant focus.
              </p>
              <Button asChild variant="cta" size="xl" className="mt-7 text-xs uppercase tracking-wider font-extrabold px-7">
                <Link to="/how-it-works">
                  Explore the process <ArrowRight className="size-4 ml-1.5" />
                </Link>
              </Button>
            </div>
            <div className="grid gap-6 sm:grid-cols-3">
              {[
                ["01", "Set your points", "Enter any two locations in the city."],
                ["02", "Pick a priority", "Choose cheapest, fastest, or balanced."],
                ["03", "Choose your route", "Compare six modes and move with confidence."],
              ].map(([number, title, copy]) => (
                <div key={number} className="velvet-card p-6 border-border/60 backdrop-blur-xl">
                  <span className="font-serif text-5xl font-bold text-primary">{number}</span>
                  <h3 className="mt-5 font-serif text-xl font-bold text-foreground">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{copy}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Ambient Video Control Pill */}
      <div className="fixed bottom-5 right-5 z-40 hidden sm:block">
        <button
          type="button"
          onClick={toggleVideoPlayback}
          className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/80 backdrop-blur-xl px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all shadow-lg cursor-pointer"
          title={isPlaying ? "Pause background video" : "Play background video"}
        >
          {isPlaying ? (
            <>
              <Pause className="size-3 text-primary" />
              <span>Pause Video</span>
            </>
          ) : (
            <>
              <Play className="size-3 text-primary" />
              <span>Play Video</span>
            </>
          )}
        </button>
      </div>

      <Footer />
    </main>
  );
}
