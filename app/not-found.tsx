import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 pb-10 pt-40 text-center">
      <p className="text-7xl" aria-hidden="true">🏜️</p>
      <h1 className="mt-4 text-3xl font-extrabold text-ink-900">הלכנו לאיבוד במדבר</h1>
      <p className="mt-2 text-lg text-ink-700">הדף הזה לא קיים. אבל יש המון חוויות שכן.</p>
      <Link
        href="/experiences"
        className="mt-6 inline-block rounded-full bg-terracotta-500 px-7 py-3.5 text-lg font-bold text-white hover:bg-terracotta-600"
      >
        לכל החוויות
      </Link>
    </div>
  );
}
