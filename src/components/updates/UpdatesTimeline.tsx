import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Bug, Sparkles, TrendingUp, Palette, ShieldCheck } from "lucide-react";
import { format, parseISO } from "date-fns";
import { CATEGORY_LABELS, sortUpdates, type DashboardUpdate, type UpdateCategory } from "@/data/updates/types";

const ICONS: Record<UpdateCategory, React.ElementType> = {
  feature: Sparkles,
  bug_fix: Bug,
  improvement: TrendingUp,
  ui_ux: Palette,
  security: ShieldCheck,
};

const VARIANT: Record<UpdateCategory, "default" | "destructive" | "secondary" | "outline"> = {
  feature: "default",
  bug_fix: "destructive",
  improvement: "secondary",
  ui_ux: "outline",
  security: "outline",
};

const GROUP_ORDER: UpdateCategory[] = ["feature", "bug_fix", "improvement", "ui_ux", "security"];

export function UpdatesTimeline({ updates, flat = false }: { updates: DashboardUpdate[]; flat?: boolean }) {
  const sorted = sortUpdates(updates);
  if (!sorted.length) {
    return <p className="text-muted-foreground text-sm">No updates yet.</p>;
  }
  if (flat) {
    const entries = sorted.flatMap((u) => u.items.map((item, i) => ({ key: `${u.id}-${i}`, date: u.date, category: u.category, text: item })));
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{entries.length} updates shipped</p>
        <ol className="relative border-l border-border ml-3 space-y-4">
          {entries.map((e) => {
            const Icon = ICONS[e.category];
            return (
              <li key={e.key} className="ml-6">
                <span className="absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-background">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <Card>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <time className="text-xs text-muted-foreground">{format(parseISO(e.date), "d MMM yyyy")}</time>
                      <Badge variant={VARIANT[e.category]}>{CATEGORY_LABELS[e.category]}</Badge>
                    </div>
                    <p className="text-sm text-foreground">{e.text}</p>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }
  const groups = GROUP_ORDER.map((cat) => ({ cat, list: sorted.filter((u) => u.category === cat) })).filter((g) => g.list.length);
  return (
    <div className="space-y-10">
      {groups.map(({ cat, list }) => {
        const Icon = ICONS[cat];
        return (
          <section key={cat} className="space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <Icon className="h-5 w-5 text-primary" />
              {CATEGORY_LABELS[cat]}
              <Badge variant="secondary">{list.length}</Badge>
            </h2>
            <ol className="relative border-l border-border ml-3 space-y-6">
              {list.map((u) => (
                <li key={u.id} className="ml-6">
                  <span className="absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-background">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <Card>
                    <CardContent className="p-4 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <time className="text-xs text-muted-foreground">
                          {format(parseISO(u.date), "d MMM yyyy")}
                        </time>
                        <Badge variant={VARIANT[u.category]}>{CATEGORY_LABELS[u.category]}</Badge>
                      </div>
                      <h3 className="font-semibold text-foreground">{u.title}</h3>
                      <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
                        {u.items.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
