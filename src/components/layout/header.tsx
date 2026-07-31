"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { LogOutIcon, MonitorIcon, MoonIcon, SunIcon, UserIcon } from "lucide-react";

import { signOut } from "@/lib/auth/actions";
import { Avatar, AvatarFallback, initialsFromName } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { MobileNavTrigger } from "./mobile-nav";
import { useSession } from "./session-provider";

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super admin",
  SCHOOL_ADMIN: "School admin",
  TEACHER: "Teacher",
  STUDENT: "Student",
  PARENT: "Parent",
};

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const next = theme === "dark" ? "light" : theme === "light" ? "system" : "dark";
  const Icon = theme === "dark" ? MoonIcon : theme === "light" ? SunIcon : MonitorIcon;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={`Switch theme (currently ${theme ?? "system"})`}
      onClick={() => setTheme(next)}
    >
      <Icon />
    </Button>
  );
}

export function Header() {
  const user = useSession();

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-background px-4">
      <div className="flex items-center gap-2">
        <MobileNavTrigger />
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="flex items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <Avatar className="size-8">
                  <AvatarFallback>{initialsFromName(user.fullName ?? user.email)}</AvatarFallback>
                </Avatar>
              </button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>
              <p className="font-medium text-foreground">{user.fullName ?? user.email}</p>
              <p className="text-muted-foreground">{ROLE_LABELS[user.role] ?? user.role}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/account/profile" />}>
              <UserIcon />
              Profile
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <form action={signOut} className="contents">
              <DropdownMenuItem variant="destructive" render={<button type="submit" className="w-full" />}>
                <LogOutIcon />
                Sign out
              </DropdownMenuItem>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
