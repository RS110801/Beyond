import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  EyeOff,
  HeartHandshake,
  Quote,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import ExperienceCard from "@/components/ExperienceCard";
import AiSearch from "@/components/AiSearch";
import Addr from "@/components/Addr";
import { IMG, experiences, getHost } from "@/lib/data";
import { MOODS } from "@/lib/labels";
import type { Mood } from "@/lib/types";

export default function HomePage() {
  const upcoming = [...experiences].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
  const amit = getHost("amit");

  return (
    <>
      {/* ============ HERO ============ */}
      <section className="relative isolate flex min-h-[92vh] items-end overflow-hidden">
        <Image
          src={IMG.ramonFriends}
          alt="חברים מתחבקים מול השקיעה על שפת מכתש רמון, אחד מהם בכיסא גלגלים"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-[50%_40%]"
        />
        {/* שכבה כהה ושקופה מאחורי הטקסט, כדי שהכתום והלבן יהיו קריאים */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#2A1F1A]/90 via-[#2A1F1A]/50 to-[#2A1F1A]/10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-l from-[#2A1F1A]/55 via-[#2A1F1A]/10 to-transparent" />

        <div className="mx-auto w-full max-w-7xl px-5 pb-14 pt-32 md:px-8 md:pb-20">
          <p className="animate-fade-up inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 font-medium text-white backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-sunset-300" aria-hidden="true" />
            מהגולן ועד אילת · קבוצות קטנות
          </p>
          <h1 className="animate-fade-up mt-5 max-w-3xl text-5xl font-extrabold leading-[1.05] text-white [animation-delay:80ms] md:text-7xl">
            לצאת לחיות,
            <br />
            <span className="text-terracotta-500 [text-shadow:0_2px_18px_rgba(42,31,26,0.55)]">בתנאים שלך.</span>
          </h1>
          <p className="animate-fade-up mt-5 max-w-xl text-xl leading-relaxed text-white/90 [animation-delay:160ms] md:text-2xl">
            טיולים, צילום, הופעות וספורט בקבוצות קטנות, במקומות שבאמת נגישים. לפצועי ופצועות צה&quot;ל, בגוף ובנפש.
          </p>

          {/* ---------- מה בא לך היום? ---------- */}
          <div className="animate-fade-up mt-10 [animation-delay:240ms]">
            <h2 className="text-2xl font-bold text-white">מה בא לך היום?</h2>
            <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
              {(Object.keys(MOODS) as Mood[]).map((m) => {
                const mood = MOODS[m];
                return (
                  <li key={m}>
                    <Link
                      href={`/experiences?mood=${m}`}
                      className="group flex items-center gap-4 rounded-3xl bg-white/95 p-3 pe-5 shadow-lg backdrop-blur transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-2xl"
                    >
                      <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl">
                        <Image
                          src={mood.image}
                          alt={mood.imageAlt}
                          fill
                          sizes="80px"
                          className="object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-lg font-bold text-ink-900">
                          <mood.icon className="h-5 w-5 text-terracotta-500" aria-hidden="true" />
                          {mood.label}
                        </span>
                        <span className="mt-0.5 block text-sm leading-snug text-ink-700">
                          {mood.description}
                        </span>
                      </span>
                      <ArrowLeft
                        className="h-5 w-5 shrink-0 text-ink-500 transition-transform group-hover:-translate-x-1 group-hover:text-terracotta-500"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* ============ ספרו מה בא לכם (AI) ============ */}
      <div className="bg-white pt-14 md:pt-16">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <AiSearch />
        </div>
      </div>

      {/* ============ מה זה BEYOND? ============ */}
      <section className="bg-white py-20 md:py-24" aria-labelledby="about-title">
        <div className="mx-auto max-w-4xl px-5 md:px-8">
        <span className="block h-1.5 w-14 rounded-full bg-terracotta-500" aria-hidden="true" />
        <h2 id="about-title" className="mt-5 text-3xl font-extrabold text-ink-900 md:text-4xl">
          מה זה BEYOND?
        </h2>
        <div className="mt-6 space-y-6 text-xl leading-relaxed text-ink-700 md:text-2xl md:leading-relaxed">
          <p>
            <Addr>
              BEYOND נולד מתוך הבנה פשוטה: אחרי פציעה, לא תמיד רוצים שהיא תהיה כל הסיפור. לפעמים רוצים מישהו שמבין,
              ולפעמים פשוט לצאת לחיות.
            </Addr>
          </p>
          <p>
            BEYOND הוא הקהילה של{" "}
            <strong className="font-bold text-ink-900">פצועי ופצועות צה&quot;ל, בגוף ובנפש</strong>.{" "}
            <Addr>
              כאן כולם בבית: חוויות משותפות בקבוצות קטנות, בכל הארץ, במקומות שבאמת נגישים. ואפשר תמיד להביא איתך
              מישהו קרוב.
            </Addr>
          </p>
        </div>
        </div>
      </section>

      {/* ============ קורה בקרוב ============ */}
      <section className="bg-sand-100 py-20 md:py-24" aria-labelledby="upcoming-title">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 id="upcoming-title" className="text-3xl font-extrabold text-ink-900 md:text-4xl">
              קורה בקרוב
            </h2>
            <p className="mt-2 text-lg text-ink-700">קבוצות קטנות של עד 6 משתתפים. נשארו עוד מקומות.</p>
          </div>
          <Link
            href="/experiences"
            className="hidden shrink-0 items-center gap-1.5 rounded-full px-4 py-2 font-semibold text-terracotta-600 hover:bg-terracotta-50 sm:inline-flex"
          >
            לכל החוויות
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <ul className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:grid-cols-4">
          {upcoming.map((e, i) => (
            <li key={e.id} className="w-[78%] shrink-0 snap-start sm:w-[45%] md:w-auto">
              <ExperienceCard experience={e} priority={i < 2} />
            </li>
          ))}
        </ul>
        <Link
          href="/experiences"
          className="mt-4 flex items-center justify-center gap-1.5 rounded-full border-2 border-ink-900 py-3 font-semibold sm:hidden"
        >
          לכל החוויות
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
        </div>
      </section>

      {/* ============ איך זה עובד ============ */}
      <section className="bg-white py-20 md:py-24" aria-labelledby="how-title">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-xl lg:aspect-[5/6]">
            <Image
              src={IMG.familyHike}
              alt="משפחות מטיילות יחד בשביל ירוק בגליל"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div>
            <h2 id="how-title" className="text-3xl font-extrabold text-ink-900 md:text-4xl">
              פשוט לצאת. בלי להסביר כלום.
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-ink-700">
              אנחנו לא אפליקציית היכרויות. החוויה במרכז, לא הפרצופים. בוחרים מה בא לכם, ואנחנו דואגים לכל השאר.
            </p>
            <ol className="mt-8 space-y-6">
              {[
                {
                  t: "בוחרים מצב רוח",
                  d: "לצאת לחיות, מישהו שמבין, או רק לדבר. אנחנו מראים רק חוויות שמתאימות לרגע.",
                },
                {
                  t: "מסמנים מה עוזר לכם",
                  d: "מקום שקט? חניה קרובה? כיסא גלגלים? כל מקום מגיע עם כרטיס נגישות שהקהילה בדקה.",
                },
                {
                  t: "מצטרפים, אפשר עם פלוס אחד",
                  d: "קבוצה קטנה, מארח שמכיר את המקום, ואפשר להביא איתך חבר או בן משפחה כפלוס אחד.",
                },
              ].map((s, i) => (
                <li key={s.t} className="flex gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-terracotta-100 text-xl font-extrabold text-terracotta-700">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-xl font-bold text-ink-900">{s.t}</h3>
                    <p className="mt-1 text-lg leading-relaxed text-ink-700">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
        </div>
      </section>

      {/* ============ נגישות שהקהילה בדקה ============ */}
      <section className="bg-sand-100 py-20 md:py-24" aria-labelledby="verified-title">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-ink-900">
          <Image
            src={IMG.ramonCanyon}
            alt=""
            aria-hidden="true"
            fill
            sizes="100vw"
            className="-z-10 object-cover opacity-45"
          />
          <div className="grid grid-cols-1 items-center gap-10 p-8 md:p-14 lg:grid-cols-2">
            <div>
              <h2 id="verified-title" className="text-3xl font-extrabold text-white md:text-4xl">
                &quot;נגיש&quot; זה לא רק שלט.
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-white/90">
                לכל מקום יש כרטיס נגישות שאנשים מהקהילה מאמתים אחרי שהיו שם. מה באמת נגיש, מה רק חלקית, ומה כדאי לדעת לפני שיוצאים.
              </p>
              <Link
                href="/experiences/sunset-ramon#a11y-title"
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-ink-900 transition hover:bg-sand-100"
              >
                לראות כרטיס נגישות לדוגמה
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="rounded-3xl bg-white/95 p-6 shadow-2xl backdrop-blur" aria-hidden="true">
              <p className="text-lg font-bold text-ink-900">טיילת שפת המכתש, מצפה רמון</p>
              <p className="mt-1 text-sm text-ink-500">32 אנשים אימתו · ★ 4.5</p>
              <ul className="mt-4 space-y-2.5">
                {["נגיש לכיסא גלגלים", "שירותים נגישים", "חניה קרובה", "מקום שקט"].map((t) => (
                  <li key={t} className="flex items-center justify-between">
                    <span className="text-ink-900">{t}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-100 px-2.5 py-0.5 text-sm font-semibold text-terracotta-700">
                      <Check className="h-3.5 w-3.5" /> כן
                    </span>
                  </li>
                ))}
                <li className="flex items-center justify-between">
                  <span className="text-ink-900">צל ומחסה</span>
                  <span className="rounded-full bg-sunset-100 px-2.5 py-0.5 text-sm font-semibold text-terracotta-700">
                    חלקית
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* ============ ממטופל למארח ============ */}
      <section className="bg-white py-20 md:py-24" aria-labelledby="host-title">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-[2rem] bg-sand-100 lg:grid-cols-2">
          <div className="relative aspect-[4/3] w-full lg:h-full lg:min-h-[420px]">
            <Image
              src={IMG.hostTalk}
              alt="מארח עם פרוטזה ברגל מספר לקבוצה קטנה על מה שהוא אוהב"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="px-8 pb-10 lg:py-12 lg:ps-0 lg:pe-12">
            <p className="font-semibold text-terracotta-600">
              ממשתתפים למארחים
            </p>
            <h2 id="host-title" className="mt-1 text-3xl font-extrabold text-ink-900 md:text-4xl">
              יש משהו שאוהבים במיוחד? אפשר להוביל את זה.
            </h2>
            <blockquote className="mt-5 flex gap-3 text-xl leading-relaxed text-ink-700">
              <Quote className="mt-1 h-6 w-6 shrink-0 -scale-x-100 text-sunset-400" aria-hidden="true" />
              <p>
                הגעתי ל-BEYOND כמשתתף בסדנת צילום. היום אני מארח שתיים בחודש, וזה החלק הכי טוב בשבוע שלי.
                <span className="mt-2 block text-base font-semibold text-ink-900">
                  {amit.name}, מארח סיורי צילום
                </span>
              </p>
            </blockquote>
            <Link
              href="/host/new"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-6 py-3 text-lg font-bold text-white shadow-sm transition hover:bg-terracotta-600"
            >
              ליצור חוויה משלי
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
        </div>
      </section>

      {/* ============ בטיחות ופרטיות ============ */}
      <section className="bg-sand-100 py-20 md:py-24" aria-labelledby="safety-title">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
        <h2 id="safety-title" className="text-center text-3xl font-extrabold text-ink-900 md:text-4xl">
          בטוח, נעים, ובקצב שלך
        </h2>
        <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Users, t: "מפגש ראשון בקבוצה", d: "תמיד. אף פעם לא אחד על אחד בפעם הראשונה." },
            {
              icon: BadgeCheck,
              t: "משתמשים מאומתים",
              d: "התג ליד השם אומר שאימתנו שמדובר בפצוע או בפצועה של צה\"ל, בגוף או בנפש. ככה יודעים שכולם כאן מאותה קהילה.",
            },
            { icon: EyeOff, t: "הסיפור שלך, שלך", d: "ההחלטה מי יודע מה קרה היא רק שלך. אפשר גם אף אחד." },
            {
              icon: UserPlus,
              t: "פלוס אחד",
              d: "בני משפחה וחברים מגיעים רק כפלוס אחד של מי שרשום ב-BEYOND. אפשר להביא איתך חבר, בן משפחה או מלווה.",
            },
          ].map(({ icon: Icon, t, d }) => (
            <li key={t} className="rounded-3xl border border-sand-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-terracotta-100 text-terracotta-700">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-ink-900">{t}</h3>
              <p className="mt-1.5 leading-relaxed text-ink-700">
                <Addr>{d}</Addr>
              </p>
            </li>
          ))}
        </ul>
        </div>
      </section>

      {/* ============ קריאה לפעולה ============ */}
      <section className="bg-white py-20 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-terracotta-600 px-8 py-16 text-center md:py-24">
          <HeartHandshake className="mx-auto h-12 w-12 text-terracotta-100" aria-hidden="true" />
          <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-extrabold text-white md:text-5xl">
            הדרך מחכה. וגם אנחנו.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-lg text-white/90">
            הרשמה לוקחת דקה. אפשר לדלג על כל מה שלא בא לך לספר.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/signup"
              className="rounded-full bg-white px-7 py-3.5 text-lg font-bold text-terracotta-600 shadow-lg transition hover:scale-[1.03] hover:bg-terracotta-50"
            >
              בואו נתחיל
            </Link>
            <Link
              href="/experiences"
              className="inline-flex items-center gap-2 rounded-full border-2 border-white px-7 py-3.5 text-lg font-semibold text-white transition hover:bg-white/10"
            >
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              קודם רק להציץ
            </Link>
          </div>
        </div>
        </div>
      </section>
    </>
  );
}
