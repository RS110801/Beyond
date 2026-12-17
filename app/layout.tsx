import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileNav from "@/components/MobileNav";
import AttendanceBar from "@/components/AttendanceBar";

const heebo = Heebo({
  subsets: ["hebrew", "latin"],
  variable: "--font-heebo",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BEYOND | לצאת לחיות, בתנאים שלך",
    template: "%s | BEYOND",
  },
  description:
    "הקהילה של פצועי ופצועות צה\"ל, בגוף ובנפש. חוויות משותפות בקבוצות קטנות, במקומות שבאמת נגישים, מהגולן ועד אילת.",
};

export const viewport: Viewport = {
  themeColor: "#F26B3A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" className={heebo.variable}>
      <body className="min-h-screen font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-[100] focus:rounded-full focus:bg-ink-900 focus:px-5 focus:py-3 focus:text-white"
        >
          דילוג לתוכן הראשי
        </a>
        <Header />
        <AttendanceBar />
        <main id="main" className="pb-24 md:pb-0">
          {children}
        </main>
        <Footer />
        <MobileNav />
      </body>
    </html>
  );
}
