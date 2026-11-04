import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { StickyNote, MessageCircle, Printer } from "lucide-react";
import { openPrintWindow, clinicHeaderHtml, escapeHtml } from "@/lib/print-document";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useClinicSettings } from "@/hooks/useClinicSettings";
import { formatPrescriptionMessage, shareViaWhatsApp } from "@/lib/prescription-share";

interface PrescriptionTabProps {
  prescriptions: any[];
  patientId: string;
  canEdit?: boolean;
  userId?: string;
  patientPhone?: string | null;
  patientName?: string;
}

export function PrescriptionTab({ prescriptions, patientId, canEdit = false, userId, patientPhone, patientName }: PrescriptionTabProps) {
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [selectedRxId, setSelectedRxId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();
  const { data: clinicSettings } = useClinicSettings();

  const handleWhatsAppShare = (rx: any) => {
    if (!patientPhone) {
      toast({
        title: "No phone number",
        description: "This patient doesn't have a phone number on file.",
        variant: "destructive",
      });
      return;
    }
    const message = formatPrescriptionMessage({
      patientName: patientName || "Patient",
      dentistName: (rx.staff as any)?.full_name || "Unknown",
      date: rx.prescription_date,
      diagnosis: rx.diagnosis,
      notes: rx.notes,
      medications: rx.prescription_medications || [],
      clinicName: clinicSettings?.clinic_name,
    });
    shareViaWhatsApp(patientPhone, message);
  };

  const handlePrintSlip = (rx: any) => {
    const doctor = (rx.staff as any)?.full_name || "";
    const meds = (rx.prescription_medications || []) as any[];
    const body = `${clinicHeaderHtml(clinicSettings)}
      <h2>Prescription (Rx)</h2>
      <div class="meta"><span>Patient: <b>${escapeHtml(patientName || "Patient")}</b></span><span>Date: ${escapeHtml(rx.prescription_date)}</span></div>
      <div class="meta"><span>Prescriber: ${escapeHtml(doctor || "—")}</span>${rx.diagnosis ? `<span>Diagnosis: ${escapeHtml(rx.diagnosis)}</span>` : ""}</div>
      <table><thead><tr><th>#</th><th>Medication</th><th>Route</th><th>Dosage</th><th>Frequency</th><th>Duration</th></tr></thead><tbody>
      ${meds.map((m, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(m.name)}</td><td>${escapeHtml(m.route || "Oral")}</td><td>${escapeHtml(m.dosage)}</td><td>${escapeHtml(m.frequency)}</td><td>${escapeHtml(m.duration)}</td></tr>`).join("") || '<tr><td colspan="6">No medications.</td></tr>'}
      </tbody></table>
      ${rx.notes ? `<h2>Notes</h2><p>${escapeHtml(rx.notes)}</p>` : ""}
      <div class="sign">${escapeHtml(doctor || "Doctor")} — Signature</div>`;
    if (!openPrintWindow("Prescription", body)) {
      toast({ title: "Popup blocked", description: "Allow popups to print the slip.", variant: "destructive" });
    }
  };

  const openAddNote = (rxId: string, existingNote?: string) => {
    setSelectedRxId(rxId);
    setNote(existingNote || "");
    setNoteDialogOpen(true);
  };

  const handleSaveNote = async () => {
    if (!selectedRxId) return;
    setSaving(true);
    const { error } = await supabase.from("prescriptions").update({ notes: note }).eq("id", selectedRxId);
    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Note saved" });
      qc.invalidateQueries({ queryKey: ["patient_prescriptions"] });
      setNoteDialogOpen(false);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium">Prescriptions</h3>
      {prescriptions.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No prescriptions found.</CardContent></Card>
      ) : (
        prescriptions.map((rx: any) => (
          <Card key={rx.id} className="group">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm">{(rx.staff as any)?.full_name || "Unknown"}</CardTitle>
                  <CardDescription>{rx.prescription_date}{rx.diagnosis ? ` · ${rx.diagnosis}` : ""}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs gap-1 text-[#25D366] border-[#25D366]/40 hover:text-[#25D366] hover:bg-[#25D366]/10"
                    onClick={() => handleWhatsAppShare(rx)}
                  >
                    <MessageCircle className="h-3 w-3" /> WhatsApp
                  </Button>
                  <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => handlePrintSlip(rx)}>
                    <Printer className="h-3 w-3" /> Print Slip
                  </Button>
                  {canEdit && (
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => openAddNote(rx.id, rx.notes)}>
                      <StickyNote className="mr-1 h-3 w-3" /> {rx.notes ? "Edit Note" : "Add Note"}
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {(rx.prescription_medications || []).map((med: any, i: number) => (
                  <div key={i} className="flex items-start gap-3 p-2 rounded-md bg-muted/30">
                    <span className="h-5 w-5 rounded-full bg-secondary/20 text-secondary text-[10px] flex items-center justify-center font-medium shrink-0">{i + 1}</span>
                    <div>
                      <p className="text-sm font-medium">{med.name}</p>
                      <p className="text-xs text-muted-foreground">{med.dosage} · {med.frequency} · {med.duration}</p>
                    </div>
                  </div>
                ))}
              </div>
              {rx.notes && <p className="text-xs text-muted-foreground mt-3 border-t pt-2"><StickyNote className="h-3 w-3 inline mr-1" />{rx.notes}</p>}
            </CardContent>
          </Card>
        ))
      )}

      {/* Add/Edit Note Dialog */}
      <Dialog open={noteDialogOpen} onOpenChange={setNoteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Prescription Note</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label className="text-xs">Note</Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} placeholder="Add a note for this prescription..." />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoteDialogOpen(false)}>Cancel</Button>
            <Button className="bg-secondary hover:bg-secondary/90" disabled={saving} onClick={handleSaveNote}>
              {saving ? "Saving..." : "Save Note"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
