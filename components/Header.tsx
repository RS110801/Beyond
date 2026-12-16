"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import Logo from "./Logo";
import { useUser, userName } from "@/lib/auth";

const links = [
  { href: "/experiences", label: "חוויות" },
  { href: "/host/new", label: "לארח חוויה" },
  { href: "/profile", label: "הפרופיל שלי" },
];

export default function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const { user, loading } = useUser();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // בדף הבית התפריט שקוף מעל התמונה, ונהיה לבן כשגוללים
  const transparent = isHome && !scrolled;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        transparent
          ? "bg-gradient-to-b from-black/45 to-transparent"
          : "border-b border-sand-200 bg-white/90 backdrop-blur-md"
      }`}
    >
      <div className="@container mx-auto flex h-18 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-5 md:px-8">
        <Logo light={transparent} />

        <nav aria-label="תפריט ראשי" className="hidden items-center gap-1 md:flex">
          {links.map((l) => {
            const active = pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-4 py-2 font-medium transition-colors ${
                  transparent
                    ? "text-white hover:bg-white/15"
                    : active
                      ? "bg-sand-100 text-ink-900"
                      : "text-ink-700 hover:bg-sand-100"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        {/* במסך צר מאוד (או עם טקסט מוגדל) הכפתורים מצטמצמים; הכתום הכהה שומר על ניגודיות בטקסט קטן */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {loading ? null : user ? (
            <Link
              href="/profile"
              aria-label={`הפרופיל שלי${userName(user) ? `, ${userName(user)}` : ""}`}
              className={`flex max-w-[11rem] items-center gap-2 rounded-full px-3 py-2 font-semibold transition-colors ${
                transparent ? "text-white hover:bg-white/15" : "bg-sand-100 text-ink-900 hover:bg-sand-200"
              }`}
            >
              <UserRound className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate @max-[15rem]:sr-only">{userName(user) || "הפרופיל שלי"}</span>
            </Link>
          ) : (
          <>
          <Link
            href="/login"
            className={`whitespace-nowrap rounded-full px-2 py-2 font-medium @max-[15rem]:px-1.5 transition-colors sm:px-4 ${
              transparent ? "text-white hover:bg-white/15" : "text-ink-700 hover:bg-sand-100"
            }`}
          >
            התחברות
          </Link>
          <Link
            href="/signup"
            className="whitespace-nowrap rounded-full bg-terracotta-500 px-3 py-2 text-lg font-bold text-white sm:px-5 @max-[15rem]:bg-terracotta-600 @max-[15rem]:px-2.5 @max-[15rem]:text-base shadow-sm transition hover:bg-terracotta-600 hover:shadow-md"
          >
            הצטרפות
          </Link>
          </>
          )}
        </div>
      </div>
    </header>
  );
}
