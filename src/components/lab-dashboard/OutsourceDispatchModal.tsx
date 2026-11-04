import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Printer, Save } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { escapeHtml, openPrintWindow } from "@/lib/print-document";

export interface JobSheet {
  clinic: string; patient_ref: string; teeth: string;
  shade_stump: string; shade_cervical: string; shade_body: string; shade_incisal: string;
  return_date: string; milling_margin: string; firing_profile: string; glaze: string; instructions: string;
}

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  outsourced: any | null;
  labCase: any | null;
  labName: string;
}

const fromCase = (oc: any, c: any): JobSheet => {
  const saved = (oc?.inspection && typeof oc.inspection === "object" ? oc.inspection.job_sheet : null) || {};
  const shade = (c?.shade_map && typeof c.shade_map === "object" ? c.shade_map : {}) as Record<string, string>;
  const teeth = Array.isArray(c?.teeth) ? c.teeth.map((t: any) => (typeof t === "object" ? t.tooth ?? t.number : t)).join(", ") : "";
  return {
    clinic: c?.client?.clinic_name || "", patient_ref: c?.patient_name || "", teeth,
    shade_stump: shade.stump || "", shade_cervical: shade.cervical || "", shade_body: shade.body || c?.shade || "", shade_incisal: shade.incisal || "",
    return_date: oc?.expected_return_date || "", milling_margin: "", firing_profile: "", glaze: "", instructions: oc?.notes || "",
    ...saved,
  };
};

export function OutsourceDispatchModal({ open, onOpenChange, outsourced, labCase, labName }: Props) {
  const qc = useQueryClient();
  const [s, setS] = useState<JobSheet>(fromCase(outsourced, labCase));
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (open) setS(fromCase(outsourced, labCase)); }, [open, outsourced, labCase]);
  const set = (k: keyof JobSheet) => (e: any) => setS({ ...s, [k]: e.target.value });

  const save = async () => {
    if (!outsourced) return;
    setSaving(true);
    const inspection = { ...(outsourced.inspection || {}), job_sheet: s };
    const { error } = await supabase.from("ld_outsourced_cases" as any)
      .update({ inspection, expected_return_date: s.return_date || null } as any).eq("id", outsourced.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["ld_outsourced_cases"] });
    toast.success("Job sheet saved");
  };

  const print = () => {
    const row = (k: string, v: string) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v || "—")}</td></tr>`;
    const ok = openPrintWindow(`Job sheet ${labCase?.case_number || ""}`, `
      <header><h1>Outsource Work Order</h1><p>To: ${escapeHtml(labName)} · Case ${escapeHtml(labCase?.case_number || "")}</p></header>
      <table>${row("Clinic", s.clinic)}${row("Patient ref", s.patient_ref)}${row("Teeth", s.teeth)}${row("Return by", s.return_date)}</table>
      <h2>Shade recipe</h2>
      <table>${row("Stump", s.shade_stump)}${row("Cervical", s.shade_cervical)}${row("Body", s.shade_body)}${row("Incisal", s.shade_incisal)}</table>
      <h2>Technical instructions</h2>
      <table>${row("Milling margin", s.milling_margin)}${row("Firing profile", s.firing_profile)}${row("Glaze", s.glaze)}${row("Notes", s.instructions)}</table>
      <div class="meta"><div class="sign">Sent by</div><div class="sign">Received by</div></div>`);
    if (!ok) toast.error("Allow pop-ups to print");
  };

  const F = ({ k, label, type = "text" }: { k: keyof JobSheet; label: string; type?: string }) => (
    <div><Label>{label}</Label><Input type={type} value={s[k]} onChange={set(k)} /></div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Job sheet — {labCase?.case_number || "case"} to {labName}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          {F({ k: "clinic", label: "Clinic" })}
          {F({ k: "patient_ref", label: "Patient ref" })}
          {F({ k: "teeth", label: "Tooth numbers" })}
          {F({ k: "return_date", label: "Return by", type: "date" })}
        </div>
        <p className="text-sm font-medium mt-2">Shade recipe</p>
        <div className="grid grid-cols-4 gap-3">
          {F({ k: "shade_stump", label: "Stump" })}
          {F({ k: "shade_cervical", label: "Cervical" })}
          {F({ k: "shade_body", label: "Body" })}
          {F({ k: "shade_incisal", label: "Incisal" })}
        </div>
        <p className="text-sm font-medium mt-2">Technical instructions</p>
        <div className="grid grid-cols-3 gap-3">
          {F({ k: "milling_margin", label: "Milling margin" })}
          {F({ k: "firing_profile", label: "Firing profile" })}
          {F({ k: "glaze", label: "Glaze" })}
        </div>
        <div><Label>Other instructions</Label><Textarea value={s.instructions} onChange={set("instructions")} /></div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={print} className="gap-2"><Printer className="h-4 w-4" /> Print</Button>
          <Button onClick={save} disabled={saving} className="gap-2"><Save className="h-4 w-4" /> Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
