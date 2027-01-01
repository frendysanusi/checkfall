// Sample only uninterrupted active frames. A recovery must outlast a short
// burst of low-cost frames, or the two quality levels would oscillate.
export class Quality {
  low = false;
  private slow = 0;
  private fast = 0;
  sample(delta: number) {
    if (delta < 1 || delta > 500) return false;
    this.slow = delta > 36 ? this.slow + 1 : Math.max(0, this.slow - 1);
    this.fast = delta < 23 ? this.fast + 1 : 0;
    if (this.low ? this.fast < 100 : this.slow < 10) return false;
    this.low = !this.low;
    this.slow = this.fast = 0;
    return true;
  }
}
