import { useEffect } from "react";
import { NavLink } from "@/components/NavLink";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarFooter, useSidebar,
} from "@/components/ui/sidebar";
import { FlaskConical, LogOut, MessageSquare, Bell, Shield, Sparkles, Settings } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { getRoleLabel, hasPageAccess } from "@/config/roleAccess";
import { LAB_HUBS, LAB_TOP_LINKS, findLabHubForPath, tabUrls } from "@/config/labNav";
import { motion } from "framer-motion";

type SideItem = { title: string; url: string; icon: LucideIcon };

const GENERAL: SideItem[] = [
  { title: "Messages", url: "/lab-dashboard/communications", icon: MessageSquare },
  { title: "Notifications", url: "/lab-dashboard/notifications", icon: Bell },
  { title: "Audit Log", url: "/lab-dashboard/audit-log", icon: Shield },
  { title: "Updates", url: "/lab-dashboard/updates", icon: Sparkles },
  { title: "Settings", url: "/lab-dashboard/settings", icon: Settings },
];

const smallItem =
  "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-200 hover:bg-sidebar-accent group";

export function LabDashboardSidebar() {
  const { state, setOpenMobile, isMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, user, roles, signOut } = useAuth();

  useEffect(() => {
    if (isMobile) setOpenMobile(false);
  }, [location.pathname, isMobile, setOpenMobile]);

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Staff";
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
  const primaryRole = roles[0] || "staff";
  const can = (url: string) => hasPageAccess(roles, url);

  const topItems: SideItem[] = LAB_TOP_LINKS.filter((l) => can(l.url)).map((l) => ({ title: l.title, url: l.url, icon: l.icon }));
  const hubItems: SideItem[] = LAB_HUBS.flatMap((hub) => {
    const first = hub.tabs.flatMap(tabUrls).find(can);
    return first ? [{ title: hub.title, url: first, icon: hub.icon }] : [];
  });
  const mainItems = [...topItems, ...hubItems];
  const activeHubTitle = findLabHubForPath(location.pathname)?.hub.title;

  const handleSignOut = async () => { await signOut(); navigate("/login"); };

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
        <div className="h-9 w-9 shrink-0 rounded-xl bg-sidebar-primary/20 flex items-center justify-center ring-2 ring-sidebar-primary/30">
          <FlaskConical className="h-5 w-5 text-sidebar-primary" />
        </div>
        {!collapsed && (
          <div className="flex flex-col overflow-hidden leading-tight">
            <span className="text-sm font-semibold text-sidebar-primary-foreground truncate">Impression n Teeth</span>
            <span className="text-xs text-sidebar-foreground/60 truncate">Dental Lab</span>
          </div>
        )}
      </div>

      <SidebarContent className="pt-3 px-3">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainItems.map((item) => {
                const active = activeHubTitle ? activeHubTitle === item.title : location.pathname === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                      <NavLink to={item.url} end={item.url === "/lab-dashboard"} className={`${smallItem} !h-auto min-h-11 py-3 px-3.5 gap-3.5 text-[15px]`} activeClassName="font-medium">
                        {active && (
                          <motion.div
                            layoutId="lab-sidebar-active-pill"
                            className="absolute inset-0 rounded-lg bg-sidebar-primary/15 border-l-2 border-sidebar-primary"
                            transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                          />
                        )}
                        <item.icon className={`h-5 w-5 shrink-0 relative z-10 ${active ? "text-sidebar-primary" : "text-sidebar-foreground/70"}`} />
                        <span className={`relative z-10 ${active ? "text-sidebar-primary-foreground" : ""}`}>{item.title}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-auto">
          <SidebarGroupLabel className="flex items-center gap-3 text-[10px] uppercase tracking-[0.2em] text-sidebar-foreground/40 font-semibold px-2 mb-1">
            <span className="h-px flex-1 bg-sidebar-border" />
            General
            <span className="h-px flex-1 bg-sidebar-border" />
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {GENERAL.filter((g) => can(g.url)).map((g) => (
                <SidebarMenuItem key={g.url}>
                  <SidebarMenuButton asChild tooltip={g.title}>
                    <NavLink to={g.url} className={smallItem} activeClassName="bg-sidebar-accent text-sidebar-primary font-medium">
                      <g.icon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                      <span>{g.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/lab-dashboard/profile")} className="shrink-0" title="My Profile">
            <Avatar className="h-10 w-10 ring-1 ring-sidebar-border">
              <AvatarImage src={profile?.avatar_url || ""} />
              <AvatarFallback className="bg-sidebar-accent text-sidebar-primary text-sm font-semibold">{initials}</AvatarFallback>
            </Avatar>
          </button>
          {!collapsed && (
            <>
              <button onClick={() => navigate("/lab-dashboard/profile")} className="flex flex-col overflow-hidden flex-1 text-left leading-tight">
                <span className="text-sm font-semibold truncate text-sidebar-primary-foreground">{displayName}</span>
                <span className="text-xs text-sidebar-primary truncate">{getRoleLabel(primaryRole)}</span>
              </button>
              <button onClick={handleSignOut} className="text-muted-foreground hover:text-destructive transition-colors p-1.5 rounded-md hover:bg-destructive/10" title="Sign out">
                <LogOut className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
