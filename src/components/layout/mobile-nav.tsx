"use client";

import { LanguagesIcon, MenuIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

import { SidebarNavItems } from "./sidebar";

/**
 * The prior system had zero mobile navigation. This renders the same nav
 * item source as `<Sidebar>` inside a slide-over dialog, shown only below
 * the `md` breakpoint (the desktop `<Sidebar>` is hidden there instead).
 */
export function MobileNavTrigger() {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button type="button" variant="ghost" size="icon" aria-label="Open navigation" className="md:hidden">
            <MenuIcon />
          </Button>
        }
      />
      <DialogContent className="top-0 left-0 flex h-full max-h-none w-72 max-w-[85vw] translate-x-0 translate-y-0 flex-col rounded-none border-r border-l-0 p-0 data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full">
        <DialogTitle className="sr-only">Navigation</DialogTitle>
        <div className="flex h-14 items-center gap-2 border-b border-border px-4">
          <LanguagesIcon className="size-5 text-primary" />
          <span className="text-sm font-semibold">Linguo</span>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <SidebarNavItems />
        </div>
      </DialogContent>
    </Dialog>
  );
}
