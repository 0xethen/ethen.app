/**
 * Turns a wheel or a trackpad into steps, so that one swipe goes one row.
 *
 * A trackpad keeps sending events after the fingers leave it, each one smaller than the last. Those
 * must not count as another swipe, but a new push in the middle of them must.
 */
export class WheelSteps {
  private sum = 0;
  private average = 0;
  private previous = 0;
  private lastEvent = -Infinity;
  private lastStep = -Infinity;

  constructor(
    /** How far a swipe goes, in pixels, before it counts. */
    private threshold = 24,
    /** The shortest time between two steps, in ms. */
    private pause = 200,
    /** With no event for this long, the next one starts a new swipe. */
    private gap = 110,
  ) {}

  /** Says which way to step for this event: 1, -1, or 0 for not at all. */
  add(delta: number, time: number): -1 | 0 | 1 {
    const size = Math.abs(delta);
    if (!size) return 0;
    // A busy page delivers events late, so a gap in a swipe that fades is still the same swipe.
    const quiet = time - this.lastEvent;
    const fresh = quiet > this.gap && (size >= this.average || quiet > this.gap * 3);
    const turned = Math.sign(delta) !== Math.sign(this.sum) && this.sum !== 0;
    // A mouse wheel sends the same large number for each notch. A trackpad that coasts never does.
    const notch = size >= 100 && size === this.previous;
    const pushed = size > this.average * 1.3 + 6;
    const coasting = this.lastStep > -Infinity && !fresh && !turned && !notch && !pushed;

    this.average = fresh ? size : this.average * 0.7 + size * 0.3;
    this.previous = size;
    this.lastEvent = time;
    if (fresh || turned) this.sum = 0;

    if (time - this.lastStep < this.pause) {
      this.sum = Math.sign(delta) * 0.001;
      return 0;
    }
    // After a step, only a new push starts to add up again.
    if (coasting && Math.abs(this.sum) < 1) return 0;
    this.sum += delta;
    if (Math.abs(this.sum) < this.threshold) return 0;
    this.sum = Math.sign(delta) * 0.001;
    this.lastStep = time;
    return delta > 0 ? 1 : -1;
  }
}
