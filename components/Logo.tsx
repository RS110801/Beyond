import Link from "next/link";

export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="group inline-flex shrink-0 items-center gap-1.5 sm:gap-2" aria-label="BEYOND, לדף הבית">
      <svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="18" fill="#F26B3A" />
        <circle
          cx="32"
          cy="30"
          r="11"
          fill="#f7c873"
          className="origin-center transition-transform duration-500 group-hover:-translate-y-0.5"
        />
        <path d="M6 46c8-6 16-6 26 0s18 6 26 0v12H6z" fill="#FFF8F2" />
      </svg>
      <span
        dir="ltr"
        className={`hidden text-lg font-extrabold tracking-[0.06em] @min-[20.5rem]:inline sm:text-xl sm:tracking-[0.18em] ${light ? "text-white" : "text-ink-900"}`}
      >
        BEYOND
      </span>
    </Link>
  );
}
