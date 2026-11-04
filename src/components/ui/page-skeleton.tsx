import { Skeleton } from "@/components/ui/skeleton";

/** In-page content skeleton: stat cards + list rows. */
export function PageSkeleton() {
  return (
    <div className="space-y-6 py-2" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

/** Full-screen app shell skeleton (sidebar + header + content) used during sign-in checks. */
export function AppShellSkeleton() {
  return (
    <div className="flex min-h-screen bg-background" aria-busy="true" aria-label="Loading">
      <div className="hidden w-64 shrink-0 space-y-3 border-r border-border p-4 md:block">
        <Skeleton className="h-10 w-full rounded-lg" />
        {Array.from({ length: 9 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full rounded-md" />
        ))}
      </div>
      <div className="flex-1">
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
        <div className="p-4 md:p-6">
          <PageSkeleton />
        </div>
      </div>
    </div>
  );
}
