import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ClipboardList, Building2 } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useLdCases } from "@/hooks/useLabDashboard";
import { LAB_HUBS, LAB_TOP_LINKS } from "@/config/labNav";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Mounted only while the palette is open so case data isn't fetched on every lab page.
function PaletteCases({ go }: { go: (url: string) => void }) {
  const { data: cases = [] } = useLdCases();
  if (!cases.length) return null;
  return (
    <CommandGroup heading="Cases">
      {cases.slice(0, 50).map((c: any) => (
        <CommandItem
          key={c.id}
          value={`case ${c.case_number ?? ""} ${c.patient_name ?? ""} ${c.clinic_name ?? ""} ${c.work_type_name ?? ""} ${c.id}`}
          onSelect={() => go(`/lab-dashboard/cases/${c.id}`)}
        >
          <ClipboardList className="mr-2 h-4 w-4" />
          <span>{c.patient_name || c.case_number || "Case"}</span>
          <span className="ml-auto text-xs text-muted-foreground">{c.work_type_name ?? ""}</span>
        </CommandItem>
      ))}
    </CommandGroup>
  );
}

export function LabCommandPalette({ open, onOpenChange }: Props) {
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const go = (url: string) => {
    onOpenChange(false);
    navigate(url);
  };

  const pages = [
    ...LAB_TOP_LINKS.filter((l) => !l.isNew).map((l) => ({ title: l.title, url: l.url, hub: "" })),
    ...LAB_HUBS.flatMap((h) =>
      h.tabs
        .filter((t) => !t.isNew)
        .flatMap((t) => [
          { title: t.title, url: t.url, hub: h.title },
          ...(t.subtabs ?? [])
            .filter((s) => !s.isNew)
            .map((s) => ({ title: s.title, url: s.url, hub: `${h.title} · ${t.title}` })),
        ]),
    ),
  ];

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search cases, clients, pages..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        {open && <PaletteCases go={go} />}
        <CommandSeparator />
        <CommandGroup heading="Go to">
          {pages.map((p) => (
            <CommandItem key={p.url} value={`page ${p.hub} ${p.title} ${p.url}`} onSelect={() => go(p.url)}>
              <Building2 className="mr-2 h-4 w-4" />
              <span>{p.title}</span>
              {p.hub && <span className="ml-auto text-xs text-muted-foreground">{p.hub}</span>}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
      <CommandSeparator />
      <div className="px-3 py-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
        <ArrowRight className="h-3 w-3" /> Type to search, Enter to open
      </div>
    </CommandDialog>
  );
}
