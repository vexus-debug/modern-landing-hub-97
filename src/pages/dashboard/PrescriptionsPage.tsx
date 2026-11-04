import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Printer, FileText, MessageCircle, Copy, Search } from "lucide-react";
import { CreatePrescriptionDialog } from "@/components/dashboard/CreatePrescriptionDialog";
import { usePrescriptions } from "@/hooks/usePrescriptions";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { useClinicSettings } from "@/hooks/useClinicSettings";
import { formatPrescriptionMessage, shareViaWhatsApp } from "@/lib/prescription-share";
import { toast } from "@/hooks/use-toast";

const stagger = {
  container: { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } },
  item: { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.3 } } },
};

export default function PrescriptionsPage() {
  const [rxOpen, setRxOpen] = useState(false);
  const { data: prescriptions = [], isLoading } = usePrescriptions();
  const { data: clinicSettings } = useClinicSettings();
  const [initial, setInitial] = useState<React.ComponentProps<typeof CreatePrescriptionDialog>["initial"]>(null);
  const [search, setSearch] = useState("");
  const [doctor, setDoctor] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const doctors = useMemo(() => {
    const m = new Map<string, string>();
    prescriptions.forEach((rx) => m.set(rx.dentist_id, rx.staff?.full_name || "Unknown"));
    return [...m.entries()];
  }, [prescriptions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prescriptions.filter((rx) => {
      if (doctor !== "all" && rx.dentist_id !== doctor) return false;
      if (from && rx.prescription_date < from) return false;
      if (to && rx.prescription_date > to) return false;
      if (!q) return true;
      const hay = `${rx.patients?.first_name ?? ""} ${rx.patients?.last_name ?? ""} ${rx.prescription_medications.map((m) => m.name).join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [prescriptions, search, doctor, from, to]);

  const openNew = () => { setInitial(null); setRxOpen(true); };
  const duplicate = (rx: typeof prescriptions[number]) => {
    setInitial({
      patientId: rx.patient_id,
      dentistId: rx.dentist_id,
      medications: rx.prescription_medications.map(({ name, dosage, frequency, duration, route }) => ({ name, dosage, frequency, duration, route })),
    });
    setRxOpen(true);
  };

  const handleWhatsAppShare = (rx: typeof prescriptions[number]) => {
    if (!rx.patients) return;
    const phone = rx.patients.phone;
    if (!phone) {
      toast({
        title: "No phone number",
        description: "This patient doesn't have a phone number on file.",
        variant: "destructive",
      });
      return;
    }
    const message = formatPrescriptionMessage({
      patientName: `${rx.patients.first_name} ${rx.patients.last_name}`,
      dentistName: rx.staff?.full_name || "Unknown",
      date: rx.prescription_date,
      diagnosis: rx.diagnosis,
      notes: rx.notes,
      medications: rx.prescription_medications,
      clinicName: clinicSettings?.clinic_name,
    });
    shareViaWhatsApp(phone, message);
  };

  const handlePrint = (rx: typeof prescriptions[number]) => {
    const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
    const patient = rx.patients ? `${rx.patients.first_name} ${rx.patients.last_name}` : "Unknown";
    const meds = rx.prescription_medications
      .map((m, i) => `<tr><td>${i + 1}</td><td>${esc(m.name)}</td><td>${esc(m.route || "")}</td><td>${esc(m.dosage)} ${esc(m.frequency)}</td><td>${esc(m.duration)}</td></tr>`)
      .join("");
    const w = window.open("", "_blank", "width=800,height=900");
    if (!w) {
      toast({ title: "Pop-up blocked", description: "Allow pop-ups to print prescriptions.", variant: "destructive" });
      return;
    }
    w.document.write(`<!doctype html><html><head><title>Prescription - ${esc(patient)}</title><style>
      body{font-family:Georgia,serif;padding:40px;color:#111}h1{margin:0 0 4px;font-size:22px}
      .muted{color:#555;font-size:13px}table{width:100%;border-collapse:collapse;margin-top:20px}
      th,td{border-bottom:1px solid #ddd;padding:8px;text-align:left;font-size:14px}
      .sig{margin-top:60px;border-top:1px solid #111;width:220px;padding-top:6px;font-size:13px}
    </style></head><body>
      <h1>${esc(clinicSettings?.clinic_name || "Prescription")}</h1>
      <p class="muted">Date: ${esc(rx.prescription_date)}</p><hr/>
      <p><strong>Patient:</strong> ${esc(patient)}</p>
      <p><strong>Prescriber:</strong> ${esc(rx.staff?.full_name || "Unknown")}</p>
      ${rx.diagnosis ? `<p><strong>Diagnosis:</strong> ${esc(rx.diagnosis)}</p>` : ""}
      <table><thead><tr><th>#</th><th>Medication</th><th>Route</th><th>Dosage</th><th>Duration</th></tr></thead><tbody>${meds}</tbody></table>
      ${rx.notes ? `<p style="margin-top:20px"><strong>Notes:</strong> ${esc(rx.notes)}</p>` : ""}
      ${rx.doctor_signature && /^data:image\/png;base64,/.test(rx.doctor_signature) ? `<img src="${rx.doctor_signature}" style="height:70px;margin-top:40px"/>` : ""}
      <div class="sig" ${rx.doctor_signature ? 'style="margin-top:4px"' : ""}>Signature${rx.staff?.full_name ? ` — ${esc(rx.staff.full_name)}` : ""}</div>
    </body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 300);
  };


  return (
    <div className="space-y-6">
      <PageHeader title="Prescriptions" description="Digital prescriptions and medication records">
        <Button size="sm" className="bg-secondary hover:bg-secondary/90 shadow-lg shadow-secondary/20" onClick={openNew}>
          <Plus className="mr-2 h-4 w-4" />
          New Prescription
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-end gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search patient or medicine" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={doctor} onValueChange={setDoctor}>
          <SelectTrigger className="w-48"><SelectValue placeholder="All doctors" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All doctors</SelectItem>
            {doctors.map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1">
          <Input type="date" aria-label="From date" className="w-40" value={from} onChange={(e) => setFrom(e.target.value)} />
          <span className="text-xs text-muted-foreground">to</span>
          <Input type="date" aria-label="To date" className="w-40" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="glass-card"><CardContent className="p-5 space-y-3"><Skeleton className="h-4 w-40" /><Skeleton className="h-3 w-56" /><Skeleton className="h-12 w-full rounded-lg" /></CardContent></Card>
          ))}
        </div>
      ) : prescriptions.length === 0 ? (
        <EmptyState icon={FileText} title="No prescriptions yet" description="Create a prescription to get started with digital medication records." actionLabel="New Prescription" onAction={openNew} />
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground py-10 text-center">No prescriptions match your filters.</p>
      ) : (
        <motion.div className="space-y-4" variants={stagger.container} initial="hidden" animate="visible">
          {filtered.map((rx) => (
            <motion.div key={rx.id} variants={stagger.item}>
              <Card className="glass-card hover:shadow-lg hover:shadow-secondary/5 transition-all duration-300 group hover:border-secondary/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm group-hover:text-secondary transition-colors">
                        {rx.patients ? `${rx.patients.first_name} ${rx.patients.last_name}` : "Unknown"}
                      </CardTitle>
                      <CardDescription className="font-mono text-[11px]">
                        {rx.staff?.full_name || "Unknown"} · {rx.prescription_date}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 text-xs text-[#25D366] hover:text-[#25D366] hover:bg-[#25D366]/10"
                        onClick={() => handleWhatsAppShare(rx)}
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </Button>
                      <Button variant="ghost" size="icon" aria-label="Duplicate prescription" title="Duplicate" className="h-7 w-7" onClick={() => duplicate(rx)}>
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label="Print prescription" className="h-7 w-7 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity" onClick={() => handlePrint(rx)}>
                        <Printer className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {rx.prescription_medications.map((med, i) => (
                      <div key={med.id} className="flex items-start gap-3 p-2.5 rounded-lg bg-muted/30 border border-border/20">
                        <span className="h-5 w-5 rounded-full bg-secondary/10 text-secondary text-[10px] flex items-center justify-center font-semibold shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <div>
                          <p className="text-sm font-medium">{med.name}</p>
                          <p className="text-xs text-muted-foreground font-mono">{med.route ? `${med.route} · ` : ""}{med.dosage} · {med.frequency} · {med.duration}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}
      <CreatePrescriptionDialog open={rxOpen} onOpenChange={setRxOpen} initial={initial} />
    </div>
  );
}