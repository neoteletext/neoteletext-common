/*! nt { "api": 3, "renderer": "teletext" } */
// The SID, synth6581 and synth8580, in the chip's own words: clocks, voices, filter, volume, poke and raw (script-api.md section 3.5.7)
// Ticks: 120

/** S6581-39: the chip's clocks in hertz, PAL and NTSC. */
const PAL_HZ = 985_248;
const NTSC_HZ = 1_022_727;
/** Section 3.5.7: frequency is written as hertz x 2^24 / clockHz into a 16-bit register. */
const FREQUENCY_STEPS = 16_777_216;
const FREQUENCY_MOST = 0xffff;
const BYTE = 0xff;
const BYTE_BITS = 8;
/** Section 3.5.7: a pulse width is 0 to 4,095, a cutoff 0 to 2,047, resonance, volume and envelope 0 to 15. */
const PULSE_MOST = 4095;
const CUTOFF_MOST = 2047;
const NIBBLE_MOST = 15;
const NIBBLE_BITS = 4;
/** The cutoff's low register holds its low three bits (the chip's map, 0x15 and 0x16). */
const CUTOFF_LOW_BITS = 3;
/** Section 3.5.7: the chip's addresses are 0x00 to 0x18; section 10.6 REGISTER_IDS, ASID's 28 register identifiers. */
const LAST_ADDRESS = 0x18;
const REGISTER_IDS = 28;
/**
 * The frequency the specification works through, 440 Hz on PAL. 440 x 16,777,216 / 985,248 is 7,492.50; the nearest
 * register value is 7,493, which synth6581-synth8580.md S6581-28 names as the nearest to 440 Hz and its ASID example
 * writes (0x1D45). Section 3.5.7's "7,492" is the quotient cut short, not the nearest (TODO-8143).
 */
const A4_HZ = 440;
const A4_ON_PAL = 7493;
/** The chip's control register bits (its data sheet; section 3.5.7 names them). */
const GATE = 0x01;
const SYNC = 0x02;
const RING = 0x04;
const SAWTOOTH = 0x20;
const PULSE = 0x40;
/** The filter mode bits of address 0x18: low pass and voice 3 off. */
const LOW_PASS = 0x10;
const VOICE3_OFF = 0x80;
/** Voice 3's control register's address, written twice in one list for the `_second` write of S6581-11. */
const VOICE3_CONTROL = 0x12;
/** Voice 3's frequency's low register's address, and ASID's identifier of voice 2's frequency's high register (S6581-11). */
const VOICE3_FREQUENCY_LOW = 0x0e;
const VOICE2_FREQUENCY_HIGH_ID = 7;
/** Values a test writes that no start or other member gives. */
const POKED = 200;
const RAW_WRITTEN = 0x12;
const FIRST_CONTROL = 0x11;
const SECOND_CONTROL = 0x10;
const SET_CONTROL = PULSE | GATE;

/** Tracked values read at the next step (section 3.5.8: tracked values are exact as of the messages sent). */
interface Pending {
  readonly id: string;
  readonly members: string;
  readonly description: string;
  readonly watched: Watched;
  readonly expected: number;
}
const pending: Pending[] = [];
function expectTracked(id: string, members: string, description: string, watch: () => Watched, expected: number): void {
  const watched = conformance.returns(`${id}.watch`, members, `${description}: the register can be watched`, watch);
  if (watched !== undefined) pending.push({ id, members, description, watched, expected });
}
/**
 * Reads every pending value one step later, and runs `first`, which reads watches of its own, all before any watch is
 * removed (a remove resends the list), then `next`.
 */
function readTracked(step: string, next: () => void, first: () => void = () => undefined): void {
  conformance.after(1, step, () => {
    first();
    const due = pending.splice(0);
    for (const one of due) conformance.equal(one.id, one.members, one.description, one.watched.value, one.expected);
    for (const one of due) one.watched.remove();
    next();
  });
}

const sid = nt.sound.channels[0].start("synth6581");
const ntsc = nt.sound.channels[1].start("synth8580", { clock: "ntsc" });

// The clock (S6581-39): "pal" by default, "ntsc" as the start option names it.
conformance.equal("instrument.sid.clock-default", "Sid.clock,Sid.clockHz", "a SID started with no clock runs on PAL, 985,248 Hz", [sid.clock, sid.clockHz], ["pal", PAL_HZ]);
conformance.equal("instrument.sid.clock-ntsc", "Sid.clock,Sid.clockHz,SidStartOptions.clock", "the start option clock \"ntsc\" gives 1,022,727 Hz", [ntsc.clock, ntsc.clockHz], ["ntsc", NTSC_HZ]);
conformance.throws("instrument.sid.clock-unknown", "SidStartOptions.clock", "a clock other than pal or ntsc is a TypeError", "TypeError", () => conformance.call(nt.sound.channels[2], "start", "synth6581", { clock: "secam" }));

// The voices, numbered 1 to 3 as the chip's documents number them.
conformance.ok("instrument.sid.voices", "Sid.voice,Sid.voice.1,Sid.voice.2,Sid.voice.3", "voice[1] to voice[3] are three distinct voices", sid.voice[1] !== sid.voice[2] && sid.voice[2] !== sid.voice[3] && typeof sid.voice[3].gate === "function");

// frequency(hertz): hertz x 16,777,216 / clockHz, 440 Hz on PAL being 7,492, into the 16-bit register.
const palA4 = Math.round((A4_HZ * FREQUENCY_STEPS) / PAL_HZ);
const ntscA4 = Math.round((A4_HZ * FREQUENCY_STEPS) / NTSC_HZ);
conformance.equal("instrument.sid.frequency-worked", "-", "the worked example holds: 440 Hz on PAL is, to the nearest, 7,493 (S6581-28)", palA4, A4_ON_PAL);
conformance.returns("instrument.sid.frequency-a4", "SidVoice.frequency", "voice 1 takes 440 Hz", () => sid.voice[1].frequency(A4_HZ));
expectTracked("instrument.sid.frequency-low", "SidVoice.frequency,Device.watch", "440 Hz on PAL writes 7,492's low byte to voice1_frequency_low", () => sid.watch("voice1_frequency_low"), palA4 & BYTE);
expectTracked("instrument.sid.frequency-high", "SidVoice.frequency,Device.watch", "440 Hz on PAL writes 7,492's high byte to voice1_frequency_high", () => sid.watch("voice1_frequency_high"), palA4 >> BYTE_BITS);
conformance.returns("instrument.sid.frequency-ntsc", "SidVoice.frequency,Sid.clockHz", "voice 2 of the NTSC chip takes 440 Hz", () => ntsc.voice[2].frequency(A4_HZ));
expectTracked("instrument.sid.frequency-ntsc-low", "SidVoice.frequency,Sid.clockHz", "440 Hz on NTSC is written on the NTSC clock: the low byte of 440 x 2^24 / 1,022,727", () => ntsc.watch("voice2_frequency_low"), ntscA4 & BYTE);
expectTracked("instrument.sid.frequency-ntsc-high", "SidVoice.frequency,Sid.clockHz", "440 Hz on NTSC: the high byte of 440 x 2^24 / 1,022,727", () => ntsc.watch("voice2_frequency_high"), ntscA4 >> BYTE_BITS);
conformance.returns("instrument.sid.frequency-zero", "SidVoice.frequency", "a frequency of 0 Hz is taken", () => sid.voice[3].frequency(0));
const highestHz = Math.floor((FREQUENCY_MOST * PAL_HZ) / FREQUENCY_STEPS);
conformance.returns("instrument.sid.frequency-most", "SidVoice.frequency", "the highest frequency the 16-bit register holds on PAL is taken", () => sid.voice[3].frequency(highestHz));
conformance.throws("instrument.sid.frequency-past", "SidVoice.frequency", "a frequency past the 16-bit register is a RangeError", "RangeError", () => sid.voice[3].frequency(highestHz + 1));
conformance.throws("instrument.sid.frequency-negative", "SidVoice.frequency", "a negative frequency is a RangeError", "RangeError", () => sid.voice[3].frequency(-1));
conformance.throws("instrument.sid.frequency-type", "SidVoice.frequency", "a frequency given as text is a TypeError", "TypeError", () => conformance.call(sid.voice[3], "frequency", "440"));

// pulseWidth(0 to 4,095).
conformance.returns("instrument.sid.pulse-most", "SidVoice.pulseWidth", "a pulse width of 4,095 is taken", () => sid.voice[1].pulseWidth(PULSE_MOST));
expectTracked("instrument.sid.pulse-low", "SidVoice.pulseWidth", "a pulse width of 4,095 writes 255 to voice1_pulse_width_low", () => sid.watch("voice1_pulse_width_low"), PULSE_MOST & BYTE);
expectTracked("instrument.sid.pulse-high", "SidVoice.pulseWidth", "a pulse width of 4,095 writes 15 to voice1_pulse_width_high", () => sid.watch("voice1_pulse_width_high"), PULSE_MOST >> BYTE_BITS);
conformance.returns("instrument.sid.pulse-zero", "SidVoice.pulseWidth", "a pulse width of 0 is taken", () => sid.voice[2].pulseWidth(0));
conformance.throws("instrument.sid.pulse-past", "SidVoice.pulseWidth", "a pulse width of 4,096 is a RangeError", "RangeError", () => sid.voice[2].pulseWidth(PULSE_MOST + 1));
conformance.throws("instrument.sid.pulse-negative", "SidVoice.pulseWidth", "a pulse width of -1 is a RangeError", "RangeError", () => sid.voice[2].pulseWidth(-1));
conformance.throws("instrument.sid.pulse-fraction", "SidVoice.pulseWidth", "a pulse width of 1.5 is a TypeError: the register takes a whole number", "TypeError", () => sid.voice[2].pulseWidth(1.5));

// The control register: waveform, gate, sync, ring and test each write it, keeping the bits the others last wrote.
conformance.returns("instrument.sid.waveform", "SidVoice.waveform", "a combined waveform, sawtooth with pulse, is taken", () => sid.voice[1].waveform({ sawtooth: true, pulse: true }));
conformance.returns("instrument.sid.gate", "SidVoice.gate", "gate(true) is taken", () => sid.voice[1].gate(true));
conformance.returns("instrument.sid.sync", "SidVoice.sync", "sync(true) is taken", () => sid.voice[1].sync(true));
conformance.returns("instrument.sid.ring", "SidVoice.ring", "ring(true) is taken", () => sid.voice[1].ring(true));
conformance.returns("instrument.sid.test-on", "SidVoice.test", "test(true) is taken", () => sid.voice[1].test(true));
conformance.returns("instrument.sid.test-off", "SidVoice.test", "test(false) is taken", () => sid.voice[1].test(false));
conformance.returns("instrument.sid.gate-off", "SidVoice.gate", "gate(false) is taken", () => sid.voice[1].gate(false));
expectTracked("instrument.sid.control", "SidVoice.waveform,SidVoice.gate,SidVoice.sync,SidVoice.ring,SidVoice.test", "each member keeps the bits the others last wrote: sawtooth, pulse, sync and ring stand, gate and test are off", () => sid.watch("voice1_control"), SAWTOOTH | PULSE | SYNC | RING);
conformance.throws("instrument.sid.gate-type", "SidVoice.gate", "gate given a number is a TypeError: it takes a boolean", "TypeError", () => conformance.call(sid.voice[2], "gate", 1));
// The model's copy of the registers is the chip's: a register set by name is one the members keep bits of.
conformance.returns("instrument.sid.control-by-name", "Device.set", "voice2_control set by name to pulse with gate is taken", () => sid.set("voice2_control", SET_CONTROL));
conformance.returns("instrument.sid.sync-after-set", "SidVoice.sync", "sync(true) after the register was set by name is taken", () => sid.voice[2].sync(true));
expectTracked("instrument.sid.control-kept-after-set", "SidVoice.sync,Device.set", "sync keeps the bits last written to the register by set: pulse, gate and sync", () => sid.watch("voice2_control"), SET_CONTROL | SYNC);

// envelope({ attack, decay, sustain, release }): the chip's 4-bit indices, each kept until given again.
conformance.returns("instrument.sid.envelope", "SidVoice.envelope", "an envelope of 15, 0, 15, 15 is taken", () => sid.voice[2].envelope({ attack: NIBBLE_MOST, decay: 0, sustain: NIBBLE_MOST, release: NIBBLE_MOST }));
conformance.returns("instrument.sid.envelope-decay", "SidVoice.envelope", "an envelope giving only decay is taken", () => sid.voice[2].envelope({ decay: 3 }));
expectTracked("instrument.sid.envelope-ad", "SidVoice.envelope", "attack stays 15 when only decay, 3, is given: 0xF3", () => sid.watch("voice2_attack_decay"), (NIBBLE_MOST << NIBBLE_BITS) | 3);
expectTracked("instrument.sid.envelope-sr", "SidVoice.envelope", "sustain and release 15 write 0xFF", () => sid.watch("voice2_sustain_release"), (NIBBLE_MOST << NIBBLE_BITS) | NIBBLE_MOST);
conformance.throws("instrument.sid.envelope-past", "SidVoice.envelope", "an attack of 16 is a RangeError", "RangeError", () => sid.voice[2].envelope({ attack: NIBBLE_MOST + 1 }));
conformance.throws("instrument.sid.envelope-negative", "SidVoice.envelope", "a release of -1 is a RangeError", "RangeError", () => sid.voice[2].envelope({ release: -1 }));

// filtered(on): the voice's routing bit, beside the resonance at 0x17.
conformance.returns("instrument.sid.filtered-1", "SidVoice.filtered", "voice 1 routed through the filter is taken", () => sid.voice[1].filtered(true));
conformance.returns("instrument.sid.filtered-3", "SidVoice.filtered", "voice 3 routed through the filter is taken", () => sid.voice[3].filtered(true));
conformance.returns("instrument.sid.resonance-most", "SidFilter.resonance", "a resonance of 15 is taken", () => sid.filter.resonance(NIBBLE_MOST));
expectTracked("instrument.sid.routing", "SidVoice.filtered,SidFilter.resonance,Sid.filter", "routing bits for voices 1 and 3 and resonance 15 share 0x17: 0xF5", () => sid.watch("filter_resonance_routing"), (NIBBLE_MOST << NIBBLE_BITS) | 0b101);
conformance.throws("instrument.sid.resonance-past", "SidFilter.resonance", "a resonance of 16 is a RangeError", "RangeError", () => sid.filter.resonance(NIBBLE_MOST + 1));
conformance.throws("instrument.sid.resonance-negative", "SidFilter.resonance", "a resonance of -1 is a RangeError", "RangeError", () => sid.filter.resonance(-1));

// filter.cutoff(0 to 2,047): the low three bits at 0x15, the rest at 0x16.
conformance.returns("instrument.sid.cutoff-most", "SidFilter.cutoff", "a cutoff of 2,047 is taken", () => sid.filter.cutoff(CUTOFF_MOST));
expectTracked("instrument.sid.cutoff-low", "SidFilter.cutoff", "a cutoff of 2,047 writes its low three bits, 7", () => sid.watch("filter_cutoff_low"), CUTOFF_MOST & ((1 << CUTOFF_LOW_BITS) - 1));
expectTracked("instrument.sid.cutoff-high", "SidFilter.cutoff", "a cutoff of 2,047 writes its high eight bits, 255", () => sid.watch("filter_cutoff_high"), CUTOFF_MOST >> CUTOFF_LOW_BITS);
conformance.returns("instrument.sid.cutoff-zero", "SidFilter.cutoff", "a cutoff of 0 is taken", () => ntsc.filter.cutoff(0));
conformance.throws("instrument.sid.cutoff-past", "SidFilter.cutoff", "a cutoff of 2,048 is a RangeError", "RangeError", () => sid.filter.cutoff(CUTOFF_MOST + 1));

// filter.mode and volume share 0x18.
conformance.returns("instrument.sid.mode", "SidFilter.mode", "low pass with voice 3 off is taken", () => sid.filter.mode({ low: true, voice3Off: true }));
conformance.returns("instrument.sid.volume-most", "Sid.volume", "a volume of 15 is taken", () => sid.volume(NIBBLE_MOST));
expectTracked("instrument.sid.mode-volume", "SidFilter.mode,Sid.volume", "the mode bits and the volume share 0x18: low pass, voice 3 off, volume 15", () => sid.watch("filter_mode_volume"), LOW_PASS | VOICE3_OFF | NIBBLE_MOST);
conformance.returns("instrument.sid.volume-zero", "Sid.volume", "a volume of 0 is taken", () => ntsc.volume(0));
conformance.throws("instrument.sid.volume-past", "Sid.volume", "a volume of 16 is a RangeError", "RangeError", () => sid.volume(NIBBLE_MOST + 1));
conformance.throws("instrument.sid.volume-negative", "Sid.volume", "a volume of -1 is a RangeError", "RangeError", () => sid.volume(-1));

// poke: the chip's own map, 0x00 to 0x18; a list keeps its order, and a second write to a control register in one list
// is ASID's `_second` write (S6581-11), applied after the first (S6581-15). A field is read by its identifier but its
// value is the register's last written byte (page-rules.md appendix A.1), so voice3_control and voice3_control_second,
// one register, both read the second write; had the list's order been lost, they would read the first.
conformance.returns("instrument.sid.poke", "Sid.poke", "a byte poked to 0x0E is taken", () => sid.poke(VOICE3_FREQUENCY_LOW, POKED));
expectTracked("instrument.sid.poke-read", "Sid.poke", "the byte poked to 0x0E is voice3_frequency_low", () => sid.watch("voice3_frequency_low"), POKED);
conformance.returns("instrument.sid.poke-list", "Sid.poke", "a list writing voice 3's control register twice is taken", () => sid.poke([[VOICE3_CONTROL, FIRST_CONTROL], [VOICE3_CONTROL, SECOND_CONTROL]]));
expectTracked("instrument.sid.poke-register", "Sid.poke", "voice3_control reads register 0x12's last written byte, the list's second write", () => sid.watch("voice3_control"), SECOND_CONTROL);
expectTracked("instrument.sid.poke-second", "Sid.poke", "the list's second write to 0x12 is voice3_control_second, in order", () => sid.watch("voice3_control_second"), SECOND_CONTROL);
conformance.returns("instrument.sid.poke-last-address", "Sid.poke", "address 0x18 is taken", () => ntsc.poke(LAST_ADDRESS, 0));
conformance.throws("instrument.sid.poke-past-address", "Sid.poke", "address 0x19 is a RangeError", "RangeError", () => ntsc.poke(LAST_ADDRESS + 1, 0));
conformance.throws("instrument.sid.poke-negative-address", "Sid.poke", "address -1 is a RangeError", "RangeError", () => ntsc.poke(-1, 0));
conformance.throws("instrument.sid.poke-past-value", "Sid.poke", "a value of 256 is a RangeError", "RangeError", () => ntsc.poke(0, BYTE + 1));
conformance.throws("instrument.sid.poke-type", "Sid.poke", "an address given as text is a TypeError", "TypeError", () => conformance.call(ntsc, "poke", "0", 0));

// raw.write: ASID's register data by identifier, 0 to REGISTER_IDS - 1.
conformance.ok("instrument.sid.raw-shape", "Sid.raw", "the chip's raw is its register writes alone: it takes no MIDI", typeof sid.raw.write === "function" && conformance.read(sid.raw, "message") === undefined);
conformance.returns("instrument.sid.raw-write", "Sid.raw.write", "a register write by ASID identifier 7 is taken", () => sid.raw.write({ [VOICE2_FREQUENCY_HIGH_ID]: RAW_WRITTEN }));
expectTracked("instrument.sid.raw-read", "Sid.raw.write", "identifier 7 is voice2_frequency_high", () => sid.watch("voice2_frequency_high"), RAW_WRITTEN);
conformance.returns("instrument.sid.raw-last-id", "Sid.raw.write", "identifier REGISTER_IDS - 1 is taken", () => ntsc.raw.write({ [REGISTER_IDS - 1]: 0 }));
conformance.throws("instrument.sid.raw-past-id", "Sid.raw.write", "identifier REGISTER_IDS is a RangeError naming REGISTER_IDS", "RangeError", () => ntsc.raw.write({ [REGISTER_IDS]: 0 }), "REGISTER_IDS");
conformance.throws("instrument.sid.raw-past-value", "Sid.raw.write", "a value of 256 is a RangeError", "RangeError", () => ntsc.raw.write({ 0: BYTE + 1 }));
conformance.throws("instrument.sid.raw-type", "Sid.raw.write", "register writes given as null are a TypeError", "TypeError", () => conformance.call(ntsc.raw, "write", null));

// A voice's metered values (RULE-28 classes 5 and 6).
const stage = conformance.returns("instrument.sid.voice-watch", "SidVoice.watch", "voice 1 watches its envelopeStage", () => sid.voice[1].watch("envelopeStage"));
conformance.throws("instrument.sid.voice-watch-unknown", "SidVoice.watch", "a voice watching anything but envelopeStage or envelopeLevel is a TypeError", "TypeError", () => conformance.call(sid.voice[1], "watch", "voices"));

readTracked(
  "instrument.sid.read",
  () => {
    stage?.remove();
    sid.stop();
    ntsc.stop();
  },
  () => conformance.ok("instrument.sid.voice-watch-value", "SidVoice.watch,Watched.value", "a voice's envelope stage reads a whole number 0 to 4 (RULE-28)", stage !== undefined && Number.isInteger(stage.value) && stage.value >= 0 && stage.value <= 4, stage?.value),
);
conformance.finish();
