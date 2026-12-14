import Link from "next/link";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-sand-200 bg-sand-100">
      <div className="mx-auto grid grid-cols-1 max-w-7xl gap-10 px-5 py-14 md:grid-cols-4 md:px-8">
        <div className="md:col-span-2">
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
      </div>
      <div className="border-t border-sand-200 py-5 text-center text-sm text-ink-500">
        נבנה באהבה בישראל · © 2027 BEYOND
      </div>
    </footer>
  );
}
