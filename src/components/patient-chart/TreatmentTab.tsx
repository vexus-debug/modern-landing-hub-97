import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Calculator, Plus, ClipboardList } from "lucide-react";
import { useTreatments } from "@/hooks/useTreatments";
import { CreateInvoiceDialog } from "@/components/dashboard/CreateInvoiceDialog";
import { NewTreatmentPlanDialog } from "@/components/patient-chart/NewTreatmentPlanDialog";
import TreatmentPlansBoard from "@/pages/dashboard/TreatmentPlansPage";

interface TreatmentTabProps {
  plans: any[];
  visits: any[];
  patientId?: string;
  roles?: string[];
}

function formatCurrency(amount: number) {
  return `₦${amount.toLocaleString()}`;
}

export function TreatmentTab({ plans, visits, patientId, roles = [] }: TreatmentTabProps) {
  const { data: treatments = [] } = useTreatments();
  const [priceListOpen, setPriceListOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [invoicePresets, setInvoicePresets] = useState<{ treatmentId: string; quantity: number }[] | undefined>(undefined);
  const isDentist = roles.includes("dentist");

  // Calculator preview state (for the price list only)
  const [selectedItems, setSelectedItems] = useState<{ treatmentId: string; quantity: number }[]>([]);

  // Group treatments by category for the price list
  const grouped = treatments.reduce((acc, t) => {
    const cat = t.category || "Uncategorized";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(t);
    return acc;
  }, {} as Record<string, typeof treatments>);

  const addToInvoice = (treatmentId: string) => {
    setSelectedItems(prev => {
      const existing = prev.find(i => i.treatmentId === treatmentId);
      if (existing) return prev.map(i => i.treatmentId === treatmentId ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { treatmentId, quantity: 1 }];
    });
  };

  const subtotal = selectedItems.reduce((sum, item) => {
    const t = treatments.find(tr => tr.id === item.treatmentId);
    return sum + (Number(t?.price) || 0) * item.quantity;
  }, 0);

  const openInvoiceFromPriceList = () => {
    setInvoicePresets(selectedItems);
    setPriceListOpen(false);
    setInvoiceOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Action buttons for dentists */}
      {isDentist && patientId && (
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setPriceListOpen(true)}>
            <Calculator className="mr-1 h-3.5 w-3.5" /> Treatment Price List
          </Button>
          <Button size="sm" className="bg-secondary hover:bg-secondary/90" onClick={() => { setInvoicePresets(undefined); setInvoiceOpen(true); }}>
            <Plus className="mr-1 h-3.5 w-3.5" /> Generate Invoice
          </Button>
        </div>
      )}

      {/* Treatment Plans — phases, insurance/copay, approval and Convert to Invoice */}
      {patientId && <TreatmentPlansBoard patientId={patientId} />}


      {/* Visit History */}
      <div>
        <h3 className="text-sm font-medium mb-3">Completed Visits</h3>
        {visits.length === 0 ? (
          <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">No completed visits found.</CardContent></Card>
        ) : (
          <Card>
            <CardContent className="py-4">
              <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-border">
                {visits.map((v: any) => (
                  <div key={v.id} className="relative">
                    <div className="absolute -left-6 top-1 h-4 w-4 rounded-full border-2 border-secondary bg-background" />
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium text-sm">{v.treatment}</p>
                        <p className="text-xs text-muted-foreground">{v.dentist} · {v.date}</p>
                        {v.notes && <p className="text-xs text-muted-foreground mt-1">{v.notes}</p>}
                      </div>
                      <span className="text-sm font-medium shrink-0">{formatCurrency(v.cost)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Treatment Price List Dialog (read-only calculator preview) */}
      <Dialog open={priceListOpen} onOpenChange={setPriceListOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Calculator className="h-4 w-4" /> Treatment Price List</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">Click on treatments to add them to the calculator. This preview cannot be saved.</p>
          <div className="space-y-4">
            {Object.entries(grouped).map(([category, items]) => (
              <div key={category}>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{category}</h4>
                <div className="space-y-1">
                  {items.map(t => {
                    const count = selectedItems.find(i => i.treatmentId === t.id)?.quantity || 0;
                    return (
                      <div
                        key={t.id}
                        className="flex items-center justify-between py-2 px-3 rounded-md hover:bg-accent/50 cursor-pointer transition-colors"
                        onClick={() => addToInvoice(t.id)}
                      >
                        <span className="text-sm">{t.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{formatCurrency(Number(t.price))}</span>
                          {count > 0 && (
                            <Badge variant="secondary" className="text-[10px] h-5">{count}×</Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {selectedItems.length > 0 && (
            <>
              <Separator />
              <div className="rounded-lg border p-3 bg-muted/30 space-y-1">
                <p className="text-xs font-medium text-muted-foreground mb-2">Calculator Preview</p>
                {selectedItems.map((item, idx) => {
                  const t = treatments.find(tr => tr.id === item.treatmentId);
                  return (
                    <div key={idx} className="flex justify-between text-sm">
                      <span>{t?.name} × {item.quantity}</span>
                      <span>{formatCurrency((Number(t?.price) || 0) * item.quantity)}</span>
                    </div>
                  );
                })}
                <Separator className="my-1" />
                <div className="flex justify-between font-bold text-sm">
                  <span>Estimated Total</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
              </div>
              <DialogFooter className="gap-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedItems([])}>Clear</Button>
                <Button size="sm" className="bg-secondary hover:bg-secondary/90" onClick={openInvoiceFromPriceList}>
                  Proceed to Invoice
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Generate Invoice Dialog — uses the comprehensive billing-dashboard format */}
      {patientId && (
        <CreateInvoiceDialog
          open={invoiceOpen}
          onOpenChange={(o) => {
            setInvoiceOpen(o);
            if (!o) { setSelectedItems([]); setInvoicePresets(undefined); }
          }}
          presetPatientId={patientId}
          presetItems={invoicePresets}
        />
      )}
      {patientId && (
        <NewTreatmentPlanDialog open={planOpen} onOpenChange={setPlanOpen} patientId={patientId} />
      )}
    </div>
  );
}
