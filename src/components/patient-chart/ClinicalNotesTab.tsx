import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Pencil, Paperclip, Image as ImageIcon, CalendarPlus } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookAppointmentDialog } from "@/components/dashboard/BookAppointmentDialog";
import { NEXT_VISIT_OPTIONS, nextVisitDate, type NextVisitInterval } from "@/lib/phase2-clinical";
import { format } from "date-fns";
import { useCreateClinicalNote, useUpdateClinicalNote } from "@/hooks/useClinicalNotes";
import { usePatientImages, useUploadPatientImage } from "@/hooks/usePatientImages";
import { toast } from "@/hooks/use-toast";
import { useStaff } from "@/hooks/useStaff";
import { parsePlanItems, serializePlanItems, type PlanItem } from "@/lib/plan-items";
import { Trash2 } from "lucide-react";

interface ClinicalNotesTabProps {
  patientId: string;
  clinicalNotes: any[];
  canEdit: boolean;
  userId?: string;
}

export function ClinicalNotesTab({ patientId, clinicalNotes, canEdit, userId }: ClinicalNotesTabProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<any>(null);
  const [form, setForm] = useState({ subjective: "", objective: "", assessment: "", plan: "" });
  const [attachments, setAttachments] = useState<File[]>([]);
  const createNote = useCreateClinicalNote();
  const updateNote = useUpdateClinicalNote();
  const uploadImage = useUploadPatientImage();
  const { data: allImages = [] } = usePatientImages(patientId);
  const [nextVisit, setNextVisit] = useState<NextVisitInterval | "">("");
  const [booking, setBooking] = useState<{ date: Date; notes: string } | null>(null);
  const [planItems, setPlanItems] = useState<PlanItem[]>([{ text: "", staff: "" }]);
  const { data: staffList = [] } = useStaff();
  const clinicians = staffList.filter((s: any) => s.status !== "inactive");
  const updateItem = (i: number, patch: Partial<PlanItem>) => setPlanItems((p) => p.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  const nextVisitLabel = nextVisit ? NEXT_VISIT_OPTIONS.find((o) => o.value === nextVisit)!.label : "";
  const nextVisitDay = nextVisit ? nextVisitDate(nextVisit) : null;

  const openNew = () => {
    setEditingNote(null);
    setForm({ subjective: "", objective: "", assessment: "", plan: "" });
    setPlanItems([{ text: "", staff: "" }]);
    setNextVisit("");
    setAttachments([]);
    setDialogOpen(true);
  };

  const openEdit = (note: any) => {
    setEditingNote(note);
    setForm({
      subjective: note.subjective || "",
      objective: note.objective || "",
      assessment: note.assessment || "",
      plan: note.plan || "",
    });
    const parsed = parsePlanItems(note.plan || "");
    setPlanItems(parsed.length ? parsed : [{ text: "", staff: "" }]);
    setNextVisit("");
    setAttachments([]);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    let noteId: string | undefined;
    const basePlan = serializePlanItems(planItems);
    const plan = nextVisitDay
      ? `${basePlan}${basePlan ? "\n" : ""}Next visit: in ${nextVisitLabel} (${format(nextVisitDay, "d MMM yyyy")})`
      : basePlan;
    const payload = { ...form, plan };

    if (editingNote) {
      await updateNote.mutateAsync({ id: editingNote.id, ...payload });
      noteId = editingNote.id;
    } else {
      const result = await createNote.mutateAsync({
        patient_id: patientId, ...payload, created_by: userId,
      });
      noteId = result?.id;
    }

    if (noteId && attachments.length > 0) {
      for (const file of attachments) {
        await uploadImage.mutateAsync({
          file,
          patientId,
          imageType: "clinical-photo",
          description: `Attached to clinical note`,
          userId,
          clinicalNoteId: noteId,
        });
      }
    }

    setDialogOpen(false);
    setEditingNote(null);
    setAttachments([]);
    if (nextVisitDay) toast({ title: "Note saved", description: `Next visit recommended in ${nextVisitLabel}.` });
  };

  const bookNextVisit = () => {
    if (!nextVisitDay) return;
    setBooking({ date: nextVisitDay, notes: `Follow-up (recommended in ${nextVisitLabel})` });
  };

  const isPending = createNote.isPending || updateNote.isPending || uploadImage.isPending;
  const getNoteImages = (noteId: string) => allImages.filter((img: any) => img.clinical_note_id === noteId);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium">Clinical Notes (SOAP)</h3>
        {canEdit && (
          <Button size="sm" variant="outline" onClick={openNew}>
            <Plus className="mr-1 h-3 w-3" /> Add Note
          </Button>
        )}
      </div>

      {clinicalNotes.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No clinical notes recorded yet.</CardContent></Card>
      ) : (
        clinicalNotes.map((note: any) => {
          const noteImages = getNoteImages(note.id);
          return (
            <Card key={note.id} className="group">
              <CardContent className="py-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">{new Date(note.created_at).toLocaleString()}</p>
                  {canEdit && (
                    <Button size="icon" variant="ghost" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => openEdit(note)}>
                      <Pencil className="h-3 w-3" />
                    </Button>
                  )}
                </div>
                {note.subjective && <div><span className="text-xs font-semibold text-muted-foreground">S: </span><span className="text-sm">{note.subjective}</span></div>}
                {note.objective && <div><span className="text-xs font-semibold text-muted-foreground">O: </span><span className="text-sm">{note.objective}</span></div>}
                {note.assessment && <div><span className="text-xs font-semibold text-muted-foreground">A: </span><span className="text-sm">{note.assessment}</span></div>}
                {note.plan && <div><span className="text-xs font-semibold text-muted-foreground">P: </span><span className="text-sm whitespace-pre-line">{note.plan}</span></div>}
                {noteImages.length > 0 && (
                  <div className="border-t pt-2 mt-2">
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mb-2">
                      <Paperclip className="h-3 w-3" /> {noteImages.length} attachment(s)
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      {noteImages.map((img: any) => (
                        <a key={img.id} href={img.image_url} target="_blank" rel="noopener noreferrer" className="block">
                          <img src={img.image_url} alt={img.description || "Attachment"} className="h-16 w-16 object-cover rounded border hover:opacity-80 transition-opacity" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingNote ? "Edit Clinical Note" : "Add Clinical Note"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label className="text-xs">Subjective (Complaints)</Label><Textarea value={form.subjective} onChange={e => setForm(f => ({ ...f, subjective: e.target.value }))} rows={2} placeholder="Patient complaints, symptoms..." /></div>
            <div className="space-y-1"><Label className="text-xs">Objective (Findings)</Label><Textarea value={form.objective} onChange={e => setForm(f => ({ ...f, objective: e.target.value }))} rows={2} placeholder="Clinical findings, exam results..." /></div>
            <div className="space-y-1"><Label className="text-xs">Assessment (Diagnosis)</Label><Textarea value={form.assessment} onChange={e => setForm(f => ({ ...f, assessment: e.target.value }))} rows={2} placeholder="Diagnosis, clinical impression..." /></div>
            <div className="space-y-2">
              <Label className="text-xs">Plan (Treatment Plan) — one line per item, with who handles it</Label>
              {planItems.map((it, i) => (
                <div key={i} className="grid grid-cols-[1fr_140px_32px] gap-2 items-center">
                  <Input value={it.text} onChange={(e) => updateItem(i, { text: e.target.value })} placeholder="e.g. Scaling & polishing" aria-label={`Plan item ${i + 1}`} />
                  <Select value={it.staff || "__none"} onValueChange={(v) => updateItem(i, { staff: v === "__none" ? "" : v })}>
                    <SelectTrigger aria-label="Dentist / staff"><SelectValue placeholder="Dentist / staff" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">Not assigned</SelectItem>
                      {it.staff && !clinicians.some((c: any) => c.full_name === it.staff) && <SelectItem value={it.staff}>{it.staff}</SelectItem>}
                      {clinicians.map((c: any) => <SelectItem key={c.id} value={c.full_name}>{c.full_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label="Remove plan item" disabled={planItems.length === 1} onClick={() => setPlanItems((p) => p.filter((_, idx) => idx !== i))}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => setPlanItems((p) => [...p, { text: "", staff: "" }])}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Add plan item
              </Button>
            </div>
            <div className="space-y-1 rounded-md border border-border p-3">
              <Label className="text-xs">Recommended next visit</Label>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={nextVisit} onValueChange={(v) => setNextVisit(v as NextVisitInterval)}>
                  <SelectTrigger className="w-40"><SelectValue placeholder="Choose interval" /></SelectTrigger>
                  <SelectContent>
                    {NEXT_VISIT_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                {nextVisitDay && (
                  <>
                    <span className="text-xs text-muted-foreground">{format(nextVisitDay, "EEE d MMM yyyy")}</span>
                    <Button type="button" size="sm" variant="outline" className="min-h-11" onClick={bookNextVisit}>
                      <CalendarPlus className="mr-1 h-4 w-4" /> Book it now
                    </Button>
                  </>
                )}
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1"><Paperclip className="h-3 w-3" /> Attach Images / Scans</Label>
              <Input type="file" accept="image/*" multiple onChange={e => {
                const files = Array.from(e.target.files || []);
                setAttachments(prev => [...prev, ...files]);
              }} />
              {attachments.length > 0 && (
                <div className="flex gap-2 flex-wrap mt-1">
                  {attachments.map((f, i) => (
                    <div key={i} className="flex items-center gap-1 text-xs bg-muted px-2 py-1 rounded">
                      <ImageIcon className="h-3 w-3" />
                      <span className="truncate max-w-[100px]">{f.name}</span>
                      <button onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))} className="text-destructive ml-1">×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button className="bg-secondary hover:bg-secondary/90" disabled={isPending} onClick={handleSave}>
              {isPending ? "Saving..." : editingNote ? "Update Note" : "Save Note"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BookAppointmentDialog
        open={!!booking}
        onOpenChange={(o) => !o && setBooking(null)}
        preselectedPatientId={patientId}
        preselectedDate={booking?.date}
        preselectedNotes={booking?.notes}
      />
    </div>
  );
}
