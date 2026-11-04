import { useNavigate } from "react-router-dom";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { allowedActions, type VisitAction } from "@/lib/visit-flow";
import { useVisitAction, playCallChime } from "@/hooks/useVisitQueue";

const ACTION_LABELS: Record<VisitAction, string> = {
  confirm: "Confirm",
  check_in: "Check in",
  call: "Call patient",
  start: "Start visit",
  complete: "Mark completed",
  no_show: "Mark no-show",
  cancel: "Cancel appointment",
};

interface Props {
  appointmentId: string;
  patientId: string;
  status: string;
  onReschedule?: () => void;
}

/** One menu for every place a visit appears: status moves plus clinical shortcuts. */
export function VisitActionsMenu({ appointmentId, patientId, status, onReschedule }: Props) {
  const navigate = useNavigate();
  const action = useVisitAction();
  const actions = allowedActions(status);

  const run = (a: VisitAction) => {
    if (a === "call") playCallChime();
    action.mutate(
      { id: appointmentId, action: a },
      { onSuccess: () => a === "start" && navigate(`/dashboard/patients/${patientId}`) },
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Visit actions">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        {actions.length > 0 && <DropdownMenuLabel className="text-xs">Visit</DropdownMenuLabel>}
        {actions.map((a) => (
          <DropdownMenuItem
            key={a}
            disabled={action.isPending}
            className={a === "cancel" || a === "no_show" ? "text-destructive focus:text-destructive" : ""}
            onClick={() => run(a)}
          >
            {ACTION_LABELS[a]}
          </DropdownMenuItem>
        ))}
        {onReschedule && actions.length > 0 && <DropdownMenuItem onClick={onReschedule}>Reschedule</DropdownMenuItem>}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs">Open</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => navigate(`/dashboard/patients/${patientId}`)}>Patient profile</DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate("/dashboard/dental-charts")}>Dental chart</DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate(`/dashboard/patients/${patientId}`)}>SOAP note</DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate("/dashboard/treatment-plans")}>Treatment plan</DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate("/dashboard/billing")}>Invoice</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
