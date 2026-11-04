import { ReactNode, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { Eye, EyeOff, Loader2, ShieldCheck, Mail, KeyRound, FlaskConical, Stethoscope, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import logo from "@/assets/logo.jpg";

type Portal = "clinic" | "lab";

interface AuthShellProps {
  portal: Portal;
  onSubmit: (email: string, password: string) => Promise<string | null>;
}

const ease = [0.16, 1, 0.3, 1] as const;

type Row = { label: string; detail: string; status: string; tone: "live" | "wait" | "done" };

const showcase: Record<Portal, { heading: string; body: string; boardTitle: string; rows: Row[] }> = {
  clinic: {
    heading: "Every chair, every patient, one calm workspace.",
    body: "Schedules, charts, billing and the lab. Run your whole day at Vista Dental from one place.",
    boardTitle: "Today's chairs",
    rows: [
      { label: "Chair 1", detail: "Scaling and polishing", status: "In chair", tone: "live" },
      { label: "Chair 2", detail: "Root canal review", status: "Waiting", tone: "wait" },
      { label: "Chair 3", detail: "Crown fitting", status: "Check-out", tone: "done" },
    ],
  },
  lab: {
    heading: "From impression to delivery, tracked at every bench.",
    body: "Impression n Teeth lab staff manage cases, technicians and turnaround in one view.",
    boardTitle: "Cases on the bench",
    rows: [
      { label: "Zirconia crown", detail: "Milling bench", status: "In progress", tone: "live" },
      { label: "Partial denture", detail: "Awaiting try-in", status: "Waiting", tone: "wait" },
      { label: "Night guard", detail: "Quality check passed", status: "Ready", tone: "done" },
    ],
  },
};

const toneClass: Record<Row["tone"], string> = {
  live: "bg-sidebar-primary/20 text-sidebar-primary ring-sidebar-primary/40",
  wait: "bg-sidebar-foreground/10 text-sidebar-foreground ring-sidebar-foreground/25",
  done: "bg-sidebar-primary-foreground/10 text-sidebar-primary-foreground ring-sidebar-primary-foreground/25",
};

function Board({ portal, compact = false }: { portal: Portal; compact?: boolean }) {
  const s = showcase[portal];
  const reduce = useReducedMotion();
  return (
    <div className={cn("auth-board rounded-2xl p-4", compact ? "" : "p-5")} aria-hidden="true">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-sidebar-primary-foreground">{s.boardTitle}</p>
        <span className="flex items-center gap-1.5 text-xs text-sidebar-foreground/75">
          <span className="relative flex h-2 w-2">
            {!reduce && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sidebar-primary opacity-60" />}
            <span className="relative inline-flex h-2 w-2 rounded-full bg-sidebar-primary" />
          </span>
          Live
        </span>
      </div>
      <ul className={cn("mt-3 space-y-2", compact && "space-y-1.5")}>
        {s.rows.slice(0, compact ? 2 : 3).map((r, i) => (
          <motion.li
            key={portal + r.label}
            initial={reduce ? false : { opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25 + i * 0.08, duration: 0.4, ease }}
            className="flex items-center justify-between gap-3 rounded-xl bg-sidebar-foreground/[0.06] px-3 py-2.5"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-sidebar-primary-foreground">{r.label}</p>
              <p className="truncate text-xs text-sidebar-foreground/70">{r.detail}</p>
            </div>
            <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ring-1", toneClass[r.tone])}>{r.status}</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

export function AuthShell({ portal, onSubmit }: AuthShellProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controls = useAnimationControls();
  const s = showcase[portal];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const err = await onSubmit(email, password);
    setLoading(false);
    if (err) {
      setError(err);
      controls.start({ x: [0, -8, 8, -6, 6, -3, 0], transition: { duration: 0.4 } });
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr] bg-background">
      {/* Desktop showcase */}
      <aside className="auth-showcase relative hidden lg:flex flex-col justify-between overflow-hidden p-12 text-sidebar-foreground">
        <div className="auth-glow pointer-events-none absolute -top-40 -left-32 h-[520px] w-[520px] rounded-full" />
        <div className="auth-glow pointer-events-none absolute -bottom-48 right-[-120px] h-[460px] w-[460px] rounded-full opacity-60" />

        <Link to="/" className="relative z-10 flex items-center gap-3 w-fit rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
          <img src={logo} alt="Vista Dental" className="h-11 w-11 rounded-xl object-cover ring-1 ring-sidebar-border" />
          <div className="leading-tight">
            <p className="font-display text-base font-bold text-sidebar-primary-foreground">Vista Dental Care</p>
            <p className="text-xs text-sidebar-foreground/60">Abuja, Nigeria</p>
          </div>
        </Link>

        <motion.div
          key={portal}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
          className="relative z-10 max-w-lg"
        >
          <h2 className="font-display text-[2.75rem] font-bold leading-[1.05] tracking-tight text-sidebar-primary-foreground text-balance">
            {s.heading}
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-sidebar-foreground/75">{s.body}</p>
          <div className="mt-10 max-w-md">
            <Board portal={portal} />
          </div>
        </motion.div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-sidebar-foreground/60">
          <ShieldCheck className="h-4 w-4 text-sidebar-primary" />
          Secure staff access. Accounts are created by your administrator.
        </div>
      </aside>

      {/* Form side */}
      <main className="relative flex flex-col lg:items-center lg:justify-center lg:px-10 lg:py-10">
        {/* Mobile brand band */}
        <div className="auth-showcase relative overflow-hidden px-5 pb-20 pt-6 lg:hidden">
          <div className="auth-glow pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full" />
          <div className="relative z-10 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
              <img src={logo} alt="Vista Dental" className="h-10 w-10 rounded-xl object-cover ring-1 ring-sidebar-border" />
              <p className="font-display text-base font-bold text-sidebar-primary-foreground">Vista Dental Care</p>
            </Link>
          </div>
          <motion.h2
            key={portal}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease }}
            className="relative z-10 mt-7 font-display text-2xl font-bold leading-tight text-sidebar-primary-foreground text-balance"
          >
            {s.heading}
          </motion.h2>
          <div className="relative z-10 mt-5">
            <Board portal={portal} compact />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          className="auth-card relative z-10 mx-4 -mt-12 mb-8 rounded-3xl p-6 sm:mx-auto sm:w-full sm:max-w-[440px] sm:p-8 lg:m-0 lg:max-w-[420px] lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none lg:ring-0"
        >
          {/* Portal switcher */}
          <div role="tablist" aria-label="Choose portal" className="relative grid grid-cols-2 rounded-2xl bg-muted p-1 text-sm font-medium">
            {(["clinic", "lab"] as Portal[]).map((p) => {
              const active = p === portal;
              return (
                <Link
                  key={p}
                  to={p === "clinic" ? "/login" : "/lab-login"}
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    "relative z-10 flex h-11 items-center justify-center gap-2 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="portal-pill"
                      className="absolute inset-0 -z-10 rounded-xl bg-card shadow-sm ring-1 ring-border/60"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.45 }}
                    />
                  )}
                  {p === "clinic" ? <Stethoscope className="h-4 w-4" /> : <FlaskConical className="h-4 w-4" />}
                  {p === "clinic" ? "Clinic staff" : "Dental lab"}
                </Link>
              );
            })}
          </div>

          <div className="mt-7">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              {portal === "clinic" ? "Welcome back" : "Lab sign in"}
            </h1>
            <p className="mt-1.5 text-[15px] text-muted-foreground">
              {portal === "clinic" ? "Sign in to manage today's clinic." : "Sign in to Impression n Teeth lab."}
            </p>
          </div>

          <motion.form animate={controls} onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder={portal === "clinic" ? "you@vistadentalcare.com" : "you@lab.com"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!error}
                  required
                  className="auth-input pl-11"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!error}
                  required
                  className="auth-input pl-11 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <motion.p
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                {error}
              </motion.p>
            )}

            <button type="submit" disabled={loading} className="auth-button">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
                </>
              ) : portal === "clinic" ? "Sign in" : "Sign in to lab"}
            </button>
          </motion.form>

          <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-muted/60 px-3.5 py-3 text-sm text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
            <p>Need an account or forgot your password? Ask your administrator.</p>
          </div>
          <div className="mt-4 flex justify-center">
            <Link to="/" className="inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <ArrowLeft className="h-4 w-4" /> Back to website
            </Link>
          </div>
        </motion.div>
      </main>
    </div>
  );
}

export type { Portal };
export type AuthShellChildren = ReactNode;
