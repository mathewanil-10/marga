import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft, Plus, Pencil, Trash2, Search,
  BookmarkCheck, Loader2, AlertCircle, CalendarDays,
  IndianRupee, Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button }     from "@/components/ui/button";
import { Input }      from "@/components/ui/input";
import { Badge }      from "@/components/ui/badge";
import { GenericForm, type FieldOption } from "@/components/ui/GenericForm";
import { Header, Footer } from "@/components/marga";
import { crudApi } from "@/lib/crudClient";

export const Route = createFileRoute("/journey")({ component: JourneyPage });

interface Journey {
  id: number;
  name: string;
  from: string;
  to: string;
  preference: string;
  frequency: string;
  savedMode: string;
  estimatedMonthlyCost: number;
  notes: string;
}

type JourneyFormValues = Omit<Journey, "id">;

const API = "http://localhost:4000/journeys";

const PREFERENCE_OPTIONS: FieldOption[] = [
  { value: "cheapest", label: "💰 Cheapest"  },
  { value: "fastest",  label: "⚡ Fastest"   },
  { value: "balanced", label: "⚖️ Balanced"  },
];

const MODE_OPTIONS: FieldOption[] = [
  { value: "metro",   label: "🚇 Metro"   },
  { value: "bus",     label: "🚌 Bus"     },
  { value: "cab",     label: "🚕 Cab"     },
  { value: "auto",    label: "🛺 Auto"    },
  { value: "bike",    label: "🚲 Bike"    },
  { value: "walking", label: "🚶 Walking" },
];

const FREQUENCY_OPTIONS: FieldOption[] = [
  { value: "daily",   label: "Daily"   },
  { value: "weekly",  label: "Weekly"  },
  { value: "monthly", label: "Monthly" },
];

const FIELD_LABELS: Partial<Record<keyof JourneyFormValues, string>> = {
  name:                 "Journey Name",
  from:                 "From",
  to:                   "To",
  preference:           "Journey Preference",
  frequency:            "Frequency",
  savedMode:            "Preferred Mode",
  estimatedMonthlyCost: "Est. Monthly Cost (₹)",
  notes:                "Notes",
};

const EMPTY_FORM: JourneyFormValues = {
  name: "", from: "", to: "", preference: "balanced",
  frequency: "daily", savedMode: "metro",
  estimatedMonthlyCost: 0, notes: "",
};

const PREFERENCE_BADGE: Record<string, string> = {
  cheapest: "rounded-full px-2.5 py-0.5 font-bold uppercase tracking-wider text-[10px] border border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  fastest:  "rounded-full px-2.5 py-0.5 font-bold uppercase tracking-wider text-[10px] border border-primary/40 bg-primary/15 text-primary",
  balanced: "rounded-full px-2.5 py-0.5 font-bold uppercase tracking-wider text-[10px] border border-border bg-secondary/80 text-foreground",
};

function validateJourney(v: JourneyFormValues): string | null {
  if (!v.name.trim()) return "Journey name is required.";
  if (!v.from.trim()) return "Origin (From) is required.";
  if (!v.to.trim())   return "Destination (To) is required.";
  if (!v.preference)  return "Please choose a preference.";
  if (!v.frequency)   return "Please choose a frequency.";
  if (!v.savedMode)   return "Please select a preferred mode.";
  if (v.estimatedMonthlyCost < 0) return "Monthly cost cannot be negative.";
  return null;
}

function JourneyCard({
  journey,
  onEdit,
  onDelete,
}: {
  journey:  Journey;
  onEdit:   () => void;
  onDelete: () => void;
}) {
  return (
    <li className="velvet-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between transition-all hover:border-primary/40">
      <div className="flex items-start gap-4">
        <span className="mt-0.5 grid size-11 shrink-0 place-items-center rounded-2xl border border-primary/25 bg-primary/10 text-primary shadow-xs">
          <BookmarkCheck className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="font-serif text-lg font-bold text-foreground truncate">{journey.name}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {journey.from} <span className="text-primary font-bold">→</span> {journey.to}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
            <span className={PREFERENCE_BADGE[journey.preference] ?? "rounded-full px-2.5 py-0.5 font-bold uppercase tracking-wider text-[10px] border border-border text-muted-foreground"}>
              {journey.preference}
            </span>
            <span className="flex items-center gap-1 text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-md border border-border/50 text-[11px]">
              <CalendarDays className="size-3 text-secondary" />{journey.frequency}
            </span>
            <span className="text-muted-foreground capitalize bg-muted/50 px-2 py-0.5 rounded-md border border-border/50 text-[11px]">{journey.savedMode}</span>
            <span className="flex items-center gap-1 font-bold text-foreground bg-muted/50 px-2 py-0.5 rounded-md border border-border/50 text-[11px]">
              <IndianRupee className="size-3 text-primary" />₹{journey.estimatedMonthlyCost}/mo
            </span>
          </div>
          {journey.notes && (
            <p className="mt-2 truncate text-xs text-muted-foreground italic">"{journey.notes}"</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 gap-2 self-end sm:self-center pt-2 sm:pt-0">
        <Button size="sm" variant="outline" onClick={onEdit} aria-label="Edit journey" className="rounded-full">
          <Pencil className="size-3.5" /> Edit
        </Button>
        <Button size="sm" variant="destructive" onClick={onDelete} aria-label="Delete journey" className="rounded-full">
          <Trash2 className="size-3.5" /> Delete
        </Button>
      </div>
    </li>
  );
}

function EmptyState({ query }: { query: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center text-muted-foreground velvet-card border-dashed">
      <BookmarkCheck className="size-12 opacity-30 text-primary" />
      {query ? (
        <p>No journeys match <strong>"{query}"</strong>. Try a different search.</p>
      ) : (
        <p>No saved journeys yet. Click <strong>Add Journey</strong> to save your first commute.</p>
      )}
    </div>
  );
}

function JourneyPage() {
  const [records,  setRecords]  = useState<Journey[]>([]);
  const [filter,   setFilter]   = useState("");
  const [editing,  setEditing]  = useState<Journey | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading,  setLoading]  = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    crudApi.getJourneys()
      .then((data) => { setRecords(data); setApiError(null); })
      .catch((e) => setApiError(String(e.message)))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = (values: JourneyFormValues) => {
    crudApi.createJourney(values)
      .then((created: Journey) => {
        setRecords((prev) => [...prev, created]);
        setShowForm(false);
      })
      .catch((e) => setApiError(String(e.message)));
  };

  const handleUpdate = (values: JourneyFormValues) => {
    if (!editing) return;
    crudApi.updateJourney(editing.id, { ...values, id: editing.id })
      .then((updated: Journey) => {
        setRecords((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
        setEditing(null);
        setShowForm(false);
      })
      .catch((e) => setApiError(String(e.message)));
  };

  const handleDelete = (id: number) => {
    if (!window.confirm("Delete this journey?")) return;
    crudApi.deleteJourney(id)
      .then(() => setRecords((prev) => prev.filter((j) => j.id !== id)))
      .catch((e) => setApiError(String(e.message)));
  };

  const filtered = records.filter((j) => {
    const q = filter.toLowerCase();
    return (
      j.name.toLowerCase().includes(q) ||
      j.from.toLowerCase().includes(q) ||
      j.to.toLowerCase().includes(q) ||
      j.savedMode.toLowerCase().includes(q) ||
      j.preference.toLowerCase().includes(q) ||
      j.frequency.toLowerCase().includes(q)
    );
  });

  const formInitial: JourneyFormValues = editing
    ? {
        name: editing.name, from: editing.from, to: editing.to,
        preference: editing.preference, frequency: editing.frequency,
        savedMode: editing.savedMode,
        estimatedMonthlyCost: editing.estimatedMonthlyCost,
        notes: editing.notes,
      }
    : EMPTY_FORM;

  const openAdd  = () => { setEditing(null);  setShowForm(true); };
  const openEdit = (j: Journey) => { setEditing(j); setShowForm(true); };
  const closeForm = () => { setEditing(null); setShowForm(false); };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-8 pt-24 pb-16">
        <div className="pb-6 border-b border-border/60">
          <div className="flex items-center gap-2 mb-2">
            <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground hover:text-foreground">
              <Link to="/"><ArrowLeft className="mr-1.5 size-4" />Back to Home</Link>
            </Button>
          </div>
          <div>
            <div className="section-kicker text-primary mb-1">
              <Sparkles className="size-3.5" /> Commute Bookmarks
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Saved Journeys
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Save, organize and monitor monthly estimates for your regular routes.
            </p>
          </div>
        </div>

        <div className="mt-8">
          {apiError && (
            <div className="mb-6 flex items-center gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              <AlertCircle className="size-5 shrink-0" />
              <span>
                <strong>API Error:</strong> {apiError}. Make sure JSON Server is running:{" "}
                <code className="font-mono bg-destructive/20 px-1.5 py-0.5 rounded">npm run json-server</code>
              </span>
            </div>
          )}

          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search journeys by name, route, or mode…"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button onClick={openAdd} variant="cta" className="shrink-0 text-xs uppercase tracking-wider font-extrabold px-5">
              <Plus className="mr-1.5 size-4" /> Add Journey
            </Button>
          </div>

          {showForm && (
            <section className="mb-8 rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xl animate-in fade-in duration-200">
              <div className="mb-6 flex items-center justify-between pb-4 border-b border-border/60">
                <h2 className="font-serif text-xl font-bold text-foreground">
                  {editing ? `Edit: ${editing.name}` : "Create Saved Journey"}
                </h2>
                <Button variant="ghost" size="sm" onClick={closeForm} className="text-muted-foreground hover:text-foreground">
                  ✕ Cancel
                </Button>
              </div>
              <GenericForm<JourneyFormValues>
                key={editing?.id ?? "new"}
                initialValues={formInitial}
                fieldLabels={FIELD_LABELS}
                numberFields={["estimatedMonthlyCost"]}
                radioOptions={{
                  preference: PREFERENCE_OPTIONS,
                  savedMode:  MODE_OPTIONS,
                }}
                selectOptions={{ frequency: FREQUENCY_OPTIONS }}
                onSubmit={editing ? handleUpdate : handleCreate}
                validate={validateJourney}
                submitLabel={editing ? "Update Journey (Save)" : "Save Journey"}
              />
            </section>
          )}

          {!loading && records.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-3 text-xs font-semibold text-muted-foreground">
              <span className="px-3 py-1 rounded-full bg-secondary border border-border text-foreground">
                Total: <strong>{records.length}</strong>
              </span>
              {filter && (
                <span className="px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary">
                  Matches: <strong>{filtered.length}</strong>
                </span>
              )}
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-24 text-muted-foreground">
              <Loader2 className="size-8 animate-spin text-primary" />
              <span className="text-sm font-semibold">Loading your saved journeys…</span>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState query={filter} />
          ) : (
            <ul className="space-y-3">
              {filtered.map((j) => (
                <JourneyCard
                  key={j.id}
                  journey={j}
                  onEdit={()   => openEdit(j)}
                  onDelete={() => handleDelete(j.id)}
                />
              ))}
            </ul>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
