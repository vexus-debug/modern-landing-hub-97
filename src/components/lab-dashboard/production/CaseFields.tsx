import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { TOOTH_ROLES, STUMP_SHADES } from "@/lib/ld-production";

export interface ToothEntry { tooth: number; role: string }

const UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

/** FDI tooth grid. Click to add; click again to cycle the role; last role removes it. */
export function TeethPicker({ value, onChange }: { value: ToothEntry[]; onChange: (v: ToothEntry[]) => void }) {
  const roleOf = (t: number) => value.find((v) => v.tooth === t)?.role;
  const click = (t: number) => {
    const r = roleOf(t);
    if (!r) return onChange([...value, { tooth: t, role: TOOTH_ROLES[0] }]);
    const i = TOOTH_ROLES.indexOf(r as any);
    if (i === TOOTH_ROLES.length - 1) return onChange(value.filter((v) => v.tooth !== t));
    onChange(value.map((v) => (v.tooth === t ? { ...v, role: TOOTH_ROLES[i + 1] } : v)));
  };
  const row = (teeth: number[]) => (
    <div className="grid grid-cols-16 gap-0.5" style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}>
      {teeth.map((t) => {
        const r = roleOf(t);
        return (
          <button key={t} type="button" onClick={() => click(t)} title={r ?? "Not selected"}
            className={cn("rounded border text-[10px] leading-tight py-1 transition-colors",
              r ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-muted border-border")}>
            <div className="font-semibold">{t}</div>
            <div className="truncate px-0.5">{r ? r.slice(0, 4) : "·"}</div>
          </button>
        );
      })}
    </div>
  );
  return (
    <div className="space-y-1">
      {row(UPPER)}
      {row(LOWER)}
      <p className="text-[11px] text-muted-foreground">Tap a tooth to add it. Tap again to change: {TOOTH_ROLES.join(" → ")} → remove.</p>
    </div>
  );
}

export interface ShadeMap { cervical?: string; body?: string; incisal?: string; stump?: string }

export function ShadeMapFields({ value, onChange }: { value: ShadeMap; onChange: (v: ShadeMap) => void }) {
  const set = (k: keyof ShadeMap, v: string) => onChange({ ...value, [k]: v });
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {(["cervical", "body", "incisal"] as const).map((k) => (
        <div key={k}>
          <Label className="text-xs capitalize">{k}</Label>
          <Input value={value[k] ?? ""} onChange={(e) => set(k, e.target.value)} placeholder="e.g. A2" className="h-8" />
        </div>
      ))}
      <div>
        <Label className="text-xs">Stump</Label>
        <Select value={value.stump ?? ""} onValueChange={(v) => set("stump", v)}>
          <SelectTrigger className="h-8"><SelectValue placeholder="ND" /></SelectTrigger>
          <SelectContent>{STUMP_SHADES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </div>
  );
}
