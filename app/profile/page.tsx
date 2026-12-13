import type { Metadata } from "next";
import ProfileEditor from "@/components/ProfileEditor";

export const metadata: Metadata = { title: "הפרופיל שלי" };

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pt-28 md:px-8">
      <ProfileEditor />
    </div>
  );
}
