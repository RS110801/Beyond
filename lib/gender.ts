import type { Gender } from "./types";

/**
 * בוחר את הצורה הנכונה לפי המגדר של האדם: byGender(person, "אוהב", "אוהבת").
 * מי שבחר/ה "לא משנה לי" (אין מגדר) – שתי הצורות: "אוהב/אוהבת".
 */
export function byGender(person: { gender: Gender | null }, male: string, female: string) {
  if (person.gender === "f") return female;
  if (person.gender === "m") return male;
  return `${male}/${female}`;
}
