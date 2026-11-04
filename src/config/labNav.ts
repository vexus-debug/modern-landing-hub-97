import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  ClipboardList,
  Package,
  Building2,
  Truck,
  Network,
  Users,
  BarChart3,
} from "lucide-react";

/**
 * Single source of truth for the dental lab dashboard navigation.
 * Mirrors the clinic dashboard pattern: sidebar shows hubs; each hub page
 * shows its tabs (and optional sub-tabs) across the top.
 * Pages marked `isNew` have no screen yet and render the shared "being prepared" page.
 */
export interface NavLeaf {
  title: string;
  url: string;
  description?: string;
  isNew?: boolean;
}

export interface NavTab extends NavLeaf {
  subtabs?: NavLeaf[];
}

export interface NavHub {
  title: string;
  icon: LucideIcon;
  tabs: NavTab[];
}

export const LAB_TOP_LINKS: (NavLeaf & { icon: LucideIcon })[] = [
  { title: "Dashboard", url: "/lab-dashboard", icon: LayoutDashboard },
];

export const LAB_HUBS: NavHub[] = [
  {
    title: "Production",
    icon: ClipboardList,
    tabs: [
      { title: "Case Board", url: "/lab-dashboard/cases" },
      { title: "My Bench", url: "/lab-dashboard/bench", isNew: true, description: "Your active bench tasks, stage by stage" },
      {
        title: "CAD/CAM",
        url: "/lab-dashboard/cam",
        isNew: true,
        description: "Digital design and machine production queue",
        subtabs: [
          { title: "Scan Intake", url: "/lab-dashboard/cam/scan", isNew: true, description: "Incoming digital scans waiting for design" },
          { title: "Milling", url: "/lab-dashboard/cam/milling", isNew: true, description: "Milling machine queue and progress" },
          { title: "Sintering", url: "/lab-dashboard/cam/sintering", isNew: true, description: "Sintering furnace schedule" },
          { title: "3D Printing", url: "/lab-dashboard/cam/printing", isNew: true, description: "3D printer queue and resin jobs" },
        ],
      },
      { title: "Calendar", url: "/lab-dashboard/calendar" },
      { title: "Quality Control", url: "/lab-dashboard/qc", isNew: true, description: "Inspection queue before cases leave the bench" },
      { title: "Remakes & Warranties", url: "/lab-dashboard/warranties" },
    ],
  },
  {
    title: "Catalogue & Stock",
    icon: Package,
    tabs: [
      {
        title: "Catalogue",
        url: "/lab-dashboard/work-types",
        subtabs: [
          { title: "Restoration Services", url: "/lab-dashboard/work-types" },
          { title: "Client Prices", url: "/lab-dashboard/prices" },
          { title: "Shades", url: "/lab-dashboard/shades" },
          { title: "Add-ons & Surcharges", url: "/lab-dashboard/addons", isNew: true, description: "Rush fees, express handling and extra charges" },
        ],
      },
      { title: "Material Store", url: "/lab-dashboard/inventory" },
      { title: "Materials & Lots", url: "/lab-dashboard/materials", isNew: true, description: "Track material lots and batch numbers" },
    ],
  },
  {
    title: "Clients & Billing",
    icon: Building2,
    tabs: [
      { title: "Clients", url: "/lab-dashboard/clients" },
      { title: "Recurring Orders", url: "/lab-dashboard/recurring" },
      {
        title: "Billing",
        url: "/lab-dashboard/invoices",
        subtabs: [
          { title: "Invoices", url: "/lab-dashboard/invoices" },
          { title: "Payments & Credits", url: "/lab-dashboard/payments" },
          { title: "Credit Notes", url: "/lab-dashboard/credit-notes" },
          { title: "Statements", url: "/lab-dashboard/statements" },
        ],
      },
    ],
  },
  {
    title: "Logistics",
    icon: Truck,
    tabs: [
      { title: "Shipments", url: "/lab-dashboard/shipments" },
      { title: "Dispatch Runs", url: "/lab-dashboard/dispatch" },
      { title: "Inbound Pickups", url: "/lab-dashboard/pickups", isNew: true, description: "Clinic pickup requests waiting for a rider" },
    ],
  },
  {
    title: "Outsourcing",
    icon: Network,
    tabs: [
      { title: "External Labs", url: "/lab-dashboard/external-labs" },
      { title: "Lab Payments", url: "/lab-dashboard/external-lab-payments" },
    ],
  },
  {
    title: "Team & Workshop",
    icon: Users,
    tabs: [
      {
        title: "Staff",
        url: "/lab-dashboard/staff",
        subtabs: [
          { title: "Team", url: "/lab-dashboard/staff" },
          { title: "Create Account", url: "/lab-dashboard/create-account" },
        ],
      },
      { title: "Skills Matrix", url: "/lab-dashboard/skills" },
      { title: "Performance", url: "/lab-dashboard/performance" },
      { title: "Salary & Piece-rate", url: "/lab-dashboard/salary" },
      { title: "Equipment", url: "/lab-dashboard/equipment" },
    ],
  },
  {
    title: "Insights",
    icon: BarChart3,
    tabs: [
      { title: "Reports", url: "/lab-dashboard/reports" },
      { title: "Analytics", url: "/lab-dashboard/analytics" },
      { title: "Expenses", url: "/lab-dashboard/expenses" },
    ],
  },
];

/** Utility links shown in the sidebar footer / general group. */
export const LAB_GENERAL_LINKS: NavLeaf[] = [
  { title: "Communications", url: "/lab-dashboard/communications" },
  { title: "Notifications", url: "/lab-dashboard/notifications" },
  { title: "Audit Log", url: "/lab-dashboard/audit-log" },
  { title: "Updates", url: "/lab-dashboard/updates" },
  { title: "Settings", url: "/lab-dashboard/settings" },
  { title: "Profile", url: "/lab-dashboard/profile" },
];

export function tabUrls(tab: NavTab): string[] {
  return tab.subtabs ? tab.subtabs.map((s) => s.url) : [tab.url];
}

export function findLabHubForPath(path: string) {
  for (const hub of LAB_HUBS) {
    for (const tab of hub.tabs) {
      if (tabUrls(tab).includes(path)) return { hub, tab };
    }
  }
  // Case detail pages belong to the Production hub / Case Board tab.
  if (path.startsWith("/lab-dashboard/cases/")) {
    const hub = LAB_HUBS.find((h) => h.title === "Production")!;
    return { hub, tab: hub.tabs[0] };
  }
  return null;
}

export const LAB_NEW_PAGES: NavLeaf[] = [
  ...LAB_HUBS.flatMap((h) => h.tabs.flatMap((t) => [t, ...(t.subtabs ?? [])])).filter((l) => l.isNew),
].filter((l, i, arr) => arr.findIndex((x) => x.url === l.url) === i);
