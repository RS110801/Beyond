import type { Gender } from "./types";

/** בוחר את הצורה הנכונה לפי המגדר של האדם: byGender(person, "אוהב", "אוהבת") */
export function byGender(person: { gender: Gender }, male: string, female: string) {
  return person.gender === "f" ? female : male;
}
