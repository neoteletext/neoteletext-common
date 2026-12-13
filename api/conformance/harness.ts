// The conformance suite's harness (REQ-8058 part 2): what conformance.d.ts declares. The build strips its types and puts
// it in a block of its own after each page's manifest; it gives the page one global, `conformance`.

/** At most this many characters of what a failure saw, so that a line stays within MAX_LOG_CHARS (400). */
const SEEN_CHARS = 120;
/** At most this many characters of a description, for the same reason. */
const DESCRIPTION_CHARS = 160;
/** The presentation clock's ticks a second (script-api.md section 3.2; AN ANIM-1). */
const TICKS_PER_SECOND = 60;
const MILLISECONDS_PER_SECOND = 1000;
/** A check's id: letters, digits and . - _ / (conformance.d.ts). */
const ID = /^[A-Za-z0-9._/-]+$/;
/** A list of members: names with commas between, or "-". */
const MEMBERS = /^(-|[A-Za-z0-9_$.]+(,[A-Za-z0-9_$.]+)*)$/;

/** A value as text for a check: JSON, with what JSON cannot say written out. */
function show(value: unknown): string {
  const seen = new Set<unknown>();
  const text = JSON.stringify(value, (_key, inner: unknown) => {
    if (inner === undefined) return "<undefined>";
    if (typeof inner === "number" && !Number.isFinite(inner)) return `<${String(inner)}>`;
    if (typeof inner === "number" && Object.is(inner, -0)) return "<-0>";
    if (typeof inner === "bigint") return `<${inner}n>`;
    if (typeof inner === "function") return `<function ${inner.name}>`;
    if (typeof inner === "symbol") return `<${String(inner)}>`;
    if (ArrayBuffer.isView(inner) && !(inner instanceof DataView)) return Array.from(inner as unknown as ArrayLike<number>);
    if (inner instanceof Error) return `<${inner.name}: ${inner.message}>`;
    if (typeof inner === "object" && inner !== null) {
      if (seen.has(inner)) return "<cycle>";
      seen.add(inner);
    }
    return inner;
  });
  return text ?? "<undefined>";
}

function clip(text: string, most: number): string {
  const flat = text.replace(/\s+/g, " ");
  return flat.length <= most ? flat : `${flat.slice(0, most - 1)}…`;
}

function errorName(error: unknown): string {
  if (typeof error === "object" && error !== null && "name" in error) return String((error as { name: unknown }).name);
  return typeof error;
}

function errorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "message" in error) return String((error as { message: unknown }).message);
  return String(error);
}

/** The delay in milliseconds that setTimeout rounds up to exactly `ticks` ticks (script-api.md section 3.3). */
function delayOf(ticks: number): number {
  return Math.max(1, Math.floor((ticks * MILLISECONDS_PER_SECOND) / TICKS_PER_SECOND));
}

const LINES_PER_STEP = 40;
const lines: string[] = [];
let flushing = false;
let passed = 0;
let failed = 0;
let waiting = 0;
let finished = false;
let ended = false;
const ids = new Set<string>();

function flush(): void {
  for (const line of lines.splice(0, LINES_PER_STEP)) nt.log(line);
  if (lines.length > 0) setTimeout(flush, delayOf(1));
  else flushing = false;
}

function write(line: string): void {
  lines.push(line);
  if (!flushing) {
    flushing = true;
    // The page's own top level may log too; the harness writes from the next step on.
    setTimeout(flush, delayOf(1));
  }
}

function settle(): void {
  if (finished && waiting === 0 && !ended) {
    ended = true;
    write(`CONFORMANCE END ${passed} ${failed}`);
  }
}

function record(id: string, members: string, description: string, pass: boolean, seen?: unknown): void {
  let shownId = id;
  let shownMembers = members;
  let good = pass;
  let saw = seen;
  if (!ID.test(id)) {
    shownId = `bad-id/${id.replace(/[^A-Za-z0-9._/-]/g, "_")}`;
    good = false;
    saw = "the id holds a character conformance.d.ts does not allow";
  } else if (ids.has(id)) {
    shownId = `${id}/again`;
    good = false;
    saw = "a second check with this id";
  }
  if (!MEMBERS.test(members)) {
    shownMembers = "-";
    good = false;
    saw = `the members are not names with commas between: ${members}`;
  }
  ids.add(shownId);
  const words = clip(description, DESCRIPTION_CHARS);
  if (good) {
    passed += 1;
    write(`CONFORMANCE PASS ${shownId} ${shownMembers} ${words}`);
  } else {
    failed += 1;
    write(`CONFORMANCE FAIL ${shownId} ${shownMembers} ${words} -- ${clip(typeof saw === "string" ? saw : show(saw), SEEN_CHARS)}`);
  }
}

const harness: ConformanceHarness = {
  LINES_PER_STEP,
  ok(id, members, description, condition, seen) {
    record(id, members, description, condition, seen === undefined ? "the condition did not hold" : seen);
  },
  equal(id, members, description, actual, expected) {
    const got = show(actual);
    const want = show(expected);
    record(id, members, description, got === want, `${got}, expected ${want}`);
  },
  throws(id, members, description, name, run, bound) {
    try {
      const value = run();
      record(id, members, description, false, `returned ${show(value)}, expected ${name}`);
    } catch (error) {
      const gotName = errorName(error);
      const message = errorMessage(error);
      const named = gotName === name;
      const bounded = bound === undefined || message.startsWith(bound);
      record(id, members, description, named && bounded, `${gotName}: ${message}; expected ${name}${bound === undefined ? "" : ` beginning ${bound}`}`);
    }
  },
  returns(id, members, description, run, check) {
    try {
      const value = run();
      const holds = check === undefined || check(value);
      record(id, members, description, holds, `returned ${show(value)}`);
      return value;
    } catch (error) {
      record(id, members, description, false, `threw ${errorName(error)}: ${errorMessage(error)}`);
      return undefined;
    }
  },
  resolves(id, members, description, start, check) {
    waiting += 1;
    const done = (pass: boolean, seen: unknown): void => {
      record(id, members, description, pass, seen);
      waiting -= 1;
      settle();
    };
    try {
      start().then(
        (value) => {
          try {
            done(check(value), `resolved ${show(value)}`);
          } catch (error) {
            done(false, `the check threw ${errorName(error)}: ${errorMessage(error)}`);
          }
        },
        (error: unknown) => done(false, `rejected ${errorName(error)}: ${errorMessage(error)}`),
      );
    } catch (error) {
      done(false, `threw ${errorName(error)}: ${errorMessage(error)} before giving a promise`);
    }
  },
  rejects(id, members, description, name, start) {
    waiting += 1;
    const done = (pass: boolean, seen: unknown): void => {
      record(id, members, description, pass, seen);
      waiting -= 1;
      settle();
    };
    try {
      start().then(
        (value) => done(false, `resolved ${show(value)}, expected ${name}`),
        (error: unknown) => done(errorName(error) === name, `rejected ${errorName(error)}: ${errorMessage(error)}; expected ${name}`),
      );
    } catch (error) {
      done(false, `threw ${errorName(error)}: ${errorMessage(error)} at once; a promise rejecting ${name} was expected`);
    }
  },
  after(ticks, id, then) {
    waiting += 1;
    setTimeout(() => {
      try {
        then();
      } catch (error) {
        record(id, "-", "a later part of the check threw", false, `${errorName(error)}: ${errorMessage(error)}`);
      }
      waiting -= 1;
      settle();
    }, delayOf(ticks));
  },
  until(ticks, id, ready, then) {
    waiting += 1;
    let left = ticks;
    const look = (): void => {
      let held = false;
      try {
        held = ready();
      } catch (error) {
        record(id, "-", "waiting for a condition threw", false, `${errorName(error)}: ${errorMessage(error)}`);
        waiting -= 1;
        settle();
        return;
      }
      left -= 1;
      if (!held && left > 0) {
        setTimeout(look, delayOf(1));
        return;
      }
      try {
        then(held);
      } catch (error) {
        record(id, "-", "a later part of the check threw", false, `${errorName(error)}: ${errorMessage(error)}`);
      }
      waiting -= 1;
      settle();
    };
    setTimeout(look, delayOf(1));
  },
  call(target, method, ...values) {
    const callable: unknown = Reflect.get(target, method);
    if (typeof callable !== "function") throw new TypeError(`conformance.call: ${method} is not a function here`);
    return Reflect.apply(callable as (...parameters: unknown[]) => unknown, target, values);
  },
  read(target, property) {
    return Reflect.get(target, property);
  },
  finish() {
    finished = true;
    settle();
  },
};

Object.defineProperty(globalThis, "conformance", { value: Object.freeze(harness) });
