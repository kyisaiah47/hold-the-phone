// A candidate is display-only. Consumers must ask for the confirmed location.
export class Selection {
  #point = null;
  #confirmed = false;

  get preview() { return this.#point; }
  get confirmed() { return this.#confirmed ? this.#point : null; }

  clear() {
    this.#point = null;
    this.#confirmed = false;
  }
  propose(x, y) {
    this.clear();
    if ([x,y].every(n => Number.isFinite(n) && n >= 0 && n <= 1)) {
      this.#point = Object.freeze([x,y]);
    }
  }
  confirm() {
    this.#confirmed = !!this.#point;
  }
}
