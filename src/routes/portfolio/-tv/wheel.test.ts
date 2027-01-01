import { expect, test } from "vite-plus/test";
import { WheelSteps } from "./wheel.ts";

/** Counts the steps for events that come every 16 ms, from `start`. */
const swipe = (wheel: WheelSteps, deltas: number[], start = 0, every = 16) =>
  deltas.reduce((sum, delta, i) => sum + wheel.add(delta, start + i * every), 0);

const rise = [1, 3, 8, 18, 32, 45, 52];
/** What a Mac trackpad sends after the fingers leave it. */
const coast = (from: number, n = 60) => Array.from({ length: n }, (_, i) => from * 0.94 ** i);

test("one swipe is one step, however long it coasts", () => {
  expect(swipe(new WheelSteps(), [...rise, ...coast(52)])).toBe(1);
  expect(swipe(new WheelSteps(), [...rise, ...coast(200, 90)])).toBe(1);
});

test("a stutter in the middle of a swipe doesn't make it two", () => {
  const wheel = new WheelSteps();
  const all = [...rise, ...coast(52)];
  expect(swipe(wheel, all.slice(0, 20))).toBe(1);
  expect(swipe(wheel, all.slice(20), 20 * 16 + 200)).toBe(0);
});

test("a small, slow swipe still counts", () => {
  expect(swipe(new WheelSteps(), [2, 4, 6, 6, 6, 5, 4, 3, 2, 1])).toBe(1);
});

test("resting fingers don't count", () => {
  expect(swipe(new WheelSteps(), [1, 1, 2, 1])).toBe(0);
});

test("a second swipe counts while the first one still coasts", () => {
  const wheel = new WheelSteps();
  expect(swipe(wheel, [...rise, ...coast(52, 25)])).toBe(1);
  expect(swipe(wheel, [...rise, ...coast(52)], 32 * 16)).toBe(1);
});

test("swiping back steps back", () => {
  const wheel = new WheelSteps();
  swipe(wheel, [...rise, ...coast(52)]);
  expect(
    swipe(
      wheel,
      [...rise, ...coast(52)].map((d) => -d),
      2000,
    ),
  ).toBe(-1);
});

test("each notch of a mouse wheel is a step", () => {
  expect(swipe(new WheelSteps(), [120, 120, 120], 0, 300)).toBe(3);
  expect(swipe(new WheelSteps(), [-100, -100], 0, 500)).toBe(-2);
});
