import Link from "next/link";
import Logo from "./Logo";
import SupportLink from "./SupportLink";
import { CONTACT_EMAIL } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-sand-200 bg-sand-100 pb-20 md:pb-0">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-5 py-14 sm:grid-cols-3 md:px-8 lg:grid-cols-5">
        <div className="sm:col-span-3 lg:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-lg leading-relaxed text-ink-700">
            לצאת לחיות, בתנאים שלך. הקהילה של פצועי ופצועות צה&quot;ל, בגוף ובנפש: חוויות בקבוצות קטנות, במקומות
            שבאמת נגישים.
          </p>
        </div>
        <div>
          <h2 className="font-bold text-ink-900">לגלות</h2>
          <ul className="mt-3 space-y-2 text-ink-700">
            <li><Link className="hover:text-terracotta-600" href="/experiences">כל החוויות</Link></li>
            <li><Link className="hover:text-terracotta-600" href="/experiences?mood=live">לצאת לחיות</Link></li>
            <li><Link className="hover:text-terracotta-600" href="/experiences?mood=understand">מישהו שמבין</Link></li>
            <li><Link className="hover:text-terracotta-600" href="/experiences?mood=talk">רק לדבר</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="font-bold text-ink-900">הקהילה</h2>
          <ul className="mt-3 space-y-2 text-ink-700">
            <li><Link className="hover:text-terracotta-600" href="/host/new">לארח חוויה</Link></li>
            <li><Link className="hover:text-terracotta-600" href="/profile">הפרופיל שלי</Link></li>
            <li><Link className="hover:text-terracotta-600" href="/signup">הצטרפות</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="font-bold text-ink-900">מידע</h2>
          <ul className="mt-3 space-y-2 text-ink-700">
            <li><Link className="hover:text-terracotta-600" href="/privacy">פרטיות</Link></li>
            <li><Link className="hover:text-terracotta-600" href="/accessibility">הצהרת נגישות</Link></li>
            <li><Link className="hover:text-terracotta-600" href="/support">לדבר עם מישהו</Link></li>
            <li>
              <a className="hover:text-terracotta-600" href={`mailto:${CONTACT_EMAIL}`}>
                צור קשר
                <span className="sr-only"> (פותח מייל ל-{CONTACT_EMAIL})</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-sand-200 bg-white/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-5 py-4 text-center md:px-8">
          <SupportLink />
          <span className="text-ink-700">יש עם מי לדבר, בכל שלב.</span>
        </div>
      </div>
      <div className="border-t border-sand-200 py-5 text-center text-sm text-ink-500">
        נבנה באהבה בישראל · © 2027 BEYOND
      </div>
    </footer>
  );
}
