import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SignaturePad } from "@/components/shared/SignaturePad";
import { uploadProofOfDelivery } from "@/hooks/useDispatchRiders";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSubmit: (data: {
    receiver_name: string | null;
    receiver_phone: string | null;
    delivery_note: string | null;
    proof_of_delivery_url?: string;
    receiver_signature_url?: string;
  }) => Promise<void>;
}

async function dataUrlToFile(dataUrl: string): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], "signature.png", { type: "image/png" });
}

/** Optional proof of delivery: any combination of name, phone, signature, photo, note. */
export function DeliveryProofDialog({ open, onOpenChange, onSubmit }: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) { setName(""); setPhone(""); setNote(""); setPhoto(null); setSignature(null); }
  }, [open]);

  const submit = async () => {
    setSaving(true);
    try {
      const [photoUrl, sigUrl] = await Promise.all([
        photo ? uploadProofOfDelivery(photo) : Promise.resolve(undefined),
        signature ? dataUrlToFile(signature).then(uploadProofOfDelivery) : Promise.resolve(undefined),
      ]);
      await onSubmit({
        receiver_name: name.trim() || null,
        receiver_phone: phone.trim() || null,
        delivery_note: note.trim() || null,
        ...(photoUrl ? { proof_of_delivery_url: photoUrl } : {}),
        ...(sigUrl ? { receiver_signature_url: sigUrl } : {}),
      });
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Complete Delivery</DialogTitle>
          <DialogDescription>All fields are optional — fill whatever you can.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="space-y-2">
            <Label>Receiver name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Nurse Grace" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>Receiver phone</Label>
            <Input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="080..." className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>Receiver signature</Label>
            <SignaturePad onChange={setSignature} label="Receiver signs here" />
          </div>
          <div className="space-y-2">
            <Label>Photo (package / slip)</Label>
            <Input type="file" accept="image/*" capture="environment" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          </div>
          <div className="space-y-2">
            <Label>Note</Label>
            <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Left at reception" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button onClick={submit} disabled={saving}>{saving ? "Saving…" : "Mark Delivered"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
