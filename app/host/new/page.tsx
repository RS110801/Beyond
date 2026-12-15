import type { Metadata } from "next";
import Image from "next/image";
import { IMG } from "@/lib/data";
import CreateExperienceForm from "@/components/CreateExperienceForm";
import Addr from "@/components/Addr";

export const metadata: Metadata = { title: "לארח חוויה" };

export default function NewExperiencePage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pt-28 md:px-8">
      <div className="relative mb-8 aspect-[16/7] overflow-hidden rounded-[2rem] shadow-lg md:aspect-[16/5]">
        <Image
          src={IMG.hostTalk}
          alt="מארח עם פרוטזה ברגל מספר לקבוצה קטנה על מה שהוא אוהב"
          fill
          priority
          sizes="(min-width: 1280px) 1216px, 100vw"
          className="object-cover object-[50%_40%]"
        />
      </div>
      <p className="font-semibold text-terracotta-600">
        <Addr plural="ממשתתפים למארחים">ממשתתף/ת למארח/ת</Addr>
      </p>
      <h1 className="mt-1 text-4xl font-extrabold text-ink-900 md:text-5xl">בואו נבנה חוויה ביחד</h1>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-ink-700">
        <Addr plural="יש משהו שאתם אוהבים לעשות? טיול קבוע, מקום סודי לשקיעה, משחק שישי בבוקר? זה כל מה שצריך כדי לארח. אנחנו נעזור עם השאר.">
          יש משהו שאת/ה אוהב/ת לעשות? טיול קבוע, מקום סודי לשקיעה, משחק שישי בבוקר? זה כל מה שצריך כדי לארח.
          אנחנו נעזור עם השאר.
        </Addr>
      </p>
      <CreateExperienceForm />
    </div>
  );
}
