import type { Metadata } from "next";
import Verification from "@/components/Verification";

export const metadata: Metadata = { title: "אימות" };

export default function VerifyPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-16 pt-28 md:px-8">
      <Verification />
    </div>
  );
}
