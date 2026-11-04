import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { hasPageAccess } from "@/config/roleAccess";
import { findLabHubForPath, tabUrls, type NavLeaf } from "@/config/labNav";
import { cn } from "@/lib/utils";

function TabRow({ items, activeUrl, level }: { items: (NavLeaf & { href: string })[]; activeUrl: string; level: 1 | 2 }) {
  const activeRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [activeUrl]);

  return (
    <nav
      aria-label={level === 1 ? "Section tabs" : "Sub tabs"}
      className={cn(
        "flex overflow-x-auto scrollbar-none",
        level === 1 ? "gap-1 border-b border-border/60" : "gap-1.5 pt-3",
      )}
    >
      {items.map((item) => {
        const active = item.url === activeUrl;
        return level === 1 ? (
          <Link
            key={item.url}
            ref={active ? activeRef : undefined}
            to={item.href}
            className={cn(
              "relative shrink-0 whitespace-nowrap px-3 py-2.5 text-sm transition-colors",
              active ? "text-foreground font-medium" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.title}
            {active && (
              <motion.span
                layoutId="lab-hub-tab-indicator"
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-secondary"
                transition={{ type: "spring", bounce: 0.15, duration: 0.45 }}
              />
            )}
          </Link>
        ) : (
          <Link
            key={item.url}
            ref={active ? activeRef : undefined}
            to={item.href}
            className={cn(
              "relative shrink-0 whitespace-nowrap rounded-xl border px-3 py-1 text-xs transition-colors active:scale-[0.98]",
              active
                ? "border-secondary/40 text-foreground font-medium"
                : "border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/50",
            )}
          >
            {active && (
              <motion.span
                layoutId="lab-hub-subtab-pill"
                className="absolute inset-0 rounded-xl bg-secondary/10"
                transition={{ type: "spring", bounce: 0.15, duration: 0.45 }}
              />
            )}
            <span className="relative">{item.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Tabs (and sub-tabs) shown at the top of every hub page in the lab dashboard. */
export function LabHubTabs() {
  const { pathname } = useLocation();
  const { roles } = useAuth();
  const match = findLabHubForPath(pathname);
  if (!match) return null;

  const { hub, tab } = match;
  const can = (url: string) => hasPageAccess(roles, url);

  const tabs = hub.tabs
    .map((t) => {
      const first = tabUrls(t).find(can);
      return first ? { ...t, href: first } : null;
    })
    .filter(Boolean) as (typeof hub.tabs[number] & { href: string })[];

  const subtabs = (tab.subtabs ?? []).filter((s) => can(s.url)).map((s) => ({ ...s, href: s.url }));
  const activeSub = tab.subtabs?.find((s) => s.url === pathname)?.url ?? "";

  if (tabs.length <= 1 && subtabs.length <= 1) return null;

  return (
    <div className="-mx-4 lg:-mx-6 -mt-4 lg:-mt-6 mb-5 px-4 lg:px-6 bg-background/60 backdrop-blur sticky top-0 z-20 pb-1">
      {tabs.length > 1 && <TabRow items={tabs} activeUrl={tab.url} level={1} />}
      {subtabs.length > 1 && <TabRow items={subtabs} activeUrl={activeSub} level={2} />}
    </div>
  );
}
