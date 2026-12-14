"use client";

import { addr } from "@/lib/address";
import { useMyProfile } from "@/lib/my-profile";

/**
 * טקסט שפונה למשתמש/ת – מופיע בלשון שבחר/ה בפרופיל.
 * אפשר להשתמש בו גם בדפים של השרת: <Addr>את/ה אוהב/ת?</Addr>
 */
export default function Addr({ children }: { children: string }) {
  const [me] = useMyProfile();
  return <>{addr(children, me.address)}</>;
}

/** hook לקומפוננטות של הדפדפן: const a = useAddr(); a("את/ה בפנים!") */
export function useAddr() {
  const [me] = useMyProfile();
  return (text: string) => addr(text, me.address);
}
