/** The TV's sounds. To change one, replace its file in `public/assets/tv`. */
const FILES = {
  /** The next item turns on. */
  move: "nav_move.m4a",
  /** There is nothing further that way. */
  edge: "nav_edge.wav",
  /** An app opens. */
  open: "nav_push.m4a",
  /** An app goes back into its icon. */
  close: "nav_pop.m4a",
  /** The mouse button or Enter goes down. */
  press: "press.wav",
  menu: "menu.wav",
  /** Something worked, like copying a link. */
  done: "done.wav",
  /** Something didn't work. */
  error: "error.m4a",
  /** The TV starts. */
  enter: "enter.wav",
};

export type Sound = keyof typeof FILES;

const KEY = "tv.muted";
/** So many of the same sound can play at once. */
const VOICES = 3;
/** A fast swipe passes many items, and a tick for each one is a buzz. */
const MOVE_MS = 35;

const voices = new Map<Sound, { players: HTMLAudioElement[]; next: number }>();
let lastMove = 0;

function load(sound: Sound) {
  let voice = voices.get(sound);
  if (!voice) {
    const players = Array.from({ length: VOICES }, () => {
      const audio = new Audio(`/assets/tv/${FILES[sound]}`);
      audio.preload = "auto";
      return audio;
    });
    voice = { players, next: 0 };
    voices.set(sound, voice);
  }
  return voice;
}

/** Gets the files early, so that the first sound isn't late. */
export function loadSounds() {
  if (isMuted()) return;
  for (const sound of Object.keys(FILES) as Sound[]) load(sound);
}

export function isMuted() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setMuted(muted: boolean) {
  try {
    localStorage.setItem(KEY, muted ? "1" : "0");
  } catch {
    /* Storage is off, so it stays as it was. */
  }
}

/** Does nothing until the first click or key, because browsers don't allow sound before that. */
export function play(sound: Sound) {
  if (isMuted() || navigator.userActivation?.hasBeenActive === false) return;
  const now = performance.now();
  if (sound === "move") {
    if (now - lastMove < MOVE_MS) return;
    lastMove = now;
  }
  const voice = load(sound);
  const audio = voice.players[voice.next];
  voice.next = (voice.next + 1) % VOICES;
  audio.currentTime = 0;
  audio.play().catch(() => {
    /* The browser said no, and the TV works without it. */
  });
}
