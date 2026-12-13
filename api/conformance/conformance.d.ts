// The conformance suite's harness (REQ-8058 part 2), as the pages see it. The build (api/tools/conformance.mts)
// puts its implementation, harness.ts, in a block of its own after each page's manifest, so every page is still one
// classic script (script-api.md section 3.1) and the harness's own names never meet the page's.
//
// Every check logs one line through `nt.log`, in the one form api/tools/conformance.mts reads:
//
//   CONFORMANCE PASS <id> <members> <description>
//   CONFORMANCE FAIL <id> <members> <description> -- <what was seen>
//   CONFORMANCE END <passed> <failed>
//
// `<id>` is the check's name, unique across the suite, of letters, digits and the marks . - _ /; `<members>` the
// declared members it exercises (as `docs-build members` names them: `Regis.drawing`, `AudioChannel.watch`), with
// commas between, or "-" for none. END is logged once the page has called `finish()` and every check still waiting
// on a promise or a later tick has settled; a context that logged a check and no END did not finish.
//
// The log holds at most MAX_LOG_LINES lines between two steps (script-api.md sections 3.8 and 10.6), so the harness
// holds its lines and writes at most `LINES_PER_STEP` of them a step.

/** The errors a refused call may throw (script-api.md section 3.8). */
type ConformanceErrorName = "RangeError" | "TypeError" | "SyntaxError" | "AbortError" | "InvalidStateError" | "TimeoutError" | "DataCloneError" | "QuotaExceededError";

interface ConformanceHarness {
  /** Passes when `condition` holds; `seen` is what the failure line shows. */
  ok(id: string, members: string, description: string, condition: boolean, seen?: unknown): void;
  /** Passes when `actual` and `expected` are equal as JSON text, with `undefined` and -0 told apart. */
  equal(id: string, members: string, description: string, actual: unknown, expected: unknown): void;
  /**
   * Passes when `run` throws an error named `name` (script-api.md section 3.8): a refused call returns a clean error to
   * the script. With `bound`, the message must also begin with the bound's name, as a RangeError's does.
   */
  throws(id: string, members: string, description: string, name: ConformanceErrorName, run: () => unknown, bound?: string): void;
  /** Passes when `run` returns without throwing, and `check`, when given, holds for its result. Returns the result. */
  returns<T>(id: string, members: string, description: string, run: () => T, check?: (value: T) => boolean): T | undefined;
  /** Passes when the promise `start` gives resolves and `check` holds for its value, within the page's run. */
  resolves<T>(id: string, members: string, description: string, start: () => Promise<T>, check: (value: T) => boolean): void;
  /** Passes when the promise `start` gives rejects with an error named `name`. */
  rejects(id: string, members: string, description: string, name: ConformanceErrorName, start: () => Promise<unknown>): void;
  /**
   * Runs `then` after `ticks` ticks of the 60-tick clock (script-api.md section 3.2), holding END until it has run;
   * an error it throws fails a check named `id`.
   */
  after(ticks: number, id: string, then: () => void): void;
  /**
   * Waits for `ready` to hold, looking once a tick for at most `ticks` ticks, then runs `then` with whether it held;
   * END waits for it.
   */
  until(ticks: number, id: string, ready: () => boolean, then: (held: boolean) => void): void;
  /**
   * Calls `target[method]` with arguments the declarations would refuse (a wrong type, a missing argument), to test
   * the host's own checks: the type checker cannot be asked to let them through otherwise.
   */
  call(target: object, method: string, ...values: unknown[]): unknown;
  /** Reads `target[property]` without the declared type. */
  read(target: object, property: string): unknown;
  /** Says that the page's top level has made every check it makes now; END follows when the waiting ones settle. */
  finish(): void;
  /** Lines of the log the harness writes a step at most, below MAX_LOG_LINES (64) for the page's own lines. */
  readonly LINES_PER_STEP: number;
}

declare const conformance: ConformanceHarness;
