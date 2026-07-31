"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguagesIcon } from "lucide-react";

import { hasPermission } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils/cn";

import { ACCOUNT_NAV_ITEM, getNavItems, type NavItem } from "./nav-config";
import { useSession } from "./session-provider";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const Icon = item.icon;
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-sidebar-primary text-sidebar-primary-foreground"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
      )}
    >
      <Icon className="size-4 shrink-0" />
      {item.label}
    </Link>
  );
}

export function SidebarNavItems({ className }: { className?: string }) {
  const user = useSession();
  const pathname = usePathname();
  const items = getNavItems(user.role).filter(
    (item) => !item.permission || hasPermission(user.role, item.permission),
  );

  return (
    <nav className={cn("flex flex-1 flex-col gap-1", className)}>
      {items.map((item) => (
        <NavLink key={item.href} item={item} pathname={pathname} />
      ))}
      <div className="mt-auto border-t border-sidebar-border pt-2">
        <NavLink item={ACCOUNT_NAV_ITEM} pathname={pathname} />
      </div>
    </nav>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
      <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4">
        <LanguagesIcon className="size-5 text-sidebar-primary" />
        <span className="text-sm font-semibold">Linguo</span>
      </div>
      <div className="flex flex-1 flex-col overflow-y-auto p-3">
        <SidebarNavItems />
      </div>
    </aside>
  );
}
