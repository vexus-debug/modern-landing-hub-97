import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FilePlus, PenLine, Upload } from "lucide-react";
import { SignaturePad } from "@/components/shared/SignaturePad";
import {
  useConsentFormTemplates, useCreatePatientConsentForm, usePatientConsentForms, useSignConsentForm,
} from "@/hooks/useConsentForms";
import { useUploadPatientDocument } from "@/hooks/useDocuments";
import { useClinicSettings } from "@/hooks/useClinicSettings";
import { fillMergeTags } from "@/lib/phase2-clinical";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive"> = {
  signed: "default", pending: "secondary",
};

interface Props { patientId: string; patientName: string; canEdit: boolean; userId?: string }

export function ConsentsTab({ patientId, patientName, canEdit, userId }: Props) {
  const { data: forms = [] } = usePatientConsentForms(patientId);
  const { data: templates = [] } = useConsentFormTemplates();
  const { data: clinic } = useClinicSettings();
  const createForm = useCreatePatientConsentForm();
  const signForm = useSignConsentForm();
  const uploadDoc = useUploadPatientDocument();

  const [newOpen, setNewOpen] = useState(false);
  const [templateId, setTemplateId] = useState("");
  const [procedure, setProcedure] = useState("");
  const [signing, setSigning] = useState<any>(null);
  const [signerName, setSignerName] = useState("");
  const [signature, setSignature] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanFile, setScanFile] = useState<File | null>(null);
  const [scanTitle, setScanTitle] = useState("");

  const createFromTemplate = () => {
    const t: any = templates.find((x: any) => x.id === templateId);
    if (!t) return;
    createForm.mutate(
      {
        patient_id: patientId, template_id: t.id, title: t.title, created_by: userId,
        content: fillMergeTags(t.content, {
          patient_name: patientName, procedure: procedure || t.title,
          date: new Date().toLocaleDateString(), clinic_name: clinic?.clinic_name || "our clinic",
        }),
      },
      { onSuccess: () => { setNewOpen(false); setTemplateId(""); setProcedure(""); } },
    );
  };

  const confirmSign = () => {
    if (!signing || !signerName.trim() || !signature) return;
    signForm.mutate(
      { id: signing.id, signer_name: signerName.trim(), signature_data: signature },
      { onSuccess: () => { setSigning(null); setSignerName(""); setSignature(null); } },
    );
  };

  return (
    <div className="space-y-4">
      {canEdit && (
        <div className="flex flex-wrap gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={() => setScanOpen(true)}><Upload className="mr-1 h-3.5 w-3.5" /> Upload signed scan</Button>
          <Button size="sm" onClick={() => setNewOpen(true)}><FilePlus className="mr-1 h-3.5 w-3.5" /> New consent</Button>
        </div>
      )}

      {forms.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No consent forms yet.</CardContent></Card>
      ) : (
        forms.map((cf: any) => (
          <Card key={cf.id}>
            <CardContent className="py-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">{cf.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(cf.created_at).toLocaleDateString()}
                    {cf.signed_at ? ` · Signed by ${cf.signer_name} on ${new Date(cf.signed_at).toLocaleDateString()}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={STATUS_VARIANT[cf.status] || "destructive"} className="capitalize">{cf.status}</Badge>
                  {canEdit && cf.status !== "signed" && (
                    <Button size="sm" onClick={() => { setSigning(cf); setSignerName(patientName); }}>
                      <PenLine className="mr-1 h-3.5 w-3.5" /> Sign on screen
                    </Button>
                  )}
                </div>
              </div>
              {cf.signature_data && /^data:image\/png;base64,/.test(cf.signature_data) && (
                <img src={cf.signature_data} alt={`Signature of ${cf.signer_name}`} className="h-12 rounded border border-border bg-background" />
              )}
            </CardContent>
          </Card>
        ))
      )}

      {/* New consent from template */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>New consent form</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Template</Label>
              <Select value={templateId} onValueChange={setTemplateId}>
                <SelectTrigger><SelectValue placeholder={templates.length ? "Choose a template" : "No templates yet — add them on the Templates page"} /></SelectTrigger>
                <SelectContent>{templates.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs" htmlFor="consent-procedure">Procedure</Label>
              <Input id="consent-procedure" value={procedure} onChange={(e) => setProcedure(e.target.value)} placeholder="e.g. Extraction of tooth 36" />
            </div>
            <p className="text-xs text-muted-foreground">Patient name, today's date, procedure and clinic name are filled in automatically.</p>
          </div>
          <DialogFooter>
            <Button disabled={!templateId || createForm.isPending} onClick={createFromTemplate}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sign on screen */}
      <Dialog open={!!signing} onOpenChange={(o) => { if (!o) { setSigning(null); setSignature(null); } }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{signing?.title}</DialogTitle></DialogHeader>
          <div className="rounded-md border border-border bg-muted/30 p-3 text-sm whitespace-pre-wrap max-h-56 overflow-y-auto">{signing?.content}</div>
          <div className="space-y-1">
            <Label className="text-xs" htmlFor="consent-signer">Signed by (full name)</Label>
            <Input id="consent-signer" value={signerName} onChange={(e) => setSignerName(e.target.value)} />
          </div>
          <SignaturePad onChange={setSignature} label="Patient signature" />
          <DialogFooter>
            <Button disabled={!signerName.trim() || !signature || signForm.isPending} onClick={confirmSign}>Save signature</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload signed paper scan (saved under Documents → Consent) */}
      <Dialog open={scanOpen} onOpenChange={setScanOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Upload signed consent scan</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label className="text-xs">File (PDF or image) *</Label><Input type="file" accept="application/pdf,image/*" onChange={(e) => setScanFile(e.target.files?.[0] || null)} /></div>
            <div className="space-y-1"><Label className="text-xs" htmlFor="scan-title">Title *</Label><Input id="scan-title" value={scanTitle} onChange={(e) => setScanTitle(e.target.value)} placeholder="e.g. Signed extraction consent" /></div>
          </div>
          <DialogFooter>
            <Button disabled={!scanFile || !scanTitle.trim() || uploadDoc.isPending} onClick={() => {
              if (!scanFile) return;
              uploadDoc.mutate({ file: scanFile, patientId, title: scanTitle.trim(), category: "consent", notes: "", userId }, {
                onSuccess: () => { setScanOpen(false); setScanFile(null); setScanTitle(""); },
              });
            }}>{uploadDoc.isPending ? "Uploading..." : "Upload"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
