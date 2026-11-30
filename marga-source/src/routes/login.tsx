import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  User,
  Sparkles,
  ShieldCheck,
  Compass,
  ArrowRight,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Header, Footer } from "@/components/marga";
import { MargaUser, getStoredUser, setStoredUser } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [priority, setPriority] = useState<"cheapest" | "fastest" | "balanced">("fastest");
  const [preferredMode, setPreferredMode] = useState<string>("metro");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim() || (!isRegister && !password.trim()) || (isRegister && !name.trim())) {
      setError("Please fill in all required fields.");
      return;
    }

    setLoading(true);

    try {
      // Attempt registration/login with FastAPI backend
      const userName = (isRegister ? name.trim() : email.split("@")[0]) || "Traveler";
      const userEmail = email.trim().toLowerCase();
      const payload = {
        name: userName,
        email: userEmail,
        travel_preferences: {
          priority,
          preferred_mode: preferredMode,
        },
      };

      let userData: MargaUser;

      try {
        const res = await fetch("http://localhost:8000/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const data = await res.json();
          userData = {
            user_id: data.user_id || `usr_${Date.now()}`,
            name: data.name || userName,
            email: data.email || userEmail,
            travel_preferences: data.travel_preferences || payload.travel_preferences,
          };
        } else {
          // Graceful fallback if backend is offline or returned error
          userData = {
            user_id: `usr_${Date.now()}`,
            name: userName,
            email: userEmail,
            travel_preferences: payload.travel_preferences,
          };
        }
      } catch {
        // Fallback for offline mode
        userData = {
          user_id: `usr_${Date.now()}`,
          name: userName,
          email: userEmail,
          travel_preferences: payload.travel_preferences,
        };
      }

      setStoredUser(userData);
      setSuccess(isRegister ? "Account created successfully!" : "Signed in successfully!");
      setTimeout(() => {
        navigate({ to: "/" });
      }, 700);
    } catch (err: any) {
      setError(err.message || "Failed to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = () => {
    const demoUser: MargaUser = {
      user_id: "usr_mathew2648530",
      name: "Mathew Anil",
      email: "mathew.anil@example.com",
      travel_preferences: {
        priority: "fastest",
        preferred_mode: "metro",
      },
    };
    setStoredUser(demoUser);
    setSuccess("Logged in as Mathew Anil (Student ID: 2648530)!");
    setTimeout(() => {
      navigate({ to: "/" });
    }, 600);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-primary selection:text-white">
      <Header />

      <main className="flex-1 flex items-center justify-center px-5 sm:px-8 pt-28 pb-20">
        <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-300">
          
          {/* Back link */}
          <div className="mb-6">
            <Button asChild variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
              <Link to="/">
                <ArrowLeft className="size-4" /> Back to Home
              </Link>
            </Button>
          </div>

          {/* Main Velvet Card */}
          <div className="velvet-card p-7 sm:p-9 backdrop-blur-2xl relative overflow-hidden">
            {/* Ambient inner glow */}
            <div className="pointer-events-none absolute -top-24 -right-24 size-48 rounded-full bg-primary/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 size-48 rounded-full bg-primary/10 blur-3xl" />

            {/* Top Pill Badge */}
            <div className="flex items-center justify-between pb-5 border-b border-border/60">
              <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-secondary/60 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <Sparkles className="size-3 text-primary" />
                <span>MARGA Mobility ID</span>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground/70">Atlas Sync</span>
            </div>

            {/* Header Titles */}
            <div className="mt-6">
              <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
                {isRegister ? (
                  <>Create your <span className="italic text-primary font-normal">account</span></>
                ) : (
                  <>Sign in to <span className="italic text-primary font-normal">MARGA</span></>
                )}
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {isRegister
                  ? "Save your travel preferences and historical commute routes in MongoDB Atlas."
                  : "Access your personalized travel optimizer, saved routes, and history."}
              </p>
            </div>

            {/* Mode Switcher Toggle */}
            <div className="mt-6 grid grid-cols-2 p-1 rounded-full bg-muted/60 border border-border/60 text-xs font-semibold">
              <button
                type="button"
                onClick={() => { setIsRegister(false); setError(null); }}
                className={`py-2 rounded-full transition-all cursor-pointer ${
                  !isRegister
                    ? "bg-primary text-white shadow-md font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setIsRegister(true); setError(null); }}
                className={`py-2 rounded-full transition-all cursor-pointer ${
                  isRegister
                    ? "bg-primary text-white shadow-md font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Register
              </button>
            </div>

            {/* Status alerts */}
            {error && (
              <div className="mt-5 p-3.5 rounded-xl border border-destructive/40 bg-destructive/15 text-destructive text-xs font-medium flex items-center gap-2">
                <Lock className="size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mt-5 p-3.5 rounded-xl border border-secondary/50 bg-secondary/25 text-foreground text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="size-4 text-primary shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {isRegister && (
                <div className="space-y-1.5">
                  <label className="planner-label">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="e.g. Mathew Anil"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="pl-10"
                      required={isRegister}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="planner-label">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              {!isRegister && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="planner-label">Password</label>
                    <span className="text-[11px] text-muted-foreground cursor-pointer hover:text-primary transition-colors">
                      Demo mode: any password
                    </span>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10"
                      required={!isRegister}
                    />
                  </div>
                </div>
              )}

              {isRegister && (
                <>
                  <div className="space-y-2 pt-2 border-t border-border/40">
                    <label className="planner-label">Default Commute Priority</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["cheapest", "fastest", "balanced"] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPriority(p)}
                          className={`py-2 px-3 rounded-xl border text-xs font-semibold capitalize transition-all cursor-pointer ${
                            priority === p
                              ? "border-primary bg-primary/15 text-primary shadow-xs"
                              : "border-border bg-card/60 text-muted-foreground hover:bg-secondary/40"
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="planner-label">Preferred Transit Mode</label>
                    <select
                      value={preferredMode}
                      onChange={(e) => setPreferredMode(e.target.value)}
                      className="w-full h-11 rounded-xl border border-border bg-card/80 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="metro">🚇 Namma Metro</option>
                      <option value="bus">🚌 BMTC Bus</option>
                      <option value="cab">🚕 Cab (Uber/Ola)</option>
                      <option value="auto">🛺 Auto Rickshaw</option>
                      <option value="bike">🚲 Bike / Scooter</option>
                      <option value="walking">🚶 Walking</option>
                    </select>
                  </div>
                </>
              )}

              {/* Submit CTA Button */}
              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={loading}
                  className="velvet-cta w-full h-12 text-sm uppercase tracking-wider font-extrabold cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    "Connecting to Atlas..."
                  ) : isRegister ? (
                    <>
                      <span>Create Account</span>
                      <ArrowRight className="size-4" />
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </Button>
              </div>
            </form>

            {/* Quick Demo Login Pill */}
            <div className="mt-6 pt-5 border-t border-border/60 text-center">
              <p className="text-xs text-muted-foreground mb-2.5">Evaluating or presenting?</p>
              <button
                type="button"
                onClick={handleDemoLogin}
                className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-secondary/80 hover:bg-secondary hover:border-primary/40 px-4 py-2 text-xs font-bold text-foreground transition-all cursor-pointer shadow-xs"
              >
                <ShieldCheck className="size-3.5 text-primary" />
                <span>1-Click Demo Login (Mathew Anil · 2648530)</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
