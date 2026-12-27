import type { Metadata } from "next";
import RemoteExperience from "@/components/RemoteExperience";
import LiveSampleExperience from "@/components/LiveSampleExperience";
import { experiences, getExperience } from "@/lib/data";

export function generateStaticParams() {
  return experiences.map((e) => ({ id: e.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const e = getExperience(id);
  return { title: e?.title ?? "חוויה" };
}

export default async function ExperiencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = getExperience(id);
  // חוויה שנוצרה באתר: נטענת מ-Supabase בדפדפן
  if (!e) return <RemoteExperience id={id} />;
  return <LiveSampleExperience e={e} />;
}
