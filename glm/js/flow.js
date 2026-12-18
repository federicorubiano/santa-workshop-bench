export class Runner {
  constructor(gen) {
    this.gen = gen;
    this.wait = null;
    this.children = null;
    this.done = false;
  }
  step(dt) {
    if (this.done) return;
    let guard = 0;
    while (guard++ < 60) {
      if (this.children) {
        let allDone = true;
        for (const c of this.children) {
          c.step(dt);
          if (!c.done) allDone = false;
        }
        if (!allDone) return;
        this.children = null;
      }
      if (this.wait) {
        if (this.wait.t !== undefined) {
          this.wait.t -= dt;
          if (this.wait.t > 0) return;
        } else if (this.wait.until) {
          if (!this.wait.until()) return;
        }
        this.wait = null;
      }
      const r = this.gen.next(dt);
      if (r.done) {
        this.done = true;
        return;
      }
      const v = r.value;
      if (typeof v === 'number') this.wait = { t: v };
      else if (v && v.par) this.children = v.par.map((g) => new Runner(g));
      else if (v && v.until) this.wait = { until: v.until };
      else return;
    }
  }
}
