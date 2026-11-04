import { Card, CardContent } from "@/components/ui/card";
import { externalBills, externalPayments } from "@/hooks/useLdPhase3";
import { partnerOnTimePct, partnerRemakeRate, vendorBalance } from "@/lib/ld-phase3";

interface Props {
  labId: string;
  outsourcedCases: any[];
}

const naira = (n: number) => `₦${Math.round(n).toLocaleString()}`;

/** Metric cards for one external partner lab. */
export function PartnerScorecard({ labId, outsourcedCases }: Props) {
  const { data: bills = [] } = externalBills.useList();
  const { data: payments = [] } = externalPayments.useList();
  const rows = outsourcedCases.map((c) => ({ ...c, resend_count: c.resend_count ?? 0 }));
  const active = rows.filter((c) => c.external_lab_id === labId && c.status !== "returned").length;
  const onTime = partnerOnTimePct(rows, labId);
  const remake = partnerRemakeRate(rows, labId);
  const owed = vendorBalance(bills, payments, labId);

  const metrics = [
    { label: "Active outsourced cases", value: String(active) },
    { label: "On-time (last 90 days)", value: onTime == null ? "—" : `${onTime}%` },
    { label: "Remake / re-send rate", value: remake == null ? "—" : `${remake}%` },
    { label: "Balance owed", value: naira(owed) },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
      {metrics.map((m) => (
        <Card key={m.label}>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">{m.label}</p>
            <p className="text-2xl font-semibold mt-1">{m.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
