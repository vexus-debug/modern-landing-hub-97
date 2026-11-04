import { ReactNode, useState } from "react";
import { SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardHeader } from "./DashboardHeader";
import { AIChatPanel } from "./AIChatPanel";
import { HubTabs } from "./HubTabs";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "react-router-dom";
import { LayoutDashboard, Bot, Menu } from "lucide-react";

function MobileBottomBar({ showAI, setShowAI }: { showAI: boolean; setShowAI: (v: boolean) => void }) {
  const { setOpenMobile } = useSidebar();
  const btn = "flex-1 flex flex-col items-center gap-1 py-2.5 transition-colors";
  return (
    <div className="lg:hidden flex items-center border-t border-border/50 bg-card/95 backdrop-blur-xl shrink-0 z-40">
      <button onClick={() => setShowAI(false)} className={`${btn} ${!showAI ? "text-secondary" : "text-muted-foreground"}`}>
        <LayoutDashboard className="h-5 w-5" />
        <span className="text-[11px] font-medium">Dashboard</span>
      </button>
      <button onClick={() => setShowAI(true)} className={`${btn} ${showAI ? "text-secondary" : "text-muted-foreground"}`}>
        <Bot className="h-5 w-5" />
        <span className="text-[11px] font-medium">AI</span>
      </button>
      <button onClick={() => setOpenMobile(true)} className={`${btn} text-muted-foreground`}>
        <Menu className="h-5 w-5" />
        <span className="text-[11px] font-medium">More</span>
      </button>
    </div>
  );
}

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const location = useLocation();
  const [showAI, setShowAI] = useState(false);

  return (
    <SidebarProvider>
      <div className="flex h-dvh w-full overflow-hidden dashboard-bg">
        <DashboardSidebar />
        <div className="flex flex-1 flex-col min-h-0 overflow-hidden relative">
          <DashboardHeader />

          {/* Main content area with AI panel */}
          <div className="flex-1 min-h-0 flex overflow-hidden relative">
            {/* Dashboard content */}
            <main
              className={`flex-1 overflow-y-auto p-4 lg:p-6 transition-all duration-300 ${
                showAI ? "hidden lg:block lg:flex-1" : ""
              }`}
            >
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <HubTabs />
                {children}
              </motion.div>
            </main>

            {/* AI Chat Panel - slide in from right on desktop, full screen on mobile */}
            <AnimatePresence>
              {showAI && (
                <motion.div
                  className="w-full lg:w-[380px] xl:w-[420px] border-l border-border/50 bg-background flex-shrink-0 absolute inset-0 lg:relative lg:inset-auto"
                  initial={{ x: "100%", opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: "100%", opacity: 0 }}
                  transition={{ type: "spring", damping: 30, stiffness: 320 }}
                >
                  <AIChatPanel onClose={() => setShowAI(false)} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile bottom tab bar */}
          <MobileBottomBar showAI={showAI} setShowAI={setShowAI} />

          {/* Desktop "Try AI" toggle button - centered bottom like screenshot */}
          <AnimatePresence>
            {!showAI && (
              <motion.button
                onClick={() => setShowAI(true)}
                className="hidden lg:flex sticky bottom-6 left-1/2 -translate-x-1/2 z-40 items-center gap-2 px-5 py-2.5 rounded-full bg-secondary text-secondary-foreground shadow-lg shadow-secondary/25 hover:shadow-xl hover:shadow-secondary/30 hover:scale-105 transition-all duration-200 mx-auto mb-4"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: "spring", damping: 20, stiffness: 300 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.95 }}
              >
                <Bot className="h-4 w-4" />
                <span className="text-sm font-medium">Try AI</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </SidebarProvider>
  );
}
