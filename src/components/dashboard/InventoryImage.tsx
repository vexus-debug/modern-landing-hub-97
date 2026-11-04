import { useRef, useState } from "react";
import { Package, Upload, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { uploadInventoryImage } from "@/hooks/useProcurement";

export function InventoryThumb({ url, name, size = "h-11 w-11" }: { url?: string | null; name: string; size?: string }) {
  const [open, setOpen] = useState(false);
  if (!url) {
    return (
      <div className={`${size} shrink-0 rounded-lg bg-muted flex items-center justify-center border border-border/50`} aria-hidden>
        <Package className="h-4 w-4 text-muted-foreground" />
      </div>
    );
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`View photo of ${name}`}
        className={`${size} shrink-0 rounded-lg overflow-hidden border border-border/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`}>
        <img src={url} alt={name} loading="lazy" className="h-full w-full object-cover" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl p-2">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <img src={url} alt={name} className="w-full max-h-[75vh] object-contain rounded-md" />
        </DialogContent>
      </Dialog>
    </>
  );
}

export function InventoryImagePicker({ value, onChange }: { value: string | null; onChange: (url: string | null) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handle = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      onChange(await uploadInventoryImage(file));
    } catch (e) {
      toast({ title: "Upload failed", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };

  return (
    <div
      className="flex items-center gap-3 rounded-lg border border-dashed border-border p-3"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); handle(e.dataTransfer.files?.[0]); }}
    >
      {value ? (
        <img src={value} alt="Item photo" className="h-16 w-16 rounded-lg object-cover border border-border/50" />
      ) : (
        <div className="h-16 w-16 rounded-lg bg-muted flex items-center justify-center"><Package className="h-5 w-5 text-muted-foreground" /></div>
      )}
      <div className="flex-1 space-y-1">
        <p className="text-xs text-muted-foreground">Drop a photo here or choose one (max 5MB)</p>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" className="h-9" disabled={busy} onClick={() => ref.current?.click()}>
            {busy ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-1 h-3.5 w-3.5" />}
            {value ? "Replace" : "Upload"}
          </Button>
          {value && (
            <Button type="button" size="sm" variant="ghost" className="h-9" onClick={() => onChange(null)}>
              <X className="mr-1 h-3.5 w-3.5" /> Remove
            </Button>
          )}
        </div>
      </div>
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handle(e.target.files?.[0])} />
    </div>
  );
}
