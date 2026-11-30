import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Bike,
  BusFront,
  CarFront,
  Footprints,
  MapPin,
  Menu,
  Navigation,
  Route as RouteIcon,
  Sparkles,
  TrainFront,
  User as UserIcon,
  LogIn,
  LogOut,
  X,
} from "lucide-react";
import { useState, useEffect, useRef, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { MargaUser, getStoredUser, signOutUser } from "@/lib/auth";

export type Preference = "cheapest" | "fastest" | "balanced";

export const routes = [
  { mode: "Metro", icon: TrainFront, time: "18 min", fare: "₹60", detail: "1 change · 4.2 km", note: "Fastest", tone: "good" },
  { mode: "Auto", icon: RouteIcon, time: "24 min", fare: "₹95", detail: "Door to door · 4.2 km", note: "Quick hop", tone: "muted" },
  { mode: "Cab", icon: CarFront, time: "22 min", fare: "₹220", detail: "Door to door · 4.2 km", note: "Comfort", tone: "muted" },
  { mode: "Bus", icon: BusFront, time: "31 min", fare: "₹25", detail: "1 change · 5.1 km", note: "Cheapest", tone: "good" },
  { mode: "Bike", icon: Bike, time: "15 min", fare: "₹49", detail: "Self ride · 4.0 km", note: "Low traffic", tone: "muted" },
  { mode: "Walking", icon: Footprints, time: "52 min", fare: "₹0", detail: "4.0 km · 540 kcal", note: "Car-free", tone: "muted" },
] as const;

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-3 group" aria-label="MARGA home">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary font-serif text-lg font-bold text-white shadow-[0_4px_16px_oklch(0.54_0.22_25/0.45)] transition-transform group-hover:scale-105">
        M
      </span>
      <span className="leading-none">
        <span className="block font-serif text-xl font-bold tracking-tight text-foreground">
          MARGA
        </span>
        {!compact && (
          <span className="mt-1 block text-[8.5px] font-bold uppercase tracking-[0.28em] text-muted-foreground/80">
            Intelligent Transit
          </span>
        )}
      </span>
    </Link>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<MargaUser | null>(null);

  useEffect(() => {
    setUser(getStoredUser());
    const handleAuthChange = () => setUser(getStoredUser());
    window.addEventListener("marga:auth-change", handleAuthChange);
    return () => window.removeEventListener("marga:auth-change", handleAuthChange);
  }, []);

  const handleLogout = () => {
    signOutUser();
    setUser(null);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-2xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8">
        <Brand />

        {/* Desktop Navigation Links */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          <Link to="/results" className="story-link text-xs font-bold tracking-wider uppercase text-muted-foreground transition-colors hover:text-foreground">
            Results
          </Link>
          <Link to="/journey" className="story-link text-xs font-bold tracking-wider uppercase text-muted-foreground transition-colors hover:text-foreground">
            Journeys
          </Link>
          <Link to="/how-it-works" className="story-link text-xs font-bold tracking-wider uppercase text-muted-foreground transition-colors hover:text-foreground">
            How it works
          </Link>
          <Link to="/manage" className="story-link text-xs font-bold tracking-wider uppercase text-muted-foreground transition-colors hover:text-foreground">
            Routes (CRUD)
          </Link>
        </nav>

        {/* Right Action: User Auth & CTA */}
        <div className="hidden sm:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-2.5 rounded-full border border-border/80 bg-card/90 px-3.5 py-1.5 shadow-sm">
              <span className="size-6 rounded-full bg-primary/20 text-primary font-bold text-xs grid place-items-center uppercase">
                {user.name ? user.name[0] : "U"}
              </span>
              <span className="text-xs font-semibold text-foreground max-w-[120px] truncate">
                {user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="text-muted-foreground hover:text-destructive text-[11px] font-semibold pl-1 border-l border-border/60 transition-colors cursor-pointer"
                title="Sign Out"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs font-bold uppercase tracking-wider">
              <Link to="/login">
                <LogIn className="size-3.5 text-primary" />
                Sign In
              </Link>
            </Button>
          )}

          <Button asChild variant="cta" size="sm" className="hidden lg:inline-flex text-xs uppercase tracking-wider font-extrabold px-5">
            <Link to="/" hash="planner">
              Plan Journey
            </Link>
          </Button>
        </div>

        {/* Mobile menu button */}
        <Button
          variant="outline"
          size="icon"
          className="md:hidden size-9 rounded-full"
          onClick={() => setOpen((val) => !val)}
          aria-label="Toggle navigation"
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </Button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <nav className="border-t border-border/80 bg-background/95 backdrop-blur-2xl px-6 py-5 md:hidden animate-in slide-in-from-top-2" aria-label="Mobile navigation">
          <div className="flex flex-col gap-3.5">
            <Link to="/results" onClick={() => setOpen(false)} className="text-sm font-semibold text-foreground">
              Results
            </Link>
            <Link to="/journey" onClick={() => setOpen(false)} className="text-sm font-semibold text-foreground">
              Saved Journeys
            </Link>
            <Link to="/how-it-works" onClick={() => setOpen(false)} className="text-sm font-semibold text-foreground">
              How it works
            </Link>
            <Link to="/manage" onClick={() => setOpen(false)} className="text-sm font-semibold text-foreground">
              Manage Routes
            </Link>
            <div className="pt-3 border-t border-border/60 flex items-center justify-between">
              {user ? (
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-semibold text-foreground">{user.name}</span>
                  <button onClick={handleLogout} className="text-xs text-destructive font-semibold">Sign Out</button>
                </div>
              ) : (
                <Link to="/login" onClick={() => setOpen(false)} className="text-xs font-bold uppercase text-primary">
                  Sign In / Register
                </Link>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-background/90 text-foreground py-14">
      <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-8 px-5 sm:flex-row sm:items-center sm:px-8">
        <div>
          <Brand compact />
          <p className="mt-2.5 text-xs text-muted-foreground font-medium">
            Smart Multi-Modal Commute Optimizer · Bengaluru
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-8 gap-y-2 text-xs font-bold uppercase tracking-wider text-muted-foreground" aria-label="Footer navigation">
          <Link to="/results" className="hover:text-foreground transition-colors">Results</Link>
          <Link to="/journey" className="hover:text-foreground transition-colors">Journeys</Link>
          <Link to="/manage" className="hover:text-foreground transition-colors">Manage</Link>
          <Link to="/login" className="hover:text-foreground transition-colors">Sign In</Link>
          <Link to="/how-it-works" className="hover:text-foreground transition-colors">Architecture</Link>
        </nav>
        <p className="text-[11px] font-mono text-muted-foreground/70">
          © 2026 MARGA Mobility · Mathew Anil (2648530)
        </p>
      </div>
    </footer>
  );
}

export function JourneyPlanner({ compact = false, initialFrom = "Indiranagar, Bengaluru", initialTo = "MG Road, Bengaluru", initialPreference = "fastest" }: { compact?: boolean; initialFrom?: string; initialTo?: string; initialPreference?: Preference }) {
  const navigate = useNavigate();
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [preference, setPreference] = useState<Preference>(initialPreference);
  
  const formRef = useRef<HTMLFormElement>(null);
  const fromRef = useRef<HTMLInputElement>(null);
  const toRef = useRef<HTMLInputElement>(null);
  const prefGroupRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const prefFeedbackRef = useRef<HTMLDivElement>(null);
  const formMsgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fromEl = fromRef.current;
    const toEl = toRef.current;
    const formEl = formRef.current;
    const prefEl = prefGroupRef.current;
    const feedbackEl = feedbackRef.current;
    const prefFeedbackEl = prefFeedbackRef.current;
    const formMsgEl = formMsgRef.current;

    if (!fromEl || !toEl || !formEl || !prefEl || !feedbackEl || !prefFeedbackEl || !formMsgEl) return;

    // 1. INPUT EVENT
    const handleInput = () => {
      feedbackEl.innerHTML = `<span class="text-xs font-medium text-muted-foreground">Starting location: <strong class="text-foreground">${fromEl.value}</strong> &nbsp;|&nbsp; Destination: <strong class="text-foreground">${toEl.value}</strong></span>`;
    };
    fromEl.addEventListener("input", handleInput);
    toEl.addEventListener("input", handleInput);
    handleInput(); // Initial feedback render

    // 2. FOCUS EVENT
    const handleFocus = (e: Event) => {
      (e.target as HTMLElement).style.boxShadow = "0 0 0 2px hsl(var(--primary))";
    };
    const handleBlur = (e: Event) => {
      (e.target as HTMLElement).style.boxShadow = "none";
    };
    fromEl.addEventListener("focus", handleFocus);
    fromEl.addEventListener("blur", handleBlur);
    toEl.addEventListener("focus", handleFocus);
    toEl.addEventListener("blur", handleBlur);

    // 3. CHANGE EVENT
    const handleChange = (e: Event) => {
      const target = e.target as HTMLInputElement;
      if (target.name === "preference") {
        prefFeedbackEl.innerHTML = `<span class="text-xs font-medium text-muted-foreground mt-1 block px-2">Selected preference: <strong class="text-foreground capitalize">${target.value}</strong></span>`;
      }
    };
    prefEl.addEventListener("change", handleChange);
    prefFeedbackEl.innerHTML = `<span class="text-xs font-medium text-muted-foreground mt-1 block px-2">Selected preference: <strong class="text-foreground capitalize">${(prefEl.querySelector('input:checked') as HTMLInputElement)?.value || initialPreference}</strong></span>`;

    // 6. SUBMIT EVENT
    const handleSubmit = (e: Event) => {
      e.preventDefault();
      
      const f = fromEl.value.trim();
      const t = toEl.value.trim();
      const p = (prefEl.querySelector('input:checked') as HTMLInputElement)?.value || "fastest";

      if (!f || !t || !p) {
        formMsgEl.innerHTML = `<div class="mt-4 p-3 bg-destructive/15 text-destructive text-sm font-bold rounded-xl border border-destructive/20 shadow-sm text-center">Please provide Source, Destination, and Preference.</div>`;
      } else {
        formMsgEl.innerHTML = `<div class="mt-4 p-3 bg-green-500/15 text-green-700 dark:text-green-400 text-sm font-bold rounded-xl border border-green-500/20 shadow-sm text-center flex items-center justify-center gap-2"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg> Journey planning successful...</div>`;
        
        setTimeout(() => {
          navigate({ to: "/results", search: { from: f, to: t, preference: p as Preference } });
        }, 1200);
      }
    };
    formEl.addEventListener("submit", handleSubmit);

    return () => {
      fromEl.removeEventListener("input", handleInput);
      toEl.removeEventListener("input", handleInput);
      fromEl.removeEventListener("focus", handleFocus);
      fromEl.removeEventListener("blur", handleBlur);
      toEl.removeEventListener("focus", handleFocus);
      toEl.removeEventListener("blur", handleBlur);
      prefEl.removeEventListener("change", handleChange);
      formEl.removeEventListener("submit", handleSubmit);
    };
  }, [navigate, initialPreference]);

  return (
    <form ref={formRef} className={cn("planner-surface text-foreground", compact ? "w-full" : "mt-10 max-w-4xl")}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="planner-label">From</span>
          <span className="relative mt-1.5 block">
            <MapPin className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-primary" />
            <Input ref={fromRef} defaultValue={from} onChange={(e) => setFrom(e.target.value)} className="h-12 rounded-xl bg-card pl-11 text-base font-semibold transition-shadow" aria-label="From location" />
          </span>
        </label>
        <label className="block">
          <span className="planner-label">To</span>
          <span className="relative mt-1.5 block">
            <Navigation className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-secondary" />
            <Input ref={toRef} defaultValue={to} onChange={(e) => setTo(e.target.value)} className="h-12 rounded-xl bg-card pl-11 text-base font-semibold transition-shadow" aria-label="To location" />
          </span>
        </label>
      </div>
      <div ref={feedbackRef} className="mt-2 min-h-[20px] px-1"></div>
      
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <div ref={prefGroupRef} className="grid grid-cols-3 rounded-full bg-muted p-1" aria-label="Journey preference">
            {(["cheapest", "fastest", "balanced"] as const).map((item) => (
              <Button key={item} asChild variant={preference === item ? "segmentActive" : "segment"} className="min-w-0 capitalize cursor-pointer">
                <label>
                  <input type="radio" name="preference" value={item} defaultChecked={preference === item} className="sr-only" onChange={(e) => setPreference(e.target.value as Preference)} />
                  {item}
                </label>
              </Button>
            ))}
          </div>
          <div ref={prefFeedbackRef} className="min-h-[24px]"></div>
        </div>
        <Button type="submit" variant="journey" size="xl" className="sm:ml-auto w-full sm:w-auto">Plan Journey <ArrowRight /></Button>
      </div>
      <div ref={formMsgRef}></div>
    </form>
  );
}

import type { TransportOption } from "@/lib/api";

const iconMap: Record<string, any> = {
  Metro: TrainFront,
  Auto: RouteIcon,
  Cab: CarFront,
  Bus: BusFront,
  Bike: Bike,
  Walking: Footprints,
  metro: TrainFront,
  auto: RouteIcon,
  cab: CarFront,
  bus: BusFront,
  bike: Bike,
  walking: Footprints,
};

export function RouteCards({ selected, options, distanceKm }: { selected?: string; options?: TransportOption[]; distanceKm?: number }) {
  const cardsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = cardsContainerRef.current;
    if (!container) return;

    // 4. MOUSEOVER EVENT
    const handleMouseOver = (e: MouseEvent) => {
      const card = (e.target as HTMLElement).closest('.route-card') as HTMLElement;
      if (card) {
        card.style.transform = 'translateY(-6px)';
        card.style.boxShadow = '0 12px 24px -10px rgba(var(--primary), 0.3)';
        card.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
      }
    };

    // 5. MOUSEOUT EVENT
    const handleMouseOut = (e: MouseEvent) => {
      const card = (e.target as HTMLElement).closest('.route-card') as HTMLElement;
      if (card) {
        card.style.transform = '';
        card.style.boxShadow = '';
      }
    };

    container.addEventListener('mouseover', handleMouseOver);
    container.addEventListener('mouseout', handleMouseOut);

    return () => {
      container.removeEventListener('mouseover', handleMouseOver);
      container.removeEventListener('mouseout', handleMouseOut);
    };
  }, [options]);

  if (options) {
    return (
      <div ref={cardsContainerRef} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {options.map((opt) => {
          const Icon = iconMap[opt.mode.toLowerCase()] || RouteIcon;
          const isSelected = selected?.toLowerCase() === opt.mode.toLowerCase();
          return (
            <div key={opt.mode} className={cn("route-card group cursor-default transition-all", isSelected && "route-card-selected ring-2 ring-primary/60")}>
              <div className="flex items-center justify-between gap-4">
                <span className="grid size-11 place-items-center rounded-2xl bg-secondary/80 border border-border text-primary transition-colors group-hover:bg-primary group-hover:text-white"><Icon className="size-5" /></span>
                <span className={cn("text-[10px] font-bold uppercase tracking-[0.2em] px-2.5 py-1 rounded-full border", isSelected ? "border-primary/40 bg-primary/15 text-primary" : "border-border/60 bg-muted/40 text-muted-foreground")}>{isSelected ? "Recommended" : opt.delay_risk + " risk"}</span>
              </div>
              <div className="mt-5 flex items-end justify-between gap-4">
                <div>
                  <h3 className="font-serif text-2xl font-bold capitalize text-foreground">{opt.name || opt.mode}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{opt.description || (distanceKm ? `${distanceKm} km` : "")}</p>
                </div>
                <div className="text-right">
                  <p className="font-sans text-2xl font-extrabold text-foreground">{opt.estimated_time_minutes} min</p>
                  <p className="text-sm font-bold text-primary">{opt.estimated_cost_inr > 0 ? `₹${opt.estimated_cost_inr}` : "Free"}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Fallback to static demo routes for the homepage
  return (
    <div ref={cardsContainerRef} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {routes.map(({ mode, icon: Icon, time, fare, detail, note, tone }) => (
        <Link key={mode} to="/results" search={{ from: "Indiranagar, Bengaluru", to: "MG Road, Bengaluru", preference: mode === "Bus" ? "cheapest" : "balanced" }} className={cn("route-card group transition-all block", selected === mode && "route-card-selected ring-2 ring-primary/60")}>
          <div className="flex items-center justify-between gap-4">
            <span className="grid size-11 place-items-center rounded-2xl bg-secondary/80 border border-border text-primary transition-colors group-hover:bg-primary group-hover:text-white"><Icon className="size-5" /></span>
            <span className={cn("text-[10px] font-bold uppercase tracking-[0.2em] px-2.5 py-1 rounded-full border", tone === "good" ? "border-primary/40 bg-primary/15 text-primary" : "border-border/60 bg-muted/40 text-muted-foreground")}>{note}</span>
          </div>
          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <h3 className="font-serif text-2xl font-bold text-foreground">{mode}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
            </div>
            <div className="text-right">
              <p className="font-sans text-2xl font-extrabold text-foreground">{time}</p>
              <p className="text-sm font-bold text-primary">{fare}</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

export function Recommendation() {
  return (
    <section className="bg-background/75 backdrop-blur-md text-foreground border-y border-border/60 py-24 relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="pointer-events-none absolute top-1/2 left-0 -translate-y-1/2 size-96 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 size-80 rounded-full bg-primary/5 blur-3xl" />

      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:items-center relative">
        <div>
          <div className="section-kicker text-primary mb-3">
            <Sparkles className="size-4" /> AI Recommendation Engine
          </div>
          <h2 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-foreground leading-[1.12]">
            The fastest way that still saves you money.
          </h2>
          <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-muted-foreground">
            Metro to MG Road is the lowest-stress balance of speed and fare, bypassing evening congestion on Old Airport Road.
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <span className="metric-chip metric-chip-good">⚡ 18 min door to door</span>
            <span className="metric-chip">₹60 total</span>
            <span className="metric-chip">Lowest stress</span>
          </div>
          <div className="mt-9">
            <Button asChild variant="cta" size="xl" className="text-xs uppercase tracking-wider font-extrabold px-8">
              <Link to="/results" search={{ from: "Indiranagar, Bengaluru", to: "MG Road, Bengaluru", preference: "balanced" }}>
                <span>View recommended route</span>
                <ArrowRight className="size-4 ml-2" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="journey-timeline velvet-card p-6 sm:p-8 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-4 text-sm pb-4 border-b border-border/60">
            <span className="font-serif text-lg font-bold text-foreground">Indiranagar Station</span>
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Depart 6:12 PM</span>
          </div>
          <div className="my-6 grid grid-cols-[auto_minmax(0,1fr)] gap-4">
            <div className="flex flex-col items-center">
              <span className="timeline-dot bg-primary shadow-[0_0_10px_oklch(0.54_0.22_25/0.8)]" />
              <span className="timeline-line border-primary/30" />
              <span className="timeline-dot bg-muted-foreground/60" />
              <span className="timeline-line" />
              <span className="timeline-dot bg-primary shadow-[0_0_10px_oklch(0.54_0.22_25/0.8)]" />
            </div>
            <div className="grid gap-6 text-sm">
              <div className="timeline-row">
                <span className="font-bold text-foreground">Metro · Indiranagar → MG Road</span>
                <span className="font-mono text-xs text-primary font-bold">12 min · ₹60</span>
              </div>
              <div className="timeline-row">
                <span className="text-muted-foreground">Walk to Church Street</span>
                <span className="text-xs text-muted-foreground">4 min</span>
              </div>
              <div className="timeline-row">
                <span className="font-bold text-foreground">Arrive at destination</span>
                <span className="text-xs text-muted-foreground">2 min</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5 text-sm">
            <span className="text-muted-foreground text-xs">Arrive <strong className="text-foreground text-sm font-sans">6:30 PM</strong></span>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">Save 10 min vs cab</span>
          </div>
        </div>
      </div>
    </section>
  );
}
