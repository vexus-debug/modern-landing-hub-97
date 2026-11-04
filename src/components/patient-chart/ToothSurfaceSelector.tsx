import { cn } from "@/lib/utils";
import { isAnterior, formatSurfaces } from "@/lib/phase2-clinical";

interface ToothSurfaceSelectorProps {
  tooth: number;
  value: string[];
  onChange: (surfaces: string[]) => void;
}

/**
 * MODBLI surface picker drawn as a tooth crown seen from above:
 * Buccal on top, Lingual at the bottom, Mesial/Distal at the sides,
 * Occlusal (posterior) or Incisal (anterior) in the centre.
 */
export function ToothSurfaceSelector({ tooth, value, onChange }: ToothSurfaceSelectorProps) {
  const centre = isAnterior(tooth) ? { code: "I", label: "Incisal" } : { code: "O", label: "Occlusal" };
  const toggle = (code: string) =>
    onChange(value.includes(code) ? value.filter((c) => c !== code) : [...value, code]);

  const Seg = ({ code, label, className }: { code: string; label: string; className: string }) => {
    const on = value.includes(code);
    return (
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${label} surface`}
        title={label}
        onClick={() => toggle(code)}
        className={cn(
          "flex min-h-11 min-w-11 items-center justify-center border text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          on
            ? "bg-primary text-primary-foreground border-primary"
            : "bg-background text-muted-foreground border-border hover:bg-muted",
          className,
        )}
      >
        {code}
      </button>
    );
  };

  return (
    <div className="flex items-center gap-4">
      <div className="grid grid-cols-3 grid-rows-3 gap-1" role="group" aria-label={`Surfaces for tooth ${tooth}`}>
        <span />
        <Seg code="B" label="Buccal / Facial" className="rounded-t-xl" />
        <span />
        <Seg code="M" label="Mesial" className="rounded-l-xl" />
        <Seg code={centre.code} label={centre.label} className="rounded-md" />
        <Seg code="D" label="Distal" className="rounded-r-xl" />
        <span />
        <Seg code="L" label="Lingual" className="rounded-b-xl" />
        <span />
      </div>
      <div className="text-xs text-muted-foreground space-y-1">
        <p>Tap the surfaces involved.</p>
        <p className="font-mono text-sm text-foreground">{formatSurfaces(value) || "None"}</p>
      </div>
    </div>
  );
}
