import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, User, ArrowRight } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { usePatients } from "@/hooks/usePatients";
import { useAppointmentsByDate } from "@/hooks/useAppointments";
import { CLINIC_HUBS, TOP_LINKS } from "@/config/clinicNav";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: Props) {
  const navigate = useNavigate();
  const { data: patients = [] } = usePatients();
  const { data: todayAppts = [] } = useAppointmentsByDate(new Date());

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
    ...TOP_LINKS.filter((l) => !l.isNew).map((l) => ({ title: l.title, url: l.url, hub: "" })),
    ...CLINIC_HUBS.flatMap((h) =>
      h.tabs.filter((t) => !t.isNew).map((t) => ({ title: t.title, url: t.url, hub: h.title })),
    ),
  ];

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search patients, appointments, pages..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        {patients.length > 0 && (
          <CommandGroup heading="Patients">
            {patients.slice(0, 200).map((p) => (
              <CommandItem
                key={p.id}
                value={`patient ${p.first_name} ${p.last_name} ${p.phone ?? ""} ${p.email ?? ""} ${p.id}`}
                onSelect={() => go(`/dashboard/patients/${p.id}`)}
              >
                <User className="mr-2 h-4 w-4" />
                <span>{p.first_name} {p.last_name}</span>
                {p.phone && <span className="ml-auto text-xs text-muted-foreground">{p.phone}</span>}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {todayAppts.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Today's appointments">
              {todayAppts.map((a) => {
                const name = a.patients ? `${a.patients.first_name} ${a.patients.last_name}` : "Patient";
                return (
                  <CommandItem
                    key={a.id}
                    value={`appointment ${name} ${a.appointment_time} ${a.treatments?.name ?? ""} ${a.id}`}
                    onSelect={() => go("/dashboard/appointments")}
                  >
                    <CalendarDays className="mr-2 h-4 w-4" />
                    <span>{name}</span>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {a.appointment_time?.slice(0, 5)} {a.treatments?.name ? `· ${a.treatments.name}` : ""}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </>
        )}
        <CommandSeparator />
        <CommandGroup heading="Go to">
          {pages.map((p) => (
            <CommandItem key={p.url} value={`page ${p.hub} ${p.title} ${p.url}`} onSelect={() => go(p.url)}>
              <ArrowRight className="mr-2 h-4 w-4" />
              <span>{p.title}</span>
              {p.hub && <span className="ml-auto text-xs text-muted-foreground">{p.hub}</span>}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
