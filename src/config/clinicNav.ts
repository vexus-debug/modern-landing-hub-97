import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  GitBranch,
  CalendarDays,
  Users,
  Stethoscope,
  FlaskConical,
  CreditCard,
  Package,
  BarChart3,
  Settings,
} from "lucide-react";

/**
 * Single source of truth for the dental clinic dashboard navigation.
 * Sidebar shows hubs; each hub page shows its tabs (and optional sub-tabs) across the top.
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

export const TOP_LINKS: (NavLeaf & { icon: LucideIcon; adminOnly?: boolean })[] = [
  { title: "Branches", url: "/dashboard/branches", icon: GitBranch, adminOnly: true, isNew: true, description: "Manage all your clinic branches in one place" },
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
];

export const CLINIC_HUBS: NavHub[] = [
  {
    title: "Schedule",
    icon: CalendarDays,
    tabs: [
      { title: "Appointments", url: "/dashboard/appointments" },
      { title: "Staff Schedules", url: "/dashboard/staff-schedules", isNew: true, description: "See who is working, when, and in which chair" },
      { title: "Waiting List", url: "/dashboard/waiting-list", isNew: true, description: "Patients waiting for an earlier slot or a walk-in turn" },
    ],
  },
  {
    title: "Patients",
    icon: Users,
    tabs: [
      { title: "Patient List", url: "/dashboard/patients" },
      { title: "Feedback", url: "/dashboard/reviews" },
    ],
  },
  {
    title: "Clinical",
    icon: Stethoscope,
    tabs: [
      { title: "Dental Charts", url: "/dashboard/dental-charts" },
      {
        title: "Treatments",
        url: "/dashboard/treatments",
        subtabs: [
          { title: "Catalog", url: "/dashboard/treatments" },
          { title: "Treatment Plans", url: "/dashboard/treatment-plans", isNew: true, description: "Planned treatments for each patient, step by step" },
        ],
      },
      { title: "Prescriptions", url: "/dashboard/prescriptions" },
      {
        title: "Consent Forms",
        url: "/dashboard/consent-forms",
        subtabs: [
          { title: "Patient Consents", url: "/dashboard/consent-forms" },
          { title: "Templates", url: "/dashboard/consent-templates", isNew: true, description: "Reusable consent form wording for each procedure" },
        ],
      },
    ],
  },
  {
    title: "Lab",
    icon: FlaskConical,
    tabs: [
      { title: "Lab Dashboard", url: "/dashboard/lab", description: "What the clinic owes its outside labs, at a glance" },
      { title: "Work Orders", url: "/dashboard/lab-work" },
      { title: "Lab Billing", url: "/dashboard/lab/billing", description: "Payments made to outside labs and delivered work" },
      { title: "External Labs", url: "/dashboard/external-labs", description: "Partner labs, their services and price lists" },
      { title: "Courier", url: "/dashboard/lab-work", description: "Pickups and deliveries tracked on each lab order" },
    ],
  },
  {
    title: "Billing",
    icon: CreditCard,
    tabs: [
      {
        title: "Invoices & Payments",
        url: "/dashboard/billing",
        subtabs: [
          { title: "Invoices", url: "/dashboard/billing" },
          { title: "Claims", url: "/dashboard/claims", isNew: true, description: "Insurance claims sent for patient treatments" },
        ],
      },
      { title: "Estimates", url: "/dashboard/estimates", isNew: true, description: "Price quotes given to patients before treatment" },
      { title: "Payment Plans", url: "/dashboard/payment-plans", isNew: true, description: "Patients paying for treatment in instalments" },
      { title: "Expenses", url: "/dashboard/expenses" },
      { title: "My Earnings", url: "/dashboard/my-earnings" },
    ],
  },
  {
    title: "Inventory",
    icon: Package,
    tabs: [
      { title: "Stock", url: "/dashboard/inventory" },
      { title: "Material Costs", url: "/dashboard/material-costs", description: "What each dental material costs the clinic" },
      { title: "Treatment Materials", url: "/dashboard/treatment-materials", description: "Which materials each treatment uses" },
      { title: "Suppliers", url: "/dashboard/suppliers", description: "Companies you buy supplies from" },
      { title: "Purchase Orders", url: "/dashboard/purchase-orders", description: "Orders placed with suppliers and their delivery status" },
    ],
  },
  {
    title: "Insights",
    icon: BarChart3,
    tabs: [
      { title: "Reports", url: "/dashboard/reports" },
      { title: "Advanced Analytics", url: "/dashboard/analytics", description: "Deeper trends across patients, treatments and income" },
      { title: "Commissions", url: "/dashboard/associate-statement" },
      { title: "Profitability", url: "/dashboard/profitability", description: "How much each treatment really earns after costs" },
      { title: "Revenue Allocation", url: "/dashboard/revenue-allocation" },
      { title: "Invoice Breakdown", url: "/dashboard/invoice-breakdown" },
    ],
  },
  {
    title: "Settings",
    icon: Settings,
    tabs: [
      { title: "Practice Settings", url: "/dashboard/settings" },
      {
        title: "Staff",
        url: "/dashboard/staff",
        subtabs: [
          { title: "Team", url: "/dashboard/staff" },
          { title: "Associate Dentists", url: "/dashboard/associate-dentists" },
        ],
      },
      { title: "Documents", url: "/dashboard/documents" },
      { title: "Audit Log", url: "/dashboard/audit-log" },
      { title: "Lab Settings", url: "/dashboard/lab/settings" },
      {
        title: "Website Settings",
        url: "/dashboard/website/design",
        subtabs: [
          { title: "Design template", url: "/dashboard/website/design", isNew: true, description: "Choose the look of your clinic website" },
          { title: "Homepage headline", url: "/dashboard/website/home" },
          { title: "Brand colours", url: "/dashboard/website/brand", isNew: true, description: "Set your clinic's colours on the website" },
          { title: "Services list", url: "/dashboard/website/services" },
          { title: "Team & staff", url: "/dashboard/website/team" },
          { title: "What patients say", url: "/dashboard/website/testimonials" },
          { title: "Clinic photos", url: "/dashboard/website/gallery" },
          { title: "Patient FAQs", url: "/dashboard/website/faqs" },
          { title: "Contact & hours", url: "/dashboard/website/contact" },
          { title: "SEO & social preview", url: "/dashboard/website/seo" },
          { title: "Custom domain", url: "/dashboard/website/domain", isNew: true, description: "Connect your own web address to the clinic website" },
          { title: "About page", url: "/dashboard/website/about" },
          { title: "Promotions", url: "/dashboard/website/promotions" },
          { title: "Header & footer", url: "/dashboard/website/header-footer" },
          { title: "All content", url: "/dashboard/website/content" },
        ],
      },
      {
        title: "Shop Management",
        url: "/dashboard/shop/products",
        subtabs: [
          { title: "Products", url: "/dashboard/shop/products" },
          { title: "Orders", url: "/dashboard/shop/orders" },
        ],
      },
      {
        title: "Automation",
        url: "/dashboard/automation/workflows",
        subtabs: [
          { title: "Workflows", url: "/dashboard/automation/workflows", isNew: true, description: "Automatic reminders and follow-ups" },
          { title: "Logs", url: "/dashboard/automation/logs", isNew: true, description: "A record of every automatic message sent" },
          { title: "WhatsApp", url: "/dashboard/marketing/whatsapp" },
          { title: "Email", url: "/dashboard/marketing/email" },
        ],
      },
    ],
  },
];

export function tabUrls(tab: NavTab): string[] {
  return tab.subtabs ? tab.subtabs.map((s) => s.url) : [tab.url];
}

export function findHubForPath(path: string) {
  for (const hub of CLINIC_HUBS) {
    for (const tab of hub.tabs) {
      if (tabUrls(tab).includes(path)) return { hub, tab };
    }
  }
  if (path.startsWith("/dashboard/patients/")) {
    const hub = CLINIC_HUBS.find((h) => h.title === "Patients")!;
    return { hub, tab: hub.tabs[0] };
  }
  return null;
}

export const NEW_PAGES: NavLeaf[] = [
  ...TOP_LINKS.filter((l) => l.isNew),
  ...CLINIC_HUBS.flatMap((h) => h.tabs.flatMap((t) => [t, ...(t.subtabs ?? [])])).filter((l) => l.isNew),
].filter((l, i, arr) => arr.findIndex((x) => x.url === l.url) === i);
