import { expect, test } from "vite-plus/test";
import { Spring } from "./spring.ts";

const run = (fps: number, seconds: number) => {
  const spring = new Spring(8, 1, 0.3);
  spring.target = 1000;
  const values: number[] = [];
  for (let i = 0; i < fps * seconds; i++) {
    spring.step(1 / fps);
    values.push(spring.value);
  }
  return { spring, values };
};

test("it arrives without going past the target", () => {
  const { spring, values } = run(60, 2);
  expect(spring.value).toBe(1000);
  expect(Math.max(...values)).toBeLessThanOrEqual(1000);
});

test("it looks the same on a 60 Hz and a 120 Hz screen", () => {
  expect(run(60, 0.25).spring.value / run(120, 0.25).spring.value).toBeCloseTo(1, 1);
});

test("a new target keeps the speed, so the movement has no corner in it", () => {
  const { spring } = run(60, 0.1);
  const before = spring.velocity;
  spring.target = 2000;
  spring.step(1 / 240);
  expect(spring.velocity).toBeGreaterThan(before);
});
