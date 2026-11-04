import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Camera } from "lucide-react";

/** Opens the device camera and reads case barcodes using the browser's built-in BarcodeDetector. */
export function CameraScanButton({ onScan }: { onScan: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let stopped = false;
    const Detector = (window as any).BarcodeDetector;
    if (!Detector) { setError("This browser can't read barcodes with the camera. Use Chrome on Android/desktop, or a handheld scanner."); return; }
    setError("");
    const detector = new Detector({ formats: ["code_128", "code_39", "qr_code", "ean_13"] });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then((s) => {
      if (stopped) { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s;
      if (videoRef.current) { videoRef.current.srcObject = s; videoRef.current.play().catch(() => {}); }
      const tick = async () => {
        if (stopped || !videoRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes[0]?.rawValue) { onScan(codes[0].rawValue); setOpen(false); return; }
        } catch { /* frame not ready */ }
        timer = window.setTimeout(tick, 300);
      };
      tick();
    }).catch(() => setError("Camera access was blocked. Allow camera permission and try again."));
    return () => { stopped = true; if (timer) clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, [open, onScan]);

  return (
    <>
      <Button type="button" size="sm" variant="outline" className="h-8 gap-1" onClick={() => setOpen(true)}>
        <Camera className="h-3.5 w-3.5" /> Camera scan
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Scan case barcode</DialogTitle></DialogHeader>
          {error ? <p className="text-sm text-destructive">{error}</p> : (
            <video ref={videoRef} muted playsInline className="w-full rounded-md bg-muted aspect-video object-cover" />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
