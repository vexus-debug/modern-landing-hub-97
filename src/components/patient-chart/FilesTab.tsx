import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Camera, Upload, FileText, StickyNote, Pencil, Columns2, MessageCircle, Box } from "lucide-react";
import { shareViaWhatsApp } from "@/lib/prescription-share";
import { usePatientImages, useUploadPatientImage } from "@/hooks/usePatientImages";
import { usePatientDocuments, useUploadPatientDocument } from "@/hooks/useDocuments";
import { usePatientConsentForms } from "@/hooks/useConsentForms";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

interface FilesTabProps {
  patientId: string;
  canUpload: boolean;
  userId?: string;
  /** Show only one section (used by the Patient 360 "Diagnostic Images" and "Documents" tabs). */
  only?: "images" | "documents";
  patientName?: string;
  patientPhone?: string | null;
}

const SCAN_ACCEPT = ".stl,.ply,.obj,.dcm,.zip,.pdf,image/*";
const isScanFile = (name: string) => /\.(stl|ply|obj|dcm|zip)$/i.test(name);

/** Get a link that opens the file: stored paths in the private bucket get a 7-day signed link. */
async function fileLink(url: string): Promise<string> {
  if (/^https?:\/\//.test(url)) return url;
  const { data, error } = await supabase.storage.from("clinic-documents").createSignedUrl(url, 60 * 60 * 24 * 7);
  if (error) throw error;
  return data.signedUrl;
}

export const IMAGE_TYPES = [
  { value: "periapical", label: "Periapical X-Ray" },
  { value: "bitewing", label: "Bitewing X-Ray" },
  { value: "panoramic", label: "Panoramic X-Ray" },
  { value: "intra-oral", label: "Intraoral Photo" },
  { value: "x-ray", label: "X-Ray (other)" },
  { value: "clinical-photo", label: "Clinical Photo" },
  { value: "scan", label: "Digital Scan" },
  { value: "other", label: "Other" },
];
const DOC_CATEGORIES = ["scan", "consent", "insurance", "referral", "lab", "other"];
const docCategoryLabel = (c: string) => (c === "scan" ? "Digital Scan (STL/PLY)" : c);

export function FilesTab({ patientId, canUpload, userId, only, patientName, patientPhone }: FilesTabProps) {
  const openFile = async (url: string) => {
    try { window.open(await fileLink(url), "_blank", "noopener,noreferrer"); }
    catch (e: any) { toast({ title: "Could not open file", description: e.message, variant: "destructive" }); }
  };
  const sendWhatsApp = async (title: string, url: string, kind: string) => {
    try {
      const link = await fileLink(url);
      const msg = [
        `*Patient ${kind}*`,
        patientName ? `Patient: ${patientName}` : null,
        `File: ${title}`,
        `Date: ${new Date().toLocaleDateString()}`,
        `Download: ${link}`,
        "(Link valid for 7 days)",
      ].filter(Boolean).join("\n");
      shareViaWhatsApp(patientPhone, msg);
    } catch (e: any) { toast({ title: "Could not share file", description: e.message, variant: "destructive" }); }
  };
  const [imageFilter, setImageFilter] = useState("all");
  const [docFilter, setDocFilter] = useState("all");
  const [lightbox, setLightbox] = useState<any[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const { data: images = [] } = usePatientImages(patientId);
  const { data: documents = [] } = usePatientDocuments(patientId);
  const { data: consentForms = [] } = usePatientConsentForms(patientId);
  const uploadImage = useUploadPatientImage();
  const uploadDoc = useUploadPatientDocument();
  const qc = useQueryClient();

  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [docDialogOpen, setDocDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedDocFile, setSelectedDocFile] = useState<File | null>(null);
  const [imageForm, setImageForm] = useState({ imageType: "x-ray", toothNumber: "", description: "" });
  const [docForm, setDocForm] = useState({ title: "", category: "other", notes: "" });

  // Note editing state
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [editingImage, setEditingImage] = useState<any>(null);
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const openAddNote = (img: any) => {
    setEditingImage(img);
    setNoteText(img.description || "");
    setNoteDialogOpen(true);
  };

  const handleSaveNote = async () => {
    if (!editingImage) return;
    setSavingNote(true);
    const { error } = await supabase
      .from("patient_images")
      .update({ description: noteText })
      .eq("id", editingImage.id);
    setSavingNote(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Note saved" });
      qc.invalidateQueries({ queryKey: ["patient_images"] });
      setNoteDialogOpen(false);
    }
  };

  const shownImages = imageFilter === "all" ? images : images.filter((i: any) => i.image_type === imageFilter);
  const shownDocs = docFilter === "all" ? documents : documents.filter((d: any) => d.category === docFilter);
  const toggleCompare = (id: string) =>
    setCompareIds((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 2 ? [c[1], id] : [...c, id]));
  const chip = (active: boolean) =>
    `h-9 px-3 rounded-full border text-xs whitespace-nowrap transition-colors ${active ? "bg-secondary text-secondary-foreground border-secondary" : "border-border text-muted-foreground hover:bg-muted"}`;

  return (
    <div className="space-y-4">
      <Tabs {...(only ? { value: only } : { defaultValue: "images" })}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          {!only && (
            <TabsList className="max-w-full overflow-x-auto justify-start">
              <TabsTrigger value="images">X-Rays & Photos ({images.length})</TabsTrigger>
              <TabsTrigger value="documents">Documents ({documents.length})</TabsTrigger>
              <TabsTrigger value="consents">Consents ({consentForms.length})</TabsTrigger>
            </TabsList>
          )}
          {canUpload && (
            <div className="flex gap-2 ml-auto">
              {only !== "documents" && (
                <Button size="sm" variant="outline" className="h-10 sm:h-9" onClick={() => setImageDialogOpen(true)}>
                  <Camera className="mr-1 h-3 w-3" /> Upload Image
                </Button>
              )}
              {only !== "images" && (
                <Button size="sm" variant="outline" className="h-10 sm:h-9" onClick={() => setDocDialogOpen(true)}>
                  <Upload className="mr-1 h-3 w-3" /> Upload Doc
                </Button>
              )}
            </div>
          )}
        </div>

        <TabsContent value="images" className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="group" aria-label="Filter images by type">
            <button type="button" className={chip(imageFilter === "all")} onClick={() => setImageFilter("all")}>All ({images.length})</button>
            {IMAGE_TYPES.filter((t) => images.some((i: any) => i.image_type === t.value) || ["periapical", "bitewing", "panoramic", "intra-oral"].includes(t.value)).map((t) => (
              <button key={t.value} type="button" className={chip(imageFilter === t.value)} onClick={() => setImageFilter(t.value)}>{t.label}</button>
            ))}
          </div>
          {compareIds.length > 0 && (
            <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/40 p-2 text-sm">
              <span>{compareIds.length} of 2 picked to compare</span>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setCompareIds([])}>Clear</Button>
                <Button size="sm" disabled={compareIds.length < 2} onClick={() => setLightbox(images.filter((i: any) => compareIds.includes(i.id)))}>
                  <Columns2 className="mr-1 h-3.5 w-3.5" /> Compare
                </Button>
              </div>
            </div>
          )}
          {shownImages.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No images here yet.</CardContent></Card>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {shownImages.map((img: any) => (
                <Card key={img.id} className={`overflow-hidden group ${compareIds.includes(img.id) ? "ring-2 ring-secondary" : ""}`}>
                  <button type="button" className="block w-full" onClick={() => setLightbox([img])} aria-label="Open image full size">
                    <div className="aspect-square bg-muted">
                      <img src={img.image_url} alt={img.description || "Patient image"} loading="lazy" className="w-full h-full object-cover hover:opacity-90 transition-opacity" />
                    </div>
                  </button>
                  <CardContent className="p-2 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <Badge variant="outline" className="text-[10px] capitalize truncate">{IMAGE_TYPES.find((t) => t.value === img.image_type)?.label || img.image_type}</Badge>
                      <div className="flex shrink-0">
                        <Button size="icon" variant="ghost" className="h-8 w-8" title="Pick to compare" aria-pressed={compareIds.includes(img.id)} onClick={() => toggleCompare(img.id)}>
                          <Columns2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" title="Send via WhatsApp" onClick={() => sendWhatsApp(IMAGE_TYPES.find((t) => t.value === img.image_type)?.label || "Image", img.image_url, "Image")}>
                          <MessageCircle className="h-3.5 w-3.5 text-secondary" />
                        </Button>
                        {canUpload && (
                          <Button size="icon" variant="ghost" className="h-8 w-8" title="Add/Edit Note" onClick={() => openAddNote(img)}>
                            <StickyNote className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                        )}
                      </div>
                    </div>
                    {img.tooth_number && <p className="text-[11px] font-medium">Tooth #{img.tooth_number}</p>}
                    {img.description && <p className="text-xs text-muted-foreground truncate">{img.description}</p>}
                    <p className="text-[10px] text-muted-foreground">{img.date_taken}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="documents" className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="group" aria-label="Filter documents by category">
            <button type="button" className={chip(docFilter === "all")} onClick={() => setDocFilter("all")}>All ({documents.length})</button>
            {DOC_CATEGORIES.map((c) => (
              <button key={c} type="button" className={`${chip(docFilter === c)} capitalize`} onClick={() => setDocFilter(c)}>
                {docCategoryLabel(c)} ({documents.filter((d: any) => d.category === c).length})
              </button>
            ))}
          </div>
          {shownDocs.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No documents here yet.</CardContent></Card>
          ) : (
            shownDocs.map((doc: any) => (
              <Card key={doc.id} className="mb-2">
                <CardContent className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {doc.category === "scan" ? <Box className="h-4 w-4 text-secondary shrink-0" /> : <FileText className="h-4 w-4 text-muted-foreground shrink-0" />}
                    <div className="min-w-0">
                      {doc.file_url ? (
                        <button type="button" onClick={() => openFile(doc.file_url)} className="text-left text-sm font-medium hover:underline truncate block max-w-full">{doc.title}</button>
                      ) : (
                        <p className="text-sm font-medium truncate">{doc.title}</p>
                      )}
                      <Badge variant="outline" className="text-[10px] capitalize mt-1">{docCategoryLabel(doc.category)}</Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <p className="text-xs text-muted-foreground hidden sm:block">{new Date(doc.created_at).toLocaleDateString()}</p>
                    {doc.file_url && (
                      <Button size="sm" variant="outline" className="h-9" title="Send via WhatsApp" onClick={() => sendWhatsApp(doc.title, doc.file_url, doc.category === "scan" ? "Digital Impression Scan" : "Document")}>
                        <MessageCircle className="h-3.5 w-3.5 text-secondary sm:mr-1" /><span className="hidden sm:inline">WhatsApp</span>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="consents">
          {consentForms.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No consent forms found.</CardContent></Card>
          ) : (
            consentForms.map((cf: any) => (
              <Card key={cf.id} className="mb-2">
                <CardContent className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{cf.title}</p>
                    <p className="text-xs text-muted-foreground">{new Date(cf.created_at).toLocaleDateString()}</p>
                  </div>
                  <Badge className={cf.status === "signed" ? "bg-emerald-100 text-emerald-700" : cf.status === "pending" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}>
                    {cf.status}
                  </Badge>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Lightbox: one image (zoom) or two side by side (compare) */}
      <Dialog open={lightbox.length > 0} onOpenChange={(o) => !o && setLightbox([])}>
        <DialogContent className="max-w-5xl w-[95vw] max-h-[92vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{lightbox.length > 1 ? "Compare images" : "Image"}</DialogTitle></DialogHeader>
          <div className={`grid gap-3 ${lightbox.length > 1 ? "md:grid-cols-2" : ""}`}>
            {lightbox.map((img: any) => (
              <figure key={img.id} className="space-y-1">
                <div className="bg-muted rounded-md overflow-auto max-h-[70vh] touch-pan-x touch-pan-y">
                  <img src={img.image_url} alt={img.description || "Patient image"} className="w-full h-auto object-contain" />
                </div>
                <figcaption className="text-xs text-muted-foreground">
                  {IMAGE_TYPES.find((t) => t.value === img.image_type)?.label || img.image_type}
                  {img.tooth_number ? ` · Tooth #${img.tooth_number}` : ""} · {img.date_taken}
                  {img.description ? ` — ${img.description}` : ""}
                  {" · "}<a href={img.image_url} target="_blank" rel="noopener noreferrer" className="underline">Open full size</a>
                </figcaption>
              </figure>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Note Dialog */}
      <Dialog open={noteDialogOpen} onOpenChange={setNoteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle><Pencil className="inline h-4 w-4 mr-2" />Add Note to Image</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label className="text-xs">Note / Description</Label>
            <Textarea value={noteText} onChange={e => setNoteText(e.target.value)} rows={3} placeholder="Describe this image, findings, tooth number, etc..." />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoteDialogOpen(false)}>Cancel</Button>
            <Button className="bg-secondary hover:bg-secondary/90" disabled={savingNote} onClick={handleSaveNote}>
              {savingNote ? "Saving..." : "Save Note"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Upload Dialog */}
      <Dialog open={imageDialogOpen} onOpenChange={setImageDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Upload Patient Image</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label className="text-xs">File *</Label><Input type="file" accept="image/*" onChange={e => setSelectedFile(e.target.files?.[0] || null)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Type</Label>
                <Select value={imageForm.imageType} onValueChange={v => setImageForm(f => ({ ...f, imageType: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {IMAGE_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label className="text-xs">Tooth #</Label><Input type="number" value={imageForm.toothNumber} onChange={e => setImageForm(f => ({ ...f, toothNumber: e.target.value }))} /></div>
            </div>
            <div className="space-y-1"><Label className="text-xs">Description / Note</Label><Input value={imageForm.description} onChange={e => setImageForm(f => ({ ...f, description: e.target.value }))} placeholder="Add a description or note..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImageDialogOpen(false)}>Cancel</Button>
            <Button className="bg-secondary hover:bg-secondary/90" disabled={uploadImage.isPending || !selectedFile} onClick={() => {
              if (!selectedFile) return;
              uploadImage.mutate({ file: selectedFile, patientId, imageType: imageForm.imageType, toothNumber: imageForm.toothNumber ? Number(imageForm.toothNumber) : undefined, description: imageForm.description, userId }, {
                onSuccess: () => { setImageDialogOpen(false); setSelectedFile(null); setImageForm({ imageType: "x-ray", toothNumber: "", description: "" }); },
              });
            }}>{uploadImage.isPending ? "Uploading..." : "Upload"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Document Upload Dialog */}
      <Dialog open={docDialogOpen} onOpenChange={setDocDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Upload Patient Document</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label className="text-xs">File *</Label><Input type="file" accept={docForm.category === "scan" ? SCAN_ACCEPT : undefined} onChange={e => {
              const f = e.target.files?.[0] || null;
              setSelectedDocFile(f);
              if (f) setDocForm(d => ({ ...d, title: d.title || f.name, category: isScanFile(f.name) ? "scan" : d.category }));
            }} /><p className="text-[11px] text-muted-foreground">Digital impressions (.STL, .PLY, .OBJ, .ZIP) are filed under Digital Scan.</p></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Title *</Label><Input value={docForm.title} onChange={e => setDocForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="space-y-1">
                <Label className="text-xs">Category</Label>
                <Select value={docForm.category} onValueChange={v => setDocForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="insurance">Insurance</SelectItem>
                    <SelectItem value="referral">Referral</SelectItem>
                    <SelectItem value="consent">Consent</SelectItem>
                    <SelectItem value="lab">Lab</SelectItem>
                    <SelectItem value="scan">Digital Scan (STL / PLY)</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1"><Label className="text-xs">Notes</Label><Input value={docForm.notes} onChange={e => setDocForm(f => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDocDialogOpen(false)}>Cancel</Button>
            <Button className="bg-secondary hover:bg-secondary/90" disabled={uploadDoc.isPending || !selectedDocFile || !docForm.title} onClick={() => {
              if (!selectedDocFile) return;
              uploadDoc.mutate({ file: selectedDocFile, patientId, title: docForm.title, category: docForm.category, notes: docForm.notes, userId }, {
                onSuccess: () => { setDocDialogOpen(false); setSelectedDocFile(null); setDocForm({ title: "", category: "other", notes: "" }); },
              });
            }}>{uploadDoc.isPending ? "Uploading..." : "Upload"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
