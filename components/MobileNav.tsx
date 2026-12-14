"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CirclePlus, Compass, House, User } from "lucide-react";

const items = [
  { href: "/", label: "בית", icon: House },
  { href: "/experiences", label: "חוויות", icon: Compass },
  { href: "/host/new", label: "לארח", icon: CirclePlus },
  { href: "/profile", label: "פרופיל", icon: User },
];

/** תפריט תחתון בטלפון – כמו באפליקציה */
export default function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="תפריט ניווט"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-sand-200 bg-white/95 backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4 px-1 pb-[env(safe-area-inset-bottom)]">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href} className="min-w-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 px-1 py-2.5 text-xs font-medium ${
                  active ? "text-terracotta-600" : "text-ink-500"
                }`}
              >
                <Icon className="h-6 w-6" strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
