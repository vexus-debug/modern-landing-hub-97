import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { HOLD_REASONS, REMAKE_FAULTS, MIN_OVERRIDE_REASON, isValidOverrideReason } from "@/lib/ld-production";
import { useHoldCase, useRemakeCase } from "@/hooks/useLdProduction";
import { useAuth } from "@/hooks/useAuth";

export function HoldDialog({ c, open, onOpenChange }: { c: any; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [reason, setReason] = useState(HOLD_REASONS[0]);
  const [notes, setNotes] = useState("");
  const hold = useHoldCase();
  const { user, profile } = useAuth() as any;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Put case {c?.case_number} on hold</DialogTitle>
          <DialogDescription>The case stops moving until you release the hold.</DialogDescription>
        </DialogHeader>
        <RadioGroup value={reason} onValueChange={setReason} className="grid gap-2">
          {HOLD_REASONS.map((r) => (
            <label key={r} className="flex items-center gap-2 text-sm"><RadioGroupItem value={r} />{r}</label>
          ))}
        </RadioGroup>
        <div>
          <Label>Note for the clinic</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Please confirm shade for #11" />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={hold.isPending || (reason === "Other" && !notes.trim())}
            onClick={() => hold.mutate({ c, hold: true, reason, notes, by: user?.id, byName: profile?.full_name }, { onSuccess: () => { setNotes(""); onOpenChange(false); } })}>
            Put on hold
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RemakeDialog({ c, open, onOpenChange }: { c: any; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [fault, setFault] = useState(REMAKE_FAULTS[0].key);
  const [free, setFree] = useState(true);
  const [notes, setNotes] = useState("");
  const remake = useRemakeCase();
  const { user, profile } = useAuth() as any;
  const fmt = (v: number) => `₦${Number(v || 0).toLocaleString()}`;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Start a remake</DialogTitle>
          <DialogDescription>
            Original {c?.case_number} · {c?.client?.clinic_name ?? "—"} · {c?.patient_name || "—"} · {c?.work_type?.name || c?.work_type_name}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label>Who is responsible?</Label>
          <RadioGroup value={fault} onValueChange={(v) => { setFault(v); setFree(!!REMAKE_FAULTS.find((f) => f.key === v)?.free); }} className="grid gap-2">
            {REMAKE_FAULTS.map((f) => (
              <label key={f.key} className="flex items-center gap-2 text-sm"><RadioGroupItem value={f.key} />{f.label}</label>
            ))}
          </RadioGroup>
        </div>
        <div>
          <Label>What went wrong / what to correct</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <label className="flex items-center justify-between rounded-md border p-3 text-sm">
          <span>Free remake <span className="text-muted-foreground">({free ? "₦0" : fmt(c?.lab_fee)})</span></span>
          <Switch checked={free} onCheckedChange={setFree} />
        </label>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={remake.isPending || notes.trim().length < 3}
            onClick={() => remake.mutate({ c, fault, notes, free, by: user?.id, byName: profile?.full_name }, { onSuccess: () => { setNotes(""); onOpenChange(false); } })}>
            Create remake
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function OverrideDialog({ open, reason, onCancel, onConfirm }: { open: boolean; reason: string; onCancel: () => void; onConfirm: (why: string) => void }) {
  const [why, setWhy] = useState("");
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Move blocked</DialogTitle>
          <DialogDescription>{reason} As a manager you can override — the reason is saved in the case history.</DialogDescription>
        </DialogHeader>
        <Textarea value={why} onChange={(e) => setWhy(e.target.value)} placeholder={`Reason (at least ${MIN_OVERRIDE_REASON} characters)`} />
        <DialogFooter>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button disabled={!isValidOverrideReason(why)} onClick={() => { onConfirm(why); setWhy(""); }}>Override and move</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
