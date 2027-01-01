/** A value that moves like something with weight. It keeps its speed when the target changes. */
export class Spring {
  value = 0;
  target = 0;
  velocity = 0;

  /**
   * @param speed how fast it gets there, in 1/s
   * @param damping 1 stops exactly at the target, and less goes a little past it
   * @param rest how close counts as there
   */
  constructor(
    private speed: number,
    private damping = 1,
    private rest = 0.002,
  ) {}

  /** Moves on by `dt` seconds, and says whether it still moves. */
  step(dt: number) {
    // Small steps give the same movement on every screen, whatever its refresh rate.
    for (let left = dt; left > 0; left -= 0.004) {
      const t = Math.min(left, 0.004);
      const pull = (this.target - this.value) * this.speed ** 2;
      this.velocity += (pull - 2 * this.damping * this.speed * this.velocity) * t;
      this.value += this.velocity * t;
    }
    const still =
      Math.abs(this.target - this.value) < this.rest && Math.abs(this.velocity) < this.rest * 10;
    if (still) this.jump(this.target);
    return !still;
  }

  jump(value: number) {
    this.value = this.target = value;
    this.velocity = 0;
  }
}
