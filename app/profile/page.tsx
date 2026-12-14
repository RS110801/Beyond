import type { Metadata } from "next";
import ProfileView from "@/components/ProfileView";

export const metadata: Metadata = { title: "הפרופיל שלי" };

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-16 pt-28 md:px-8">
      <ProfileView />
    </div>
  );
}
