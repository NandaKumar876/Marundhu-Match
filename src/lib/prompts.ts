export const prompts: Record<string, string> = {
  welcome: "வணக்கம்! உங்கள் மருந்து வழிமுறைகளைப் பார்ப்போம்.",
  scan: "மாத்திரை அட்டையை கேமராவில் காட்டுங்கள்.",
  morning: "காலைக்கான மாத்திரை அட்டை எது?",
  night: "இரவுக்கான மாத்திரை அட்டை எது?",
  afternoon: "மதியத்திற்கான மாத்திரை அட்டை எது?",
  quantity: "எத்தனை மாத்திரைகள்? சரியான படத்தைத் தொடுங்கள்.",
  time: "இந்த மாத்திரை எந்த நேரத்திற்கானது?",
  correct: "சரியாகத் தேர்வு செய்துள்ளீர்கள்.",
  retry: "மீண்டும் ஒரு முறை முயற்சி செய்யலாம்.",
  help: "தயவுசெய்து மருந்தாளரிடம் உதவி கேளுங்கள்.",
  complete: "பயிற்சியை முடித்துவிட்டீர்கள். நன்றி.",
};
type Schedule = {
  name: string;
  shape: string;
  quantity: number;
  time: string;
  days: number;
};
const names = { "Demo Alpha": "டெமோ ஆல்ஃபா", "Demo Beta": "டெமோ பீட்டா" };
const marks = { circle: "ஆரஞ்சு நிற வட்டம்", triangle: "நீல நிற முக்கோணம்" };
const slots = { morning: "காலையில்", afternoon: "மதியம்", night: "இரவில்" };
const tablets = [
  "ஒரு முழு மாத்திரை",
  "இரண்டு முழு மாத்திரைகள்",
  "மூன்று முழு மாத்திரைகள்",
];
const durations = [
  "ஒரு நாளுக்கு",
  "இரண்டு நாட்களுக்கு",
  "மூன்று நாட்களுக்கு",
  "நான்கு நாட்களுக்கு",
  "ஐந்து நாட்களுக்கு",
  "ஆறு நாட்களுக்கு",
  "ஏழு நாட்களுக்கு",
];

// Every spoken field is part of the cache key.
export function learningKey(p: Schedule) {
  return [
    "schedule2",
    p.name.replace(" ", ""),
    p.shape,
    p.quantity,
    p.time,
    p.days,
  ].join("_");
}
for (const [name, medicine] of Object.entries(names))
  for (const [shape, mark] of Object.entries(marks))
    for (const [time, slot] of Object.entries(slots))
      tablets.forEach((dose, i) =>
        durations.forEach((duration, j) => {
          const key = learningKey({
            name,
            shape,
            time,
            quantity: i + 1,
            days: j + 1,
          });
          prompts[key] =
            "பயிற்சி அட்டை. " +
            medicine +
            ". " +
            mark +
            " உள்ள அட்டை. " +
            duration +
            ", தினமும் " +
            slot +
            " " +
            dose +
            ".";
        }),
      );
export function requiredPrompts(packs: Schedule[]) {
  return [
    ...new Set([
      ...packs.map(learningKey),
      "welcome",
      "scan",
      "quantity",
      "time",
      "correct",
      "retry",
      "help",
      "complete",
      ...packs.map((p) => p.time),
    ]),
  ];
}
