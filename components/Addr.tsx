"use client";

import { addr } from "@/lib/address";
import { useMyProfile } from "@/lib/my-profile";
import type { Address } from "@/lib/types";

/** מי שלא בחר/ה איך לפנות אליו ("לא משנה לי" או בלי בחירה) */
const noChoice = (a?: Address) => !a || a === "x";

/**
 * טקסט שפונה למשתמש/ת – מופיע בלשון שבחר/ה בפרופיל.
 * אפשר להשתמש בו גם בדפים של השרת: <Addr>את/ה אוהב/ת?</Addr>
 * עם plural – כשאין בחירה מוצג הנוסח ברבים במקום לוכסנים:
 * <Addr plural="ספרו">ספר/י</Addr>
 */
export default function Addr({ children, plural }: { children: string; plural?: string }) {
  const [me] = useMyProfile();
  return <>{plural !== undefined && noChoice(me.address) ? plural : addr(children, me.address)}</>;
}

/** hook לקומפוננטות של הדפדפן: const a = useAddr(); a("את/ה בפנים!") או a("ספר/י", "ספרו") */
export function useAddr() {
  const [me] = useMyProfile();
  return (text: string, plural?: string) =>
    plural !== undefined && noChoice(me.address) ? plural : addr(text, me.address);
}
