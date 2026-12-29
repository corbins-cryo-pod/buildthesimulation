/**
 * A source is a stable integer, independent of display order and camera.
 * Times are exact integer microseconds. Blocks own [start,end). The cursor
 * also uses a half-open boundary: an event at cursor is still in the future.
 * No dependency on anatomy, DOM, stimulus, sampling rate or worker transport.
 */
export function events(capacity = 4096) {
  let ids = new Uint32Array(capacity),
    times = new Float64Array(capacity),
    tags = new Uint8Array(capacity),
    n = 0;
  function grow(array) {
    const larger = new array.constructor(Math.max(32, n * 2));
    larger.set(array);
    return larger;
  }
  return {
    emit(id, us, tag = 0) {
      if (n === ids.length) {
        ids = grow(ids);
        times = grow(times);
        tags = grow(tags);
      }
      ids[n] = id;
      times[n] = us;
      tags[n++] = tag;
    },
    finish(start, end, signals = {}) {
      return { start, end, signals, ids: ids.slice(0, n), times: times.slice(0, n), tags: tags.slice(0, n) };
    },
  };
}

// A ring of blocks. One linked list per active source in each block makes
// inspecting an arbitrary cell cheap, even if it was never visible before.
export class SignalWindow {
  constructor(count, retainUs = 500000) {
    if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(retainUs) || retainUs < 1)
      throw RangeError('Invalid population or recording window');
    this.count = count;
    this.retain = retainUs;
    this.last = new Float64Array(count).fill(-Infinity);
    this.kind = new Uint8Array(count);
    this.blocks = [];
    this.cursor = 0;
    this.end = 0;
    this.ordinal = 0;
    this.started = false;
  }
  get start() {
    return this.blocks[0]?.start ?? this.end;
  }
  append(b) {
    const { start, end, ids, times, tags, signals = {} } = b;
    if (
      !Number.isSafeInteger(start) ||
      start < 0 ||
      !Number.isSafeInteger(end) ||
      end <= start ||
      (this.started && this.end !== start) ||
      ids.length !== times.length ||
      tags.length !== times.length
    )
      throw RangeError('Missing or discontinuous signal block');
    for (const { values, channels, strideUs } of Object.values(signals)) {
      if (
        !Number.isSafeInteger(strideUs) ||
        strideUs < 1 ||
        !Number.isSafeInteger(channels) ||
        channels < 1 ||
        (end - start) % strideUs ||
        values.length !== ((end - start) / strideUs) * channels
      )
        throw RangeError('Graded plane shape mismatch');
    }
    const head = new Int32Array(this.count).fill(-1),
      next = new Int32Array(ids.length);
    let previous = end;
    for (let j = ids.length - 1; j >= 0; j--) {
      const i = ids[j],
        t = times[j];
      if (
        i >= this.count ||
        i < 0 ||
        !Number.isInteger(i) ||
        !Number.isSafeInteger(t) ||
        t < start ||
        t >= end ||
        t > previous
      )
        throw RangeError('Invalid event order, source or timestamp');
      previous = t;
      next[j] = head[i];
      head[i] = j;
    }
    if (!this.started) {
      this.cursor = start;
      this.started = true;
    }
    this.blocks.push({ ...b, signals, head, next });
    this.end = end;
  }
  // The timeline may seek within retained history. No spikes are invented
  // when a machine is slow. Its clock simply waits at the computed frontier.
  seek(time) {
    if (!Number.isFinite(time)) throw RangeError('Invalid playhead');
    const t = Math.max(this.start, Math.min(Math.round(time), this.end));
    if (t < this.cursor) {
      this.last.fill(-Infinity);
      this.kind.fill(0);
      this.cursor = this.start;
      this.ordinal = 0;
    }
    for (const b of this.blocks) {
      if (b.end <= this.cursor) continue;
      if (b.start >= t) break;
      let j = this.ordinal;
      while (j < b.times.length && b.times[j] < t) {
        const i = b.ids[j];
        this.last[i] = b.times[j];
        this.kind[i] = b.tags[j++];
      }
      this.ordinal = t >= b.end ? 0 : j;
    }
    this.cursor = t;
    while (this.blocks.length && this.blocks[0].end <= t - this.retain) this.blocks.shift();
    return t;
  }
  visit(id, from, to, fn) {
    if (!Number.isInteger(id) || id < 0 || id >= this.count) throw RangeError('Unknown source');
    const hi = Math.min(this.cursor, to);
    for (const b of this.blocks) {
      if (b.start >= hi) break;
      if (b.end <= from) continue;
      for (let j = b.head[id]; j !== -1 && b.times[j] < hi; j = b.next[j])
        if (b.times[j] >= from) fn(b.times[j], b.tags[j], id);
    }
  }
  // Count all visible events once, including those from unplotted units.
  // The start is clipped so rates remain meaningful after a rewind.
  counts(from = this.start) {
    const start = Math.min(this.cursor, Math.max(this.start, from));
    const total = new Uint32Array(this.count);
    const byTag = new Map();
    for (const b of this.blocks) {
      if (b.start >= this.cursor) break;
      if (b.end <= start) continue;
      for (let j = 0; j < b.times.length && b.times[j] < this.cursor; j++) {
        if (b.times[j] < start) continue;
        const id = b.ids[j],
          tag = b.tags[j];
        total[id]++;
        if (!byTag.has(tag)) byTag.set(tag, new Uint32Array(this.count));
        byTag.get(tag)[id]++;
      }
    }
    return { start, end: this.cursor, total, byTag };
  }
  plane(key, time = this.cursor - 1) {
    if (time >= this.cursor) return;
    for (let j = this.blocks.length - 1; j >= 0; j--) {
      const b = this.blocks[j],
        s = b.signals[key];
      if (s && b.start <= time && time < b.end) {
        const k = Math.floor((time - b.start) / s.strideUs) * s.channels;
        return s.values.subarray(k, k + s.channels);
      }
    }
  }
  samples(key, channel, from, fn) {
    for (const b of this.blocks) {
      if (b.start >= this.cursor) break;
      const s = b.signals[key];
      if (!s || b.end <= from || channel < 0 || channel >= s.channels) continue;
      const k = Math.max(0, Math.ceil((from - b.start) / s.strideUs));
      for (
        let t = b.start + k * s.strideUs, j = k * s.channels + channel;
        t < Math.min(b.end, this.cursor);
        t += s.strideUs, j += s.channels
      )
        fn(t, s.values[j]);
    }
  }
}

export class Playback {
  constructor(buffer, speed = 1) {
    this.buffer = buffer;
    this.speed = speed;
    this.paused = false;
    this.wall = null;
    this.fraction = 0;
  }
  tick(now) {
    const wallMs = this.wall === null ? 0 : Math.max(0, now - this.wall);
    this.wall = now;
    if (this.paused) return this.buffer.cursor;
    const amount = wallMs * this.speed * 1000 + this.fraction;
    this.fraction = amount - Math.floor(amount);
    return this.buffer.seek(this.buffer.cursor + Math.floor(amount));
  }
  pause(value) {
    this.wall = null;
    this.paused = !!value;
  }
}
