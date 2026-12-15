import Link from "next/link";
import { HeartHandshake } from "lucide-react";
import Addr from "./Addr";

/** "צריך/ה לדבר עם מישהו עכשיו?" – קישור קטן לדף התמיכה */
export default function SupportLink({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/support"
      className={`inline-flex items-center gap-2 rounded-full font-semibold text-terracotta-700 underline-offset-4 hover:underline ${className}`}
    >
      <HeartHandshake className="h-5 w-5 shrink-0" aria-hidden="true" />
      <Addr plural="צריכים לדבר עם מישהו עכשיו?">צריך/ה לדבר עם מישהו עכשיו?</Addr>
    </Link>
  );
}
