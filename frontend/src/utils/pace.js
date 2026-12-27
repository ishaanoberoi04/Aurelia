/** Keeps motion even. Watches real frame times and trades resolution for speed, but never below a sharp picture: past that it settles on every second or third refresh, which looks far smoother than an irregular rate. */
export default class Pace {
  constructor({ min = .5, good = .8, max = 1, start = max } = {}) { Object.assign(this, { min, good, max, scale: start, div: 1, period: 1000 / 60, last: 0, drawn: 0, count: 0, late: 0, calm: 0, limit: max, wait: 0 }); this.seen = 0 }
  /** Picks a start from the measured cost, in ms, of a frame at the largest and the smallest scale. */
  begin(period, full, least) {
    const { min, max, good } = this, b = Math.max(.01, (full - least) / (max * max - min * min)), a = least - b * min * min
    const fit = room => Math.min(max, Math.sqrt(Math.max(0, room - a) / b)), most = this.most = Math.max(1, Math.floor(26 / period)) // 40 frames a second at the least
    this.period = period; this.div = 1; while (this.div < most && fit(period * this.div * (this.div > 1 ? 1 : .85)) < (this.div > 1 ? min : good)) this.div++
    this.scale = Math.max(min, fit(period * this.div * .85)); this.limit = max; this.measured = [period, full, least]
  }
  /** Called once per refresh while something moves. Returns false when this refresh should be left out. */
  due(now) {
    const step = now - this.last; this.last = now
    if (step > 3.5 && step < 120) this.period = this.seen++ ? Math.min(this.period * 1.0008, Math.max(step, 4)) : step
    if (now - this.drawn < this.period * (this.div - .5)) return false
    const gap = now - this.drawn; this.drawn = now
    if (gap > 120) { this.count = this.late = 0; return true } // first frame after a rest
    this.count++; if (gap > this.period * (this.div + .5)) this.late++
    if (this.late >= 3) this.slower(); else if (this.count >= 30) { this.late ? this.calm = 0 : this.calm++; this.count = this.late = 0; if (this.calm >= 5) this.faster() }
    return true
  }
  slower() {
    const heavy = this.late / this.count > .5; this.count = this.late = this.calm = 0; this.limit = this.scale; this.wait = performance.now() + 12000
    const fast = this.div < (this.most || 1), floor = fast && this.div < 2 ? this.good : this.min
    if (this.scale > floor + .01) this.scale = Math.max(floor, this.scale * (heavy ? .85 : .92)); else if (fast) this.div++
  }
  faster() { this.calm = 0; const top = performance.now() > this.wait ? this.max : Math.min(this.max, this.limit * .94); if (this.scale < top) this.scale = Math.min(top, this.scale * 1.06) }
}
