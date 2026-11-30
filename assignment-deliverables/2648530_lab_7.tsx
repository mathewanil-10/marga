import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Pencil,
  Search,
  TrainFront,
  BusFront,
  CarFront,
  Route as AutoIcon,
  Bike,
  Footprints,
  Clock3,
  IndianRupee,
  MapPin,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  Gauge,
  Sparkles,
  Navigation,
} from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { GenericForm, type FieldOption } from "@/components/ui/GenericForm";
import { Header, Footer } from "@/components/marga";

export const Route = createFileRoute("/manage")({
  component: ManagePage,
});

export interface RouteItem {
  id: number | string;
  origin: string;
  destination: string;
  mode: string;
  cost: number;
  duration: number;
  trafficLevel?: string;
  distance?: number;
}

type RouteFormData = {
  origin: string;
  destination: string;
  mode: string;
  cost: number | "";
  duration: number | "";
  trafficLevel: string;
};

const API_URL = "http://localhost:4000/routes";

const MODE_OPTIONS: FieldOption[] = [
  { value: "metro", label: "🚇 Metro" },
  { value: "bus", label: "🚌 Bus" },
  { value: "cab", label: "🚕 Cab" },
  { value: "auto", label: "🛺 Auto" },
  { value: "bike", label: "🚲 Bike" },
  { value: "walking", label: "🚶 Walking" },
];

const TRAFFIC_OPTIONS: FieldOption[] = [
  { value: "low", label: "🟢 Low Traffic (Fast flow)" },
  { value: "medium", label: "🟡 Medium Traffic (Normal)" },
  { value: "high", label: "🔴 High Traffic (Peak congestion)" },
];

const MODE_ICONS: Record<string, React.ElementType> = {
  metro: TrainFront,
  bus: BusFront,
  cab: CarFront,
  auto: AutoIcon,
  bike: Bike,
  walking: Footprints,
};

const EMPTY_FORM: RouteFormData = {
  origin: "",
  destination: "",
  mode: "metro",
  cost: 25,
  duration: 20,
  trafficLevel: "medium",
};

function ManagePage() {
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("");
  const [editing, setEditing] = useState<RouteItem | null>(null);
  const [showForm, setShowForm] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [deletingRoute, setDeletingRoute] = useState<RouteItem | null>(null);

  // Auto-dismiss notification after 4 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [notification]);

  // READ - Fetch all routes from backend
  const fetchRoutes = async () => {
    setLoading(true);
    setApiError(null);
    try {
      const res = await fetch(API_URL);
      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}: ${res.statusText}`);
      }
      const data = await res.json();
      setRoutes(data);
    } catch (err: any) {
      console.error("Fetch error:", err);
      setApiError(err.message || "Failed to connect to backend server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutes();
  }, []);

  // Validation function for GenericForm
  const validateRoute = (vals: RouteFormData): string | null => {
    if (!vals.origin || !vals.origin.trim()) return "Starting Origin location is required";
    if (!vals.destination || !vals.destination.trim()) return "Destination location is required";
    if (!vals.mode) return "Please choose a travel mode";
    if (vals.cost === "" || Number(vals.cost) < 0) return "Cost must be a valid non-negative number";
    if (vals.duration === "" || Number(vals.duration) <= 0) return "Duration must be greater than 0 minutes";
    return null;
  };

  // CREATE (POST) & UPDATE (PUT) Handler
  const handleFormSubmit = async (values: RouteFormData) => {
    const payload = {
      origin: values.origin.trim(),
      destination: values.destination.trim(),
      mode: values.mode,
      cost: Number(values.cost),
      duration: Number(values.duration),
      trafficLevel: values.trafficLevel || "medium",
    };

    if (editing) {
      // UPDATE (PUT)
      try {
        const res = await fetch(`${API_URL}/${editing.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, id: editing.id }),
        });
        if (!res.ok) throw new Error(`Update failed (HTTP ${res.status})`);
        const updatedItem = await res.json();

        // Update state in place
        setRoutes((prev) => prev.map((r) => (String(r.id) === String(updatedItem.id) ? updatedItem : r)));
        setEditing(null);
        setShowForm(false);
        setNotification({
          type: "success",
          message: `Route from "${updatedItem.origin}" to "${updatedItem.destination}" was successfully updated.`,
        });
      } catch (err: any) {
        console.error("Update error:", err);
        setNotification({
          type: "error",
          message: `Failed to update route: ${err.message}`,
        });
      }
    } else {
      // CREATE (POST)
      try {
        const res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`Creation failed (HTTP ${res.status})`);
        const createdItem = await res.json();

        // Append to state in place
        setRoutes((prev) => [...prev, createdItem]);
        setShowForm(false);
        setNotification({
          type: "success",
          message: `New route "${createdItem.origin} → ${createdItem.destination}" was successfully created!`,
        });
      } catch (err: any) {
        console.error("Create error:", err);
        setNotification({
          type: "error",
          message: `Failed to create route: ${err.message}`,
        });
      }
    }
  };

  // DELETE Handler
  const confirmDelete = async () => {
    if (!deletingRoute) return;
    const targetId = deletingRoute.id;
    const targetLabel = `${deletingRoute.origin} → ${deletingRoute.destination}`;
    try {
      const res = await fetch(`${API_URL}/${targetId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(`Delete failed (HTTP ${res.status})`);

      setRoutes((prev) => prev.filter((r) => String(r.id) !== String(targetId)));
      setNotification({
        type: "success",
        message: `Route "${targetLabel}" was successfully deleted.`,
      });
    } catch (err: any) {
      console.error("Delete error:", err);
      setNotification({
        type: "error",
        message: `Failed to delete route: ${err.message}`,
      });
    } finally {
      setDeletingRoute(null);
    }
  };

  // Dynamic live search filter
  const filteredRoutes = useMemo(() => {
    if (!filter.trim()) return routes;
    const q = filter.toLowerCase().trim();
    return routes.filter(
      (r) =>
        r.origin.toLowerCase().includes(q) ||
        r.destination.toLowerCase().includes(q) ||
        r.mode.toLowerCase().includes(q) ||
        (r.trafficLevel && r.trafficLevel.toLowerCase().includes(q))
    );
  }, [routes, filter]);

  // Initial values for GenericForm
  const formInitialValues: RouteFormData = useMemo(() => {
    if (editing) {
      return {
        origin: editing.origin,
        destination: editing.destination,
        mode: editing.mode,
        cost: editing.cost,
        duration: editing.duration,
        trafficLevel: editing.trafficLevel || "medium",
      };
    }
    return EMPTY_FORM;
  }, [editing]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 pt-24 pb-16">
        {/* Navigation Breadcrumb / Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground hover:text-foreground">
                <Link to="/">
                  <ArrowLeft className="size-4 mr-1.5" /> Back to Home
                </Link>
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-primary/10 text-primary">
                <Navigation className="size-6" />
              </span>
              <div>
                <h1 className="font-display text-3xl font-extrabold tracking-tight">Manage Travel Routes</h1>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Complete CRUD Management with live JSON Server REST API synchronization
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchRoutes}
              disabled={loading}
              className="gap-1.5 rounded-full"
              title="Refresh routes from backend"
            >
              <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} />
              Refresh
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setShowForm((prev) => !prev);
              }}
              className="gap-2 rounded-full font-bold shadow-md cursor-pointer"
            >
              {showForm && !editing ? (
                <>
                  <X className="size-4" /> Close Form
                </>
              ) : (
                <>
                  <Plus className="size-4" /> Add Route
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Global Notification Banner */}
        {notification && (
          <div
            className={`mt-6 p-4 rounded-xl border flex items-center justify-between gap-3 animate-in slide-in-from-top-2 ${
              notification.type === "success"
                ? "bg-secondary/15 border-secondary/30 text-secondary-foreground"
                : "bg-destructive/15 border-destructive/30 text-destructive"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {notification.type === "success" ? (
                <CheckCircle2 className="size-5 text-secondary shrink-0" />
              ) : (
                <AlertCircle className="size-5 text-destructive shrink-0" />
              )}
              <span className="font-medium text-sm">{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="p-1 hover:opacity-75 transition-opacity"
              aria-label="Dismiss notification"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        {/* API Error Banner */}
        {apiError && (
          <div className="mt-6 p-5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="size-6 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-base">Backend Connection Offline</h3>
                <p className="text-sm mt-0.5 text-destructive/90">
                  {apiError}. Make sure JSON Server is running locally on port 4000:
                </p>
                <code className="inline-block mt-2 px-3 py-1 bg-destructive/20 rounded-md font-mono text-xs font-bold text-destructive">
                  npm run json-server
                </code>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={fetchRoutes} className="border-destructive/40 text-destructive hover:bg-destructive/10 shrink-0">
              Retry Connection
            </Button>
          </div>
        )}

        {/* Form Section (Create / Update) */}
        {showForm && (
          <section className="mt-8 p-6 sm:p-8 rounded-2xl bg-card border border-border shadow-lg animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-border">
              <div className="flex items-center gap-2.5">
                <span className="size-8 rounded-lg bg-primary/10 text-primary grid place-items-center">
                  {editing ? <Pencil className="size-4" /> : <Plus className="size-4" />}
                </span>
                <div>
                  <h2 className="font-display text-xl font-bold">
                    {editing ? `Update Route #${editing.id}` : "Create New Commute Route"}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {editing ? "Modify the parameters below and submit to save changes." : "Enter origin, destination, and transit attributes."}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowForm(false);
                  setEditing(null);
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-4 mr-1" /> Cancel
              </Button>
            </div>

            <GenericForm<RouteFormData>
              key={editing ? String(editing.id) : "new-route-form"}
              initialValues={formInitialValues}
              fieldLabels={{
                origin: "Starting Location (Origin)",
                destination: "Destination Location",
                mode: "Travel Transit Mode",
                cost: "Estimated Fare Cost (₹)",
                duration: "Estimated Travel Time (Minutes)",
                trafficLevel: "Congestion / Traffic Level",
              }}
              numberFields={["cost", "duration"]}
              radioOptions={{
                mode: MODE_OPTIONS,
              }}
              selectOptions={{
                trafficLevel: TRAFFIC_OPTIONS,
              }}
              onSubmit={handleFormSubmit}
              validate={validateRoute}
              submitLabel={editing ? "Update Route (Save Changes)" : "Create & Add Route (POST)"}
              className="max-w-2xl"
            />
          </section>
        )}

        {/* Search Toolbar & Statistics */}
        <div className="mt-8 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by origin, destination, or mode (e.g. metro)..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="pl-10 h-11 bg-card border-input rounded-xl text-sm"
            />
            {filter && (
              <button
                onClick={() => setFilter("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                title="Clear search filter"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 self-end md:self-auto text-xs font-semibold text-muted-foreground">
            <span className="px-3 py-1.5 rounded-full bg-muted border border-border">
              Total Routes: <strong className="text-foreground">{routes.length}</strong>
            </span>
            {filter && (
              <span className="px-3 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                Matches Found: <strong>{filteredRoutes.length}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Routes Display Section */}
        <section className="mt-6">
          {loading ? (
            <div className="py-20 text-center flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <RefreshCw className="size-8 animate-spin text-primary" />
              <p className="font-semibold text-sm">Loading routes from backend...</p>
            </div>
          ) : filteredRoutes.length === 0 ? (
            <div className="py-20 text-center rounded-2xl border border-dashed border-border bg-card/40 p-8">
              <MapPin className="size-10 mx-auto text-muted-foreground/40 mb-3" />
              <h3 className="font-display text-lg font-bold">No Routes Found</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
                {filter
                  ? `No routes matched your search query "${filter}". Try resetting your filter.`
                  : "No routes currently in the database. Click 'Add Route' above to create one."}
              </p>
              {filter ? (
                <Button variant="outline" size="sm" onClick={() => setFilter("")} className="mt-4">
                  Reset Filter
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditing(null);
                    setShowForm(true);
                  }}
                  className="mt-4"
                >
                  <Plus className="size-4 mr-1.5" /> Add Your First Route
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRoutes.map((route) => {
                const IconComponent = MODE_ICONS[route.mode.toLowerCase()] || Navigation;
                const isCurrentlyEditing = editing && String(editing.id) === String(route.id);

                return (
                  <div
                    key={route.id}
                    className={`route-card border flex flex-col justify-between transition-all ${
                      isCurrentlyEditing ? "ring-2 ring-primary border-primary shadow-md" : "border-border"
                    }`}
                  >
                    <div>
                      {/* Card Header: Mode Badge & Route ID */}
                      <div className="flex items-center justify-between pb-3 border-b border-border/60">
                        <div className="flex items-center gap-2">
                          <span className="p-2 rounded-lg bg-primary/10 text-primary">
                            <IconComponent className="size-4" />
                          </span>
                          <span className="font-display font-bold text-sm uppercase tracking-wider capitalize">
                            {route.mode}
                          </span>
                        </div>
                        <Badge variant="outline" className="font-mono text-[11px] text-muted-foreground">
                          ID: #{route.id}
                        </Badge>
                      </div>

                      {/* Origin → Destination */}
                      <div className="py-4">
                        <div className="flex items-start gap-2.5">
                          <MapPin className="size-4 text-primary shrink-0 mt-0.5" />
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                              Origin
                            </span>
                            <span className="font-semibold text-base text-foreground leading-snug">
                              {route.origin}
                            </span>
                          </div>
                        </div>

                        <div className="my-2 ml-2 pl-3 border-l-2 border-dashed border-border py-1">
                          <span className="text-xs text-muted-foreground font-medium">Direct Connection</span>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <Navigation className="size-4 text-secondary shrink-0 mt-0.5" />
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                              Destination
                            </span>
                            <span className="font-semibold text-base text-foreground leading-snug">
                              {route.destination}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Metrics: Fare, Duration, Traffic */}
                      <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-muted/50 border border-border/50 text-xs">
                        <div className="flex items-center gap-1.5">
                          <IndianRupee className="size-3.5 text-primary shrink-0" />
                          <div>
                            <span className="text-muted-foreground block text-[10px]">Estimated Fare</span>
                            <span className="font-bold text-foreground">₹{route.cost}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Clock3 className="size-3.5 text-secondary shrink-0" />
                          <div>
                            <span className="text-muted-foreground block text-[10px]">Transit Time</span>
                            <span className="font-bold text-foreground">{route.duration} mins</span>
                          </div>
                        </div>
                      </div>

                      {route.trafficLevel && (
                        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Gauge className="size-3.5 text-muted-foreground/70" />
                          <span>Traffic:</span>
                          <span
                            className={`font-semibold capitalize px-2 py-0.5 rounded-full text-[10px] ${
                              route.trafficLevel === "low"
                                ? "bg-green-500/10 text-green-700 dark:text-green-400"
                                : route.trafficLevel === "high"
                                ? "bg-red-500/10 text-red-700 dark:text-red-400"
                                : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                            }`}
                          >
                            {route.trafficLevel}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Card Actions: Edit & Delete */}
                    <div className="pt-4 mt-4 border-t border-border/60 flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditing(route);
                          setShowForm(true);
                          window.scrollTo({ top: 180, behavior: "smooth" });
                        }}
                        className="gap-1.5 text-xs font-semibold cursor-pointer"
                        title="Edit this route"
                      >
                        <Pencil className="size-3.5" /> Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeletingRoute(route)}
                        className="gap-1.5 text-xs font-semibold cursor-pointer"
                        title="Delete this route"
                      >
                        <Trash2 className="size-3.5" /> Delete
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Delete Confirmation Modal Dialog */}
        {deletingRoute && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-card text-card-foreground border border-border rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
              <div className="flex items-start gap-3">
                <span className="p-2.5 rounded-xl bg-destructive/15 text-destructive shrink-0">
                  <Trash2 className="size-6" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold">Delete Route Confirmation</h3>
                  <p className="text-sm text-muted-foreground mt-1.5">
                    Are you sure you want to permanently delete the route from{" "}
                    <strong className="text-foreground">{deletingRoute.origin}</strong> to{" "}
                    <strong className="text-foreground">{deletingRoute.destination}</strong> (Mode:{" "}
                    <span className="capitalize">{deletingRoute.mode}</span>)?
                  </p>
                  <p className="text-xs text-destructive mt-2">
                    This action executes a <code className="font-mono font-bold">DELETE</code> request and cannot be undone.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-border">
                <Button variant="outline" size="sm" onClick={() => setDeletingRoute(null)}>
                  Cancel
                </Button>
                <Button variant="destructive" size="sm" onClick={confirmDelete} className="gap-1.5 font-bold cursor-pointer">
                  <Trash2 className="size-4" /> Yes, Delete Route
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
