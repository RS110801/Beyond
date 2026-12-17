// מבקש מ-Unsplash את התמונה בגודל שהדפדפן צריך – כך האתר נטען מהר גם בטלפון
export default function unsplashLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}) {
  // תמונות שלנו (מתיקיית public) – כבר דחוסות, מגישים כמו שהן
  if (src.startsWith("/")) return `${src}?w=${width}`;
  // תצוגה מקדימה של קובץ מהמחשב – כמו שהוא
  if (src.startsWith("blob:") || src.startsWith("data:")) return src;
  const url0 = new URL(src);
  // תמונות שמארחים העלו ל-Supabase – כבר מוקטנות בהעלאה, מגישים כמו שהן
  if (url0.hostname.endsWith(".supabase.co")) return src;
  const url = new URL(src);
  url.searchParams.set("auto", "format");
  url.searchParams.set("fit", "crop");
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality || 75));
  return url.toString();
}
