import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, UserCheck, FileSignature, Smile, ClipboardList, Receipt } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = [
  { icon: UserCheck, title: "Check in", text: "Mark the patient as arrived and put them in the queue for a chair.", to: "/dashboard/waiting-list", cta: "Open waiting list" },
  { icon: FileSignature, title: "Consent", text: "Make sure the patient has signed the consent form for today's treatment.", to: "/dashboard/consent-forms", cta: "Open consent forms" },
  { icon: Smile, title: "Dental chart", text: "Record what you find on each tooth.", to: "/dashboard/dental-charts", cta: "Open dental charts" },
  { icon: ClipboardList, title: "Treatment plan", text: "Agree the treatment with the patient and add it to their plan.", to: "/dashboard/treatment-plans", cta: "Open treatment plans" },
  { icon: Receipt, title: "Billing", text: "Create the invoice and take payment before the patient leaves.", to: "/dashboard/billing", cta: "Open billing" },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Guided checklist that walks staff through each stage of a patient visit. */
export function WalkThroughVisitDialog({ open, onOpenChange }: Props) {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const s = STEPS[step];
  const last = step === STEPS.length - 1;

  const close = (o: boolean) => {
    if (!o) setStep(0);
    onOpenChange(o);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Walk through a visit</DialogTitle>
          <DialogDescription>Step {step + 1} of {STEPS.length}</DialogDescription>
        </DialogHeader>

        <ol className="flex items-center gap-1" aria-label="Visit steps">
          {STEPS.map((st, i) => (
            <li key={st.title} className="flex flex-1 items-center gap-1">
              <button
                type="button"
                onClick={() => setStep(i)}
                aria-current={i === step ? "step" : undefined}
                aria-label={st.title}
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                  i < step && "border-secondary bg-secondary text-secondary-foreground",
                  i === step && "border-secondary text-secondary",
                  i > step && "border-border text-muted-foreground",
                )}
              >
                {i < step ? <Check className="h-4 w-4" /> : i + 1}
              </button>
              {i < STEPS.length - 1 && <span className={cn("h-px flex-1", i < step ? "bg-secondary" : "bg-border")} />}
            </li>
          ))}
        </ol>

        <div className="rounded-xl border border-border bg-muted/30 p-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/10">
              <s.icon className="h-5 w-5 text-secondary" />
            </div>
            <h3 className="font-semibold">{s.title}</h3>
          </div>
          <p className="text-sm text-muted-foreground">{s.text}</p>
          <Button variant="outline" size="sm" onClick={() => { close(false); navigate(s.to); }}>{s.cta}</Button>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
          {last ? (
            <Button className="bg-secondary hover:bg-secondary/90" onClick={() => close(false)}>Done</Button>
          ) : (
            <Button className="bg-secondary hover:bg-secondary/90" onClick={() => setStep(step + 1)}>Next</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
