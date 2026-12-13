import Link from "next/link";

export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-2" aria-label="BEYOND, לדף הבית">
      <svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="18" fill="#b4532f" />
        <circle
          cx="32"
          cy="30"
          r="11"
          fill="#f7c873"
          className="origin-center transition-transform duration-500 group-hover:-translate-y-0.5"
        />
        <path d="M6 46c8-6 16-6 26 0s18 6 26 0v12H6z" fill="#f5ede0" />
      </svg>
      <span
        dir="ltr"
        className={`text-xl font-extrabold tracking-[0.18em] ${light ? "text-white" : "text-ink-900"}`}
      >
        BEYOND
      </span>
    </Link>
  );
}
