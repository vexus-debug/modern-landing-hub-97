import { useMemo, useState } from "react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePatients } from "@/hooks/usePatients";
import { useStaff } from "@/hooks/useStaff";
import { useChairNames } from "@/hooks/useClinicChairs";
import { useCreateAppointment } from "@/hooks/useAppointments";
import { PRIORITIES, minutesToLabel } from "@/lib/visit-flow";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Walk-in check-in: puts the patient straight into today's waiting queue. */
export function CheckInDialog({ open, onOpenChange }: Props) {
  const [search, setSearch] = useState("");
  const [patientId, setPatientId] = useState("");
  const [reason, setReason] = useState("");
  const [priority, setPriority] = useState<string>("normal");
  const [staffId, setStaffId] = useState("");
  const [chair, setChair] = useState("");

  const { data: patients = [] } = usePatients();
  const { data: staff = [] } = useStaff();
  const chairs = useChairNames();
  const create = useCreateAppointment();

  const clinicians = staff.filter(
    (s) => ["dentist", "associate_dentist", "hygienist"].includes(s.role) && s.status === "active",
  );

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients.slice(0, 6);
    return patients
      .filter((p) => `${p.first_name} ${p.last_name} ${p.phone ?? ""}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [patients, search]);

  const reset = () => {
    setSearch("");
    setPatientId("");
    setReason("");
    setPriority("normal");
    setStaffId("");
    setChair("");
  };

  const submit = () => {
    if (!patientId || !staffId) return;
    const now = new Date();
    create.mutate(
      {
        patient_id: patientId,
        staff_id: staffId,
        appointment_date: format(now, "yyyy-MM-dd"),
        appointment_time: minutesToLabel(now.getHours() * 60 + now.getMinutes()),
        chair: chair || chairs[0],
        is_walk_in: true,
        priority,
        visit_reason: reason || undefined,
        status: "arrived",
        checked_in_at: now.toISOString(),
      },
      {
        onSuccess: () => {
          reset();
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Check in a patient</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ci-search">Patient</Label>
            <Input id="ci-search" placeholder="Search by name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className="max-h-40 overflow-y-auto rounded-md border border-border">
              {matches.length === 0 ? (
                <p className="p-3 text-xs text-muted-foreground">No matching patients</p>
              ) : (
                matches.map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => setPatientId(p.id)}
                    className={cn(
                      "flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-accent",
                      patientId === p.id && "bg-secondary/10 font-medium",
                    )}
                  >
                    <span>{p.first_name} {p.last_name}</span>
                    <span className="text-xs text-muted-foreground">{p.phone}</span>
                  </button>
                ))
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ci-reason">Reason for visit</Label>
            <Input id="ci-reason" placeholder="e.g. Toothache, check-up" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {PRIORITIES.map((p) => (
              <Button key={p} type="button" size="sm" variant={priority === p ? (p === "urgent" ? "destructive" : "default") : "outline"} onClick={() => setPriority(p)} className="capitalize">
                {p}
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Doctor</Label>
              <Select value={staffId} onValueChange={setStaffId}>
                <SelectTrigger><SelectValue placeholder="Choose" /></SelectTrigger>
                <SelectContent>
                  {clinicians.map((s) => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Chair</Label>
              <Select value={chair} onValueChange={setChair}>
                <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                <SelectContent>
                  {chairs.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={!patientId || !staffId || create.isPending}>Check in</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
