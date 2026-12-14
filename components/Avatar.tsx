/* eslint-disable @next/next/no-img-element */

const COLORS = [
  "bg-terracotta-100 text-terracotta-700",
  "bg-terracotta-600 text-white",
  "bg-sunset-300 text-ink-900",
  "bg-sand-200 text-ink-900",
  "bg-terracotta-700 text-white",
  "bg-sunset-100 text-terracotta-700",
];

const SIZES = {
  sm: "h-9 w-9 text-base",
  md: "h-12 w-12 text-xl",
  lg: "h-20 w-20 text-3xl",
  xl: "h-28 w-28 text-5xl",
};

/** תמונת פרופיל, ואם אין – עיגול צבעוני עם האות הראשונה של השם */
export default function Avatar({
  name,
  src,
  size = "md",
  className = "",
}: {
  name: string;
  src?: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const color = COLORS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORS.length];
  if (src) {
    return (
      <img
        src={src}
        alt={`תמונת הפרופיל של ${name}`}
        className={`shrink-0 rounded-full object-cover ${SIZES[size]} ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full font-extrabold ${color} ${SIZES[size]} ${className}`}
    >
      {name.trim()[0] ?? "?"}
    </span>
  );
}
