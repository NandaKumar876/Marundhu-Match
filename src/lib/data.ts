import { uuid } from "./room";
import Dexie, { type Table } from "dexie";
export type Pack = {
  id: string;
  name: string;
  shape: string;
  quantity: number;
  time: string;
  days: number;
  reviewed?: boolean;
  source?: string;
  missing?: string[];
  reviewRequired?: boolean;
};
export type Event = {
  id: string;
  task: string;
  correct: boolean;
  attempt: number;
  at: number;
  revision?: number;
};
export type Plan = {
  id: string;
  packs: Pack[];
  approved: boolean;
  events: Event[];
  started: number;
  expires: number;
  simulated: string;
  audioVersion?: string;
  room?: boolean;
  sessionId?: string;
  revision?: number;
};
class Store extends Dexie {
  pending!: Table<{ id: string; sessionId: string; event: Event }, string>;
  state!: Table<{ id: string; plan: Plan }, string>;
  audio!: Table<{ id: string; blob: Blob }, string>;
  constructor() {
    super("marundhu");
    this.version(1).stores({ state: "id", audio: "id" });
    this.version(2).stores({ state: "id", audio: "id", pending: "id" });
  }
}
export const db = new Store();
export function sample(second = false): Plan {
  return {
    id: uuid(),
    approved: false,
    events: [],
    started: Date.now(),
    expires: Date.now() + 86400000,
    simulated: "device",
    packs: [
      {
        id: uuid(),
        name: "Demo Alpha",
        shape: "circle",
        quantity: second ? 2 : 1,
        time: second ? "afternoon" : "morning",
        days: 3,
      },
      {
        id: uuid(),
        name: "Demo Beta",
        shape: "triangle",
        quantity: second ? 1 : 2,
        time: second ? "morning" : "night",
        days: 3,
      },
    ],
  };
}
export { prompts } from "./prompts";
import { prompts } from "./prompts";

let active: HTMLAudioElement | undefined;
let finish: (() => void) | undefined;
let sequence = 0;
export function cancelAudio() {
  sequence++;
  active?.pause();
  finish?.();
  finish = undefined;
  window.speechSynthesis?.cancel();
}
function playUntilDone(start: (end: () => void) => void) {
  return new Promise<void>((resolve) => {
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      finish = undefined;
      resolve();
    };
    const timer = setTimeout(() => {
      active?.pause();
      window.speechSynthesis?.cancel();
      end();
    }, 24000);
    finish = end;
    start(end);
  });
}
export async function speak(key: string) {
  return narrate([key]);
}
export async function narrate(
  keys: string[],
  highlight?: (index: number) => void,
) {
  cancelAudio();
  const turn = sequence;
  for (const [index, key] of keys.entries()) {
    if (turn !== sequence) return;
    highlight?.(index);
    await playPrompt(key, turn);
  }
}
async function playPrompt(key: string, turn: number) {
  const cached = await db.audio.get(key).catch(() => undefined);
  if (turn !== sequence) return;
  if (cached) {
    const url = URL.createObjectURL(cached.blob);
    const player = (active ??= new Audio());
    let failed = false;
    await playUntilDone((done) => {
      player.onended = done;
      player.onerror = () => {
        failed = true;
        done();
      };
      player.src = url;
      player.play().catch(() => {
        failed = true;
        done();
      });
    });
    URL.revokeObjectURL(url);
    if (!failed || turn !== sequence) return;
  }
  const voice = window.speechSynthesis
    ?.getVoices()
    .find((v) => v.lang.startsWith("ta"));
  if (voice && prompts[key])
    await playUntilDone((done) => {
      const u = new SpeechSynthesisUtterance(prompts[key]);
      u.voice = voice;
      u.lang = "ta-IN";
      u.onend = done;
      u.onerror = done;
      speechSynthesis.speak(u);
    });
}
