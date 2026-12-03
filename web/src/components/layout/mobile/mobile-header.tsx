import { NotificationBell } from "@/components/shared/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useMe } from "@/hooks/use-auth";

function getInitials(name?: string): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return "?";
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const last = parts[parts.length - 1];
  return `${first[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase();
}

export function MobileHeader() {
  const { data: me } = useMe();

  return (
    <header className="flex h-14 items-center justify-between border-b bg-background px-4">
      <span className="text-base font-semibold">CRM Wika Beton</span>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <NotificationBell />
        <Avatar className="h-8 w-8" title={me?.name}>
          <AvatarFallback className="text-xs">
            {getInitials(me?.name)}
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
