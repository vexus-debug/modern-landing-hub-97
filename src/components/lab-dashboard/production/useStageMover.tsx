import { useState } from "react";
import { toast } from "sonner";
import { StageKey, canMove, canOverride, stageLabel } from "@/lib/ld-production";
import { useMoveStage } from "@/hooks/useLdProduction";
import { useAuth } from "@/hooks/useAuth";
import { OverrideDialog } from "./CaseDialogs";

/** Moves one or many cases with QC guardrails; managers may override with a written reason. */
export function useStageMover() {
  const move = useMoveStage();
  const { roles, user, profile } = useAuth() as any;
  const [pending, setPending] = useState<{ items: { c: any; to: StageKey }[]; reason: string } | null>(null);
  const by = user?.id; const byName = profile?.full_name;

  const request = (items: { c: any; to: StageKey }[]) => {
    const ok: typeof items = []; const blocked: typeof items = []; let reason = ""; let hard = 0;
    for (const it of items) {
      const chk = canMove(it.c, it.to);
      if (chk.ok === true) { ok.push(it); continue; }
      if (chk.overridable) { blocked.push(it); reason = chk.reason; }
      else { hard++; if (items.length === 1) toast.error(chk.reason); }
    }
    if (hard && items.length > 1) toast.warning(`${hard} case(s) skipped (on hold or replaced by a remake).`);
    if (ok.length) move.mutate(ok.map((i) => ({ ...i, by, byName })));
    if (blocked.length) {
      if (canOverride(roles)) setPending({ items: blocked, reason: `${blocked.length} case(s) → ${stageLabel(blocked[0].to)}: ${reason}` });
      else toast.error(`${blocked.length} case(s) blocked: ${reason}`);
    }
  };

  const dialog = (
    <OverrideDialog
      open={!!pending}
      reason={pending?.reason ?? ""}
      onCancel={() => setPending(null)}
      onConfirm={(why) => { if (pending) move.mutate(pending.items.map((i) => ({ ...i, override: why, by, byName }))); setPending(null); }}
    />
  );
  return { request, dialog, isPending: move.isPending };
}
