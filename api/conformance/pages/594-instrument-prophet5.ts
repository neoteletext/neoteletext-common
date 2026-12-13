/*! nt { "api": 3, "renderer": "teletext" } */
// The Prophet-5 revisions, synth53, synth52 and synth51: revision, Poly-Mod, unison, modulation and programs (script-api.md section 3.5.7)
// Ticks: 120

/** Section 10.6 MAX_MIDI_DATA: a controller's value is 0 to 127. */
const MAX_MIDI_DATA = 127;
/** S53-25 and S53-13 as section 3.5.7 gives them: a group 1 to 5, a bank 1 to 5, a program 1 to 8. */
const GROUPS = 5;
const BANKS = 5;
const PROGRAMS_A_BANK = 8;
/** The generated table's ranges: poly_mod_filt_env_amount 0 to 127, poly_mod_osc_b_amount 0 to 120, unison_voice_count
 *  0 to 10, unison_detune 0 to 7; the destinations and unison are switches, 0 and 1. */
const FILTER_ENVELOPE_MOST = 127;
const OSCILLATOR_B_MOST = 120;
const UNISON_VOICES_MOST = 10;
const UNISON_DETUNE_MOST = 7;

/** Tracked values read at the next step (section 3.5.8). */
interface Pending {
  readonly id: string;
  readonly members: string;
  readonly description: string;
  readonly watched: Watched;
  readonly expected: number;
}
const pending: Pending[] = [];
function expectTracked(id: string, members: string, description: string, watch: () => Watched, expected: number): void {
  const watched = conformance.returns(`${id}.watch`, members, `${description}: the value can be watched`, watch);
  if (watched !== undefined) pending.push({ id, members, description, watched, expected });
}
/** Reads every pending value one step later, all before any watch is removed, then `next`. */
function readTracked(step: string, next: () => void): void {
  conformance.after(1, step, () => {
    const due = pending.splice(0);
    for (const one of due) conformance.equal(one.id, one.members, one.description, one.watched.value, one.expected);
    for (const one of due) one.watched.remove();
    next();
  });
}

const rev3 = nt.sound.channels[0].start("synth53");
const rev2 = nt.sound.channels[1].start("synth52");
const rev1 = nt.sound.channels[2].start("synth51");

// revision: 3, 2 or 1, read only.
conformance.equal("instrument.prophet5.revision", "Prophet5.revision", "synth53, synth52 and synth51 are revisions 3, 2 and 1", [rev3.revision, rev2.revision, rev1.revision], [3, 2, 1]);
conformance.ok("instrument.prophet5.revision-read-only", "Prophet5.revision", "revision is read only: writing it changes nothing", (() => {
  try {
    (rev3 as unknown as { revision: number }).revision = 1;
  } catch {
    // A frozen device refuses the write in strict code; either way the revision stands.
  }
  return rev3.revision === 3;
})());

// polyMod.set: the Poly-Mod section in its own words, over the fields poly_mod_* (appendix A.6).
conformance.returns("instrument.prophet5.poly-mod", "Prophet5.polyMod,PolyMod.set", "every Poly-Mod name at once is taken", () =>
  rev3.polyMod.set({ filter_envelope: FILTER_ENVELOPE_MOST, oscillator_b: OSCILLATOR_B_MOST, to_frequency_a: 1, to_pulse_width_a: 1, to_filter: 0 }),
);
expectTracked("instrument.prophet5.poly-mod-filter-envelope", "PolyMod.set", "filter_envelope is poly_mod_filt_env_amount", () => rev3.watch("poly_mod_filt_env_amount"), FILTER_ENVELOPE_MOST);
expectTracked("instrument.prophet5.poly-mod-oscillator-b", "PolyMod.set", "oscillator_b is poly_mod_osc_b_amount", () => rev3.watch("poly_mod_osc_b_amount"), OSCILLATOR_B_MOST);
expectTracked("instrument.prophet5.poly-mod-frequency-a", "PolyMod.set", "to_frequency_a is poly_mod_freq_a", () => rev3.watch("poly_mod_freq_a"), 1);
expectTracked("instrument.prophet5.poly-mod-pulse-width", "PolyMod.set", "to_pulse_width_a is poly_mod_pw", () => rev3.watch("poly_mod_pw"), 1);
expectTracked("instrument.prophet5.poly-mod-to-filter", "PolyMod.set", "to_filter is poly_mod_filter", () => rev3.watch("poly_mod_filter"), 0);
conformance.throws("instrument.prophet5.poly-mod-past", "PolyMod.set", "oscillator_b of 121 is a RangeError", "RangeError", () => rev2.polyMod.set({ oscillator_b: OSCILLATOR_B_MOST + 1 }));
conformance.throws("instrument.prophet5.poly-mod-unknown", "PolyMod.set", "a Poly-Mod name the section does not have is a TypeError", "TypeError", () => conformance.call(rev2.polyMod, "set", { to_resonance: 1 }));
conformance.throws("instrument.prophet5.poly-mod-type", "PolyMod.set", "Poly-Mod's settings given as a number are a TypeError", "TypeError", () => conformance.call(rev2.polyMod, "set", 1));

// unison({ on, voices, detune }): the unison fields (S53-42).
conformance.returns("instrument.prophet5.unison", "Prophet5.unison", "unison on with 10 voices and detune 7 is taken", () => rev3.unison({ on: true, voices: UNISON_VOICES_MOST, detune: UNISON_DETUNE_MOST }));
expectTracked("instrument.prophet5.unison-on", "Prophet5.unison", "unison reads on", () => rev3.watch("unison"), 1);
expectTracked("instrument.prophet5.unison-voices", "Prophet5.unison", "voices is unison_voice_count", () => rev3.watch("unison_voice_count"), UNISON_VOICES_MOST);
expectTracked("instrument.prophet5.unison-detune", "Prophet5.unison", "detune is unison_detune", () => rev3.watch("unison_detune"), UNISON_DETUNE_MOST);
conformance.throws("instrument.prophet5.unison-voices-past", "Prophet5.unison", "11 unison voices is a RangeError", "RangeError", () => rev2.unison({ on: true, voices: UNISON_VOICES_MOST + 1 }));
conformance.throws("instrument.prophet5.unison-detune-past", "Prophet5.unison", "a detune of 8 is a RangeError", "RangeError", () => rev2.unison({ on: true, detune: UNISON_DETUNE_MOST + 1 }));
conformance.throws("instrument.prophet5.unison-type", "Prophet5.unison", "unison given a boolean is a TypeError: it takes the unison fields", "TypeError", () => conformance.call(rev2, "unison", true));

// modulation(amount): controller 1 (S53-9), 0 to 127.
conformance.returns("instrument.prophet5.modulation-most", "Prophet5.modulation", "modulation 127 is taken", () => rev1.modulation(MAX_MIDI_DATA));
conformance.returns("instrument.prophet5.modulation-zero", "Prophet5.modulation", "modulation 0 is taken", () => rev1.modulation(0));
conformance.throws("instrument.prophet5.modulation-past", "Prophet5.modulation", "modulation 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => rev1.modulation(MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");

// program({ set, group, bank, program }): bank select on controller 32 (S53-13), then the program change; RULE-28's
// program is the part's program number, 0 to 127, bank b program p being (b - 1) x 8 + p - 1.
conformance.returns("instrument.prophet5.program-first", "Programs.program,Prophet5Address.set,Prophet5Address.group,Prophet5Address.bank,Prophet5Address.program", "user group 1, bank 1, program 1 is taken", () => rev1.program({ set: "user", group: 1, bank: 1, program: 1 }));
expectTracked("instrument.prophet5.program-first-read", "Prophet5Address.bank,Prophet5Address.program", "bank 1 program 1 is program 0", () => rev1.watch("program"), 0);
conformance.returns("instrument.prophet5.program-last", "Programs.program,Prophet5Address.set,Prophet5Address.group,Prophet5Address.bank,Prophet5Address.program", "factory group 5, bank 5, program 8 is taken", () => rev2.program({ set: "factory", group: GROUPS, bank: BANKS, program: PROGRAMS_A_BANK }));
expectTracked("instrument.prophet5.program-last-read", "Prophet5Address.bank,Prophet5Address.program", "bank 5 program 8 is program 39", () => rev2.watch("program"), (BANKS - 1) * PROGRAMS_A_BANK + PROGRAMS_A_BANK - 1);
conformance.throws("instrument.prophet5.program-group-past", "Prophet5Address.group", "group 6 is a RangeError", "RangeError", () => rev3.program({ set: "user", group: GROUPS + 1, bank: 1, program: 1 }));
conformance.throws("instrument.prophet5.program-group-zero", "Prophet5Address.group", "group 0 is a RangeError", "RangeError", () => rev3.program({ set: "user", group: 0, bank: 1, program: 1 }));
conformance.throws("instrument.prophet5.program-bank-past", "Prophet5Address.bank", "bank 6 is a RangeError", "RangeError", () => rev3.program({ set: "user", group: 1, bank: BANKS + 1, program: 1 }));
conformance.throws("instrument.prophet5.program-past", "Prophet5Address.program", "program 9 is a RangeError", "RangeError", () => rev3.program({ set: "user", group: 1, bank: 1, program: PROGRAMS_A_BANK + 1 }));
conformance.throws("instrument.prophet5.program-set", "Prophet5Address.set", "a set other than user or factory is a TypeError", "TypeError", () => conformance.call(rev3, "program", { set: "edit", group: 1, bank: 1, program: 1 }));

readTracked("instrument.prophet5.read", () => {
  rev3.stop();
  rev2.stop();
  rev1.stop();
});
conformance.finish();
