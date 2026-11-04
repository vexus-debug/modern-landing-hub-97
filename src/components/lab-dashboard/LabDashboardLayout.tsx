import { ReactNode, useState } from "react";
import { SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { LabDashboardSidebar } from "./LabDashboardSidebar";
import { LabHubTabs } from "./LabHubTabs";
import { LabCommandPalette } from "./LabCommandPalette";
import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { Search, Bell, Sparkles, LayoutDashboard, ClipboardList, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

function MobileMenuButton() {
  const { setOpenMobile } = useSidebar();
  return (
    <Button
      variant="outline"
      onClick={() => setOpenMobile(true)}
      className="md:hidden h-10 shrink-0 gap-2 rounded-xl border-border/60 bg-card/60 px-3.5 font-semibold"
    >
      <Menu className="h-5 w-5" />
      Menu
    </Button>
  );
}

function MobileBottomBar() {
  const { setOpenMobile } = useSidebar();
  const { pathname } = useLocation();
  const btn = "flex-1 flex flex-col items-center gap-1 py-2.5 transition-colors";
  return (
    <div className="lg:hidden flex items-center border-t border-border/50 bg-card/95 backdrop-blur-xl shrink-0 z-40">
      <Link to="/lab-dashboard" className={`${btn} ${pathname === "/lab-dashboard" ? "text-secondary" : "text-muted-foreground"}`}>
        <LayoutDashboard className="h-5 w-5" />
        <span className="text-[11px] font-medium">Dashboard</span>
      </Link>
      <Link to="/lab-dashboard/cases" className={`${btn} ${pathname.startsWith("/lab-dashboard/cases") ? "text-secondary" : "text-muted-foreground"}`}>
        <ClipboardList className="h-5 w-5" />
        <span className="text-[11px] font-medium">Cases</span>
      </Link>
      <button onClick={() => setOpenMobile(true)} className={`${btn} text-muted-foreground`}>
        <Menu className="h-5 w-5" />
        <span className="text-[11px] font-medium">More</span>
      </button>
    </div>
  );
}

export function LabDashboardLayout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const iconBtn = "h-9 w-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors";

  return (
    <SidebarProvider>
      <div className="flex h-dvh w-full overflow-hidden dashboard-bg">
        <LabDashboardSidebar />
        <div className="flex flex-1 flex-col min-h-0 overflow-hidden">
          <header className="h-14 shrink-0 flex items-center gap-3 border-b border-border/50 bg-card/80 backdrop-blur-xl px-4">
            <SidebarTrigger className="-ml-1 hidden md:inline-flex" />
            <MobileMenuButton />
            <span className="text-sm font-semibold text-foreground truncate">Impression n Teeth</span>
            <button
              onClick={() => setSearchOpen(true)}
              className="ml-auto hidden sm:flex items-center gap-2 h-9 w-64 rounded-xl border border-border/60 bg-muted/40 px-3 text-sm text-muted-foreground hover:bg-muted/70 transition-colors"
            >
              <Search className="h-4 w-4" />
              <span className="flex-1 text-left">Search cases, pages…</span>
              <kbd className="text-[10px] rounded border border-border/60 px-1.5 py-0.5">⌘K</kbd>
            </button>
            <button onClick={() => setSearchOpen(true)} className={`${iconBtn} sm:hidden ml-auto`} aria-label="Search">
              <Search className="h-4 w-4" />
            </button>
            <Link to="/lab-dashboard/updates" className={iconBtn} aria-label="Updates"><Sparkles className="h-4 w-4" /></Link>
            <Link to="/lab-dashboard/notifications" className={iconBtn} aria-label="Notifications"><Bell className="h-4 w-4" /></Link>
          </header>
          <main className="flex-1 min-h-0 overflow-y-auto p-4 lg:p-6">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <LabHubTabs />
              {children}
            </motion.div>
          </main>
          <MobileBottomBar />
        </div>
      </div>
      <LabCommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </SidebarProvider>
  );
}
