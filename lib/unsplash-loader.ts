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
  const url = new URL(src);
  url.searchParams.set("auto", "format");
  url.searchParams.set("fit", "crop");
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality || 75));
  return url.toString();
}
