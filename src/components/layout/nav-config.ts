import type { ComponentType } from "react";
import {
  Building2Icon,
  CalendarDaysIcon,
  CheckSquareIcon,
  ClipboardListIcon,
  GraduationCapIcon,
  LayoutDashboardIcon,
  type LucideProps,
  SchoolIcon,
  UserIcon,
  UsersIcon,
  UsersRoundIcon,
} from "lucide-react";

import type { Permission, Role } from "@/lib/auth/permissions";

export interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<LucideProps>;
  /** Omit for items every member of the role may always see (e.g. the dashboard home). */
  permission?: Permission;
}

/**
 * Every href here must resolve to a real page under `src/app/`. This is the
 * single source of truth for each role's sidebar — do not add a link for a
 * module that isn't in scope this pass.
 */
const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  SUPER_ADMIN: [
    { href: "/super-admin", label: "Dashboard", icon: LayoutDashboardIcon },
    { href: "/super-admin/schools", label: "Schools", icon: Building2Icon },
  ],
  SCHOOL_ADMIN: [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboardIcon },
    { href: "/admin/students", label: "Students", icon: UsersIcon, permission: "students:view" },
    { href: "/admin/teachers", label: "Teachers", icon: GraduationCapIcon, permission: "teachers:view" },
    { href: "/admin/courses", label: "Courses", icon: SchoolIcon, permission: "courses:view" },
    {
      href: "/admin/enrollments",
      label: "Enrollments",
      icon: ClipboardListIcon,
      permission: "enrollments:view",
    },
    { href: "/admin/sessions", label: "Sessions", icon: CalendarDaysIcon, permission: "sessions:view" },
    {
      href: "/admin/attendance",
      label: "Attendance",
      icon: CheckSquareIcon,
      permission: "attendance:view",
    },
    { href: "/admin/settings", label: "School settings", icon: Building2Icon, permission: "schools:view" },
  ],
  TEACHER: [
    { href: "/teacher", label: "Dashboard", icon: LayoutDashboardIcon },
    { href: "/teacher/courses", label: "My courses", icon: SchoolIcon, permission: "courses:view" },
    { href: "/teacher/sessions", label: "My timetable", icon: CalendarDaysIcon, permission: "sessions:view" },
    {
      href: "/teacher/attendance",
      label: "Attendance",
      icon: CheckSquareIcon,
      permission: "attendance:mark",
    },
  ],
  STUDENT: [
    { href: "/student", label: "Dashboard", icon: LayoutDashboardIcon },
    { href: "/student/courses", label: "My courses", icon: SchoolIcon, permission: "courses:view" },
    {
      href: "/student/attendance",
      label: "My attendance",
      icon: CheckSquareIcon,
      permission: "attendance:view",
    },
  ],
  PARENT: [
    { href: "/parent", label: "Dashboard", icon: LayoutDashboardIcon },
    { href: "/parent/children", label: "My children", icon: UsersRoundIcon, permission: "students:view" },
  ],
};

/** Always available regardless of role — shown at the bottom of the sidebar. */
export const ACCOUNT_NAV_ITEM: NavItem = { href: "/account/profile", label: "Profile", icon: UserIcon };

export function getNavItems(role: Role): NavItem[] {
  return NAV_BY_ROLE[role];
}
