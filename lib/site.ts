// פרטי קשר וקווי תמיכה. לבדוק מול המקור הרשמי לפני כל עדכון.

export interface SupportLine {
  name: string;
  /** מי מפעיל ולמי זה מיועד */
  about: string;
  /** המספר כפי שמוצג */
  phone: string;
  /** המספר לחיוג (tel:) */
  dial: string;
  /** הערות קצרות: זמינות, למי עוד */
  notes: string[];
}

export const SUPPORT_LINES: SupportLine[] = [
  {
    name: "נפש אחת",
    about: "קו התמיכה של אגף השיקום במשרד הביטחון",
    phone: "*8944",
    dial: "*8944",
    notes: ["זמין 24/7", "גם לבני ובנות משפחה"],
  },
  {
    name: "נט\"ל",
    about: "קו סיוע לנפגעי טראומה על רקע לאומי",
    phone: "1-800-363-363",
    dial: "1800363363",
    notes: ["זמין 24/7", "אפשר גם בעילום שם"],
  },
  {
    name: "ער\"ן",
    about: "עזרה ראשונה נפשית",
    phone: "1201",
    dial: "1201",
    notes: ["זמין 24/7"],
  },
];

/** מייל לפניות: פרטיות, נגישות, צור קשר */
export const CONTACT_EMAIL = "beyond.team.il@gmail.com";

/** האחראי/ת על הנגישות באתר */
export const ACCESSIBILITY_CONTACT_NAME = "צוות BEYOND";
