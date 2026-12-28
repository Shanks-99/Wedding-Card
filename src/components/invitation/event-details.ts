// The wording and schedule of the barat invitation, in one place.
// Every pair is [English, Urdu].

export type Words = readonly [english: string, urdu: string];

export interface BaratDetails {
  groom: Words;
  groomFamilyName: Words;
  bride: Words;
  brideFull: Words;
  hosts: Words;
  invite: Words;
  weds: Words;
  brideParents: Words;
  /** Start of the countdown and the calendar entry. */
  departureIso: string;
  weekday: Words;
  day: Words;
  month: Words;
  yearAndTime: Words;
  fullDate: Words;
  /** Three stops shown along the road: [title, line below it]. */
  stops: readonly [readonly [Words, Words], readonly [Words, Words], readonly [Words, Words]];
  city: Words;
  /** Hall name and address. Leave empty until confirmed: the city is shown instead. */
  venueName: Words | null;
  /** Google Maps link of the hall. The Directions button appears once this is set. */
  mapsLink: string | null;
  /** Number that receives replies, digits only, e.g. "923001234567". Empty lets the guest pick a contact. */
  whatsapp: string;
  replyNote: Words;
  replies: { yes: Words; no: Words };
  closing: Words;
  family: Words;
  /** Shows the Urdu button. */
  showUrdu: boolean;
}

export const eventDetails: BaratDetails = {
  groom: ["Lt. Umar", "لیفٹیننٹ عمر"],
  groomFamilyName: ["Abdullah Samar", "عبداللہ ثمر"],
  bride: ["Dr. Zunaira", "ڈاکٹر زنیرہ"],
  brideFull: ["Dr. Zunaira Malik", "ڈاکٹر زنیرہ ملک"],
  hosts: ["Mr. and Mrs. Tariq Samar", "جناب و بیگم طارق ثمر"],
  invite: [
    "warmly invite you to grace the wedding ceremony of their beloved son",
    "اپنے پیارے صاحبزادے کی تقریبِ شادی میں آپ کو مدعو کرتے ہیں",
  ],
  weds: ["weds", "ہمراہ"],
  brideParents: ["daughter of Mr. Kashif Malik", "دختر جناب کاشف ملک"],

  departureIso: "2027-01-08T10:00:00+05:00",
  weekday: ["Friday", "جمعہ"],
  day: ["8", "۸"],
  month: ["January", "جنوری"],
  yearAndTime: ["2027, at 10:00 AM", "۲۰۲۷، صبح ۱۰ بجے"],
  fullDate: ["Friday, 8 January 2027", "جمعہ، ۸ جنوری ۲۰۲۷"],

  stops: [
    [
      ["Barat departs", "بارات کی روانگی"],
      ["Abbottabad, 10:00 AM", "ایبٹ آباد، صبح ۱۰ بجے"],
    ],
    [
      ["On the road", "سفر"],
      ["towards Rawalpindi", "راولپنڈی کی جانب"],
    ],
    [
      ["The wedding", "تقریبِ شادی"],
      ["in Rawalpindi", "راولپنڈی میں"],
    ],
  ],

  city: ["Rawalpindi", "راولپنڈی"],
  venueName: null,
  mapsLink: null,
  whatsapp: "923181832501",
  replyNote: ["Please send your reply on WhatsApp.", "براہِ کرم واٹس ایپ پر جواب دیں۔"],
  replies: {
    yes: [
      "Assalam o alaikum! We are coming to the barat of Lt. Umar and Dr. Zunaira on Friday, 8 January. InshaAllah see you there.",
      "السلام علیکم! ہم ان شاء اللہ جمعہ ۸ جنوری کو لیفٹیننٹ عمر اور ڈاکٹر زنیرہ کی بارات میں شریک ہوں گے۔",
    ],
    no: [
      "Assalam o alaikum! Sorry, we cannot come to the barat of Lt. Umar and Dr. Zunaira. Our duas are with them.",
      "السلام علیکم! معذرت، ہم لیفٹیننٹ عمر اور ڈاکٹر زنیرہ کی بارات میں شریک نہیں ہو سکیں گے۔ ہماری دعائیں ان کے ساتھ ہیں۔",
    ],
  },
  closing: [
    "Your presence and your duas will complete our joy.",
    "آپ کی تشریف آوری اور دعائیں ہماری خوشی مکمل کریں گی۔",
  ],
  family: ["The Samar family", "خاندانِ ثمر"],
  showUrdu: true,
};
