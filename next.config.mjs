/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // התמונות מגיעות מ-Unsplash, שכבר יודע להקטין אותן לגודל המתאים
    loader: "custom",
    loaderFile: "./lib/unsplash-loader.ts",
  },
  eslint: {
    // לא התקנו כלי בדיקת סגנון, אז לא מריצים אותו בבנייה
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
