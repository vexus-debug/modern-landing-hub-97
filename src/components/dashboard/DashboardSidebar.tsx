import { useEffect } from "react";
import { NavLink } from "@/components/NavLink";
import { useSidebar } from "@/components/ui/sidebar";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarDays,
  Stethoscope,
  CreditCard,
  FlaskConical,
  UserCog,
  Package,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  GraduationCap,
  Microscope,
  ClipboardList,
  DollarSign,
  Wrench,
  MessageSquare,
  Star,
  Receipt,
  Shield,
  FileCheck,
  FolderOpen,
  ShoppingBag,
  ShoppingCart,
  Megaphone,
  MessageSquareMore,
  Mail,
  Globe,
  Wallet,
  Sparkles,
  ChevronsUpDown,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import logo from "@/assets/logo.jpg";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { hasPageAccess, getRoleLabel } from "@/config/roleAccess";
import { useUnreadCount, useRealtimeNotifications } from "@/hooks/useNotifications";
import { useUnreadMessageCount, useRealtimeMessages } from "@/hooks/useMessages";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { CLINIC_HUBS, TOP_LINKS, findHubForPath, tabUrls } from "@/config/clinicNav";

type SideItem = { title: string; url: string; icon: LucideIcon; urls: string[] };

const itemClass =
  "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-200 hover:bg-sidebar-accent group";

export function DashboardSidebar() {
  const { state, setOpenMobile, isMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, user, roles, signOut } = useAuth();
  const { data: unreadCount = 0 } = useUnreadCount();
  const { data: unreadMsgCount = 0 } = useUnreadMessageCount();
  useRealtimeNotifications();
  useRealtimeMessages();

  // Close mobile sidebar on route change
  useEffect(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [location.pathname, isMobile, setOpenMobile]);

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Staff";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const primaryRole = roles[0] || "staff";

  const can = (url: string) => hasPageAccess(roles, url);
  const isOwner = roles.includes("admin");
  const topItems: SideItem[] = TOP_LINKS.filter((l) => !l.adminOnly || isOwner)
    .filter((l) => can(l.url))
    .map((l) => ({ title: l.title, url: l.url, icon: l.icon, urls: [l.url] }));
  const hubItems: SideItem[] = CLINIC_HUBS.flatMap((hub) => {
    const first = hub.tabs.flatMap(tabUrls).find(can);
    return first ? [{ title: hub.title, url: first, icon: hub.icon, urls: hub.tabs.flatMap(tabUrls) }] : [];
  });
  const mainItems = [...topItems, ...hubItems];
  const activeHubTitle = findHubForPath(location.pathname)?.hub.title;

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      {/* Brand header */}
      <div className="flex items-center gap-4 px-5 py-5 border-b border-sidebar-border">
        {collapsed ? (
          <img src={logo} alt="Vista Dental" className="h-8 w-8 rounded-lg object-cover" />
        ) : (
          <>
            <span className="text-lg font-extrabold tracking-[0.12em] uppercase text-sidebar-primary-foreground">Vista</span>
            <div className="flex flex-col overflow-hidden leading-tight">
              <span className="text-sm font-semibold text-sidebar-primary-foreground truncate">Main Clinic</span>
              <span className="text-xs text-sidebar-foreground/60 truncate">Dental Clinic</span>
            </div>
          </>
        )}
      </div>

      {/* Branch card */}
      {!collapsed && (
        <div className="px-4 pt-4">
          <button
            onClick={() => isOwner && navigate("/dashboard/branches")}
            className="w-full flex items-center gap-3 rounded-xl border border-sidebar-border bg-sidebar-accent/40 px-3 py-2.5 text-left hover:bg-sidebar-accent transition-colors"
          >
            <Building2 className="h-5 w-5 shrink-0 text-sidebar-foreground/80" />
            <div className="flex flex-col flex-1 overflow-hidden leading-tight">
              <span className="text-[10px] uppercase tracking-wider text-sidebar-foreground/50">Main Clinic</span>
              <span className="text-sm font-semibold text-sidebar-primary-foreground truncate">Vista Dental</span>
            </div>
            <ChevronsUpDown className="h-4 w-4 text-sidebar-foreground/60" />
          </button>
        </div>
      )}

      <SidebarContent className="pt-3 px-3">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainItems.map((item) => {
                const active = activeHubTitle ? activeHubTitle === item.title : location.pathname === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                      <NavLink to={item.url} end={item.url === "/dashboard"} className={`${itemClass} !h-auto min-h-11 py-3 px-3.5 gap-3.5 text-[15px]`} activeClassName="font-medium">
                        {active && (
                          <motion.div
                            layoutId="sidebar-active-pill"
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
              {hasPageAccess(roles, "/dashboard/messages") && (
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="Messages">
                    <NavLink
                      to="/dashboard/messages"
                      className="relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-200 hover:bg-sidebar-accent group"
                      activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                    >
                      <MessageSquare className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                      <span>Messages</span>
                      {!collapsed && unreadMsgCount > 0 && (
                        <Badge variant="destructive" className="ml-auto h-5 min-w-5 text-[10px] px-1.5 animate-pulse">
                          {unreadMsgCount}
                        </Badge>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              {hasPageAccess(roles, "/dashboard/notifications") && (
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="Notifications">
                    <NavLink
                      to="/dashboard/notifications"
                      className="relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-200 hover:bg-sidebar-accent group"
                      activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                    >
                      <Bell className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                      <span>Notifications</span>
                      {!collapsed && unreadCount > 0 && (
                        <Badge variant="destructive" className="ml-auto h-5 min-w-5 text-[10px] px-1.5 animate-pulse">
                          {unreadCount}
                        </Badge>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Updates">
                  <NavLink
                    to="/dashboard/updates"
                    className="relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-200 hover:bg-sidebar-accent group"
                    activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                    <span>Updates</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* User Profile Footer */}
      <SidebarFooter className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/dashboard/profile")} className="shrink-0" title="My Profile">
            <Avatar className="h-10 w-10 ring-1 ring-sidebar-border">
              <AvatarImage src={profile?.avatar_url || ""} />
              <AvatarFallback className="bg-sidebar-accent text-sidebar-primary text-sm font-semibold">{initials}</AvatarFallback>
            </Avatar>
          </button>
          {!collapsed && (
            <>
              <button onClick={() => navigate("/dashboard/profile")} className="flex flex-col overflow-hidden flex-1 text-left leading-tight">
                <span className="text-sm font-semibold truncate text-sidebar-primary-foreground">{displayName}</span>
                <span className="text-xs text-sidebar-primary truncate">{getRoleLabel(primaryRole)}</span>
              </button>
              <div className="flex items-center gap-0.5">
                <button onClick={() => navigate("/dashboard/settings")} title="Security & roles" className="p-1.5 rounded-md text-destructive hover:bg-destructive/10">
                  <Shield className="h-4 w-4" />
                </button>
                {isOwner && (
                  <button onClick={() => navigate("/dashboard/branches")} title="Branches" className="p-1.5 rounded-md text-sidebar-foreground/70 hover:bg-sidebar-accent">
                    <Building2 className="h-4 w-4" />
                  </button>
                )}
                <button onClick={handleSignOut} title="Sign out" className="p-1.5 rounded-md text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/10">
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
