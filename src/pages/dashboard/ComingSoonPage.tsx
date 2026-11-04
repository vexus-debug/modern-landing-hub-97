import { useLocation } from "react-router-dom";
import { Hammer } from "lucide-react";
import { NEW_PAGES } from "@/config/clinicNav";

/** Shared screen for sections listed in the navigation that are still being built. */
export default function ComingSoonPage() {
  const { pathname } = useLocation();
  const page = NEW_PAGES.find((p) => p.url === pathname);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{page?.title ?? "New section"}</h1>
        {page?.description && <p className="text-muted-foreground mt-1">{page.description}</p>}
      </div>
      <div className="rounded-xl border border-border/60 bg-card p-10 text-center">
        <Hammer className="mx-auto h-8 w-8 text-muted-foreground" />
        <p className="mt-3 font-medium">This section is being prepared</p>
        <p className="mt-1 text-sm text-muted-foreground">It will appear here as soon as it's ready.</p>
      </div>
    </div>
  );
}
