import type { Metadata } from "next";
import Onboarding from "@/components/Onboarding";

export const metadata: Metadata = { title: "נעים להכיר" };

export default function WelcomePage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-16 pt-28 md:px-8">
      <Onboarding />
    </div>
  );
}
