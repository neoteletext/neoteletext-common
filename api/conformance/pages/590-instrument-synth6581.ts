/*! nt { "api": 3, "renderer": "teletext" } */
// synth6581 and synth8580 in the chip's own words: clocks, voices, filter, volume, poke and raw (script-api.md section 3.5.7)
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

const synth6581 = nt.sound.channels[0].start("synth6581");
const ntsc = nt.sound.channels[1].start("synth8580", { clock: "ntsc" });

// The clock (S6581-39): "pal" by default, "ntsc" as the start option names it.
conformance.equal("instrument.synth6581.clock-default", "synth6581.clock,synth6581.clockHz", "a synth6581 started with no clock runs on PAL, 985,248 Hz", [synth6581.clock, synth6581.clockHz], ["pal", PAL_HZ]);
conformance.equal("instrument.synth6581.clock-ntsc", "synth6581.clock,synth6581.clockHz,synth6581StartOptions.clock", "the start option clock \"ntsc\" gives 1,022,727 Hz", [ntsc.clock, ntsc.clockHz], ["ntsc", NTSC_HZ]);
conformance.throws("instrument.synth6581.clock-unknown", "synth6581StartOptions.clock", "a clock other than pal or ntsc is a TypeError", "TypeError", () => conformance.call(nt.sound.channels[2], "start", "synth6581", { clock: "secam" }));

// The voices, numbered 1 to 3 as the chip's documents number them.
conformance.ok("instrument.synth6581.voices", "synth6581.voice,synth6581.voice.1,synth6581.voice.2,synth6581.voice.3", "voice[1] to voice[3] are three distinct voices", synth6581.voice[1] !== synth6581.voice[2] && synth6581.voice[2] !== synth6581.voice[3] && typeof synth6581.voice[3].gate === "function");

// frequency(hertz): hertz x 16,777,216 / clockHz, 440 Hz on PAL being 7,492, into the 16-bit register.
const palA4 = Math.round((A4_HZ * FREQUENCY_STEPS) / PAL_HZ);
const ntscA4 = Math.round((A4_HZ * FREQUENCY_STEPS) / NTSC_HZ);
conformance.equal("instrument.synth6581.frequency-worked", "-", "the worked example holds: 440 Hz on PAL is, to the nearest, 7,493 (S6581-28)", palA4, A4_ON_PAL);
conformance.returns("instrument.synth6581.frequency-a4", "synth6581Voice.frequency", "voice 1 takes 440 Hz", () => synth6581.voice[1].frequency(A4_HZ));
expectTracked("instrument.synth6581.frequency-low", "synth6581Voice.frequency,Device.watch", "440 Hz on PAL writes 7,492's low byte to voice1_frequency_low", () => synth6581.watch("voice1_frequency_low"), palA4 & BYTE);
expectTracked("instrument.synth6581.frequency-high", "synth6581Voice.frequency,Device.watch", "440 Hz on PAL writes 7,492's high byte to voice1_frequency_high", () => synth6581.watch("voice1_frequency_high"), palA4 >> BYTE_BITS);
conformance.returns("instrument.synth6581.frequency-ntsc", "synth6581Voice.frequency,synth6581.clockHz", "voice 2 of the NTSC chip takes 440 Hz", () => ntsc.voice[2].frequency(A4_HZ));
expectTracked("instrument.synth6581.frequency-ntsc-low", "synth6581Voice.frequency,synth6581.clockHz", "440 Hz on NTSC is written on the NTSC clock: the low byte of 440 x 2^24 / 1,022,727", () => ntsc.watch("voice2_frequency_low"), ntscA4 & BYTE);
expectTracked("instrument.synth6581.frequency-ntsc-high", "synth6581Voice.frequency,synth6581.clockHz", "440 Hz on NTSC: the high byte of 440 x 2^24 / 1,022,727", () => ntsc.watch("voice2_frequency_high"), ntscA4 >> BYTE_BITS);
conformance.returns("instrument.synth6581.frequency-zero", "synth6581Voice.frequency", "a frequency of 0 Hz is taken", () => synth6581.voice[3].frequency(0));
const highestHz = Math.floor((FREQUENCY_MOST * PAL_HZ) / FREQUENCY_STEPS);
conformance.returns("instrument.synth6581.frequency-most", "synth6581Voice.frequency", "the highest frequency the 16-bit register holds on PAL is taken", () => synth6581.voice[3].frequency(highestHz));
conformance.throws("instrument.synth6581.frequency-past", "synth6581Voice.frequency", "a frequency past the 16-bit register is a RangeError", "RangeError", () => synth6581.voice[3].frequency(highestHz + 1));
conformance.throws("instrument.synth6581.frequency-negative", "synth6581Voice.frequency", "a negative frequency is a RangeError", "RangeError", () => synth6581.voice[3].frequency(-1));
conformance.throws("instrument.synth6581.frequency-type", "synth6581Voice.frequency", "a frequency given as text is a TypeError", "TypeError", () => conformance.call(synth6581.voice[3], "frequency", "440"));

// pulseWidth(0 to 4,095).
conformance.returns("instrument.synth6581.pulse-most", "synth6581Voice.pulseWidth", "a pulse width of 4,095 is taken", () => synth6581.voice[1].pulseWidth(PULSE_MOST));
expectTracked("instrument.synth6581.pulse-low", "synth6581Voice.pulseWidth", "a pulse width of 4,095 writes 255 to voice1_pulse_width_low", () => synth6581.watch("voice1_pulse_width_low"), PULSE_MOST & BYTE);
expectTracked("instrument.synth6581.pulse-high", "synth6581Voice.pulseWidth", "a pulse width of 4,095 writes 15 to voice1_pulse_width_high", () => synth6581.watch("voice1_pulse_width_high"), PULSE_MOST >> BYTE_BITS);
conformance.returns("instrument.synth6581.pulse-zero", "synth6581Voice.pulseWidth", "a pulse width of 0 is taken", () => synth6581.voice[2].pulseWidth(0));
conformance.throws("instrument.synth6581.pulse-past", "synth6581Voice.pulseWidth", "a pulse width of 4,096 is a RangeError", "RangeError", () => synth6581.voice[2].pulseWidth(PULSE_MOST + 1));
conformance.throws("instrument.synth6581.pulse-negative", "synth6581Voice.pulseWidth", "a pulse width of -1 is a RangeError", "RangeError", () => synth6581.voice[2].pulseWidth(-1));
conformance.throws("instrument.synth6581.pulse-fraction", "synth6581Voice.pulseWidth", "a pulse width of 1.5 is a TypeError: the register takes a whole number", "TypeError", () => synth6581.voice[2].pulseWidth(1.5));

// The control register: waveform, gate, sync, ring and test each write it, keeping the bits the others last wrote.
conformance.returns("instrument.synth6581.waveform", "synth6581Voice.waveform", "a combined waveform, sawtooth with pulse, is taken", () => synth6581.voice[1].waveform({ sawtooth: true, pulse: true }));
conformance.returns("instrument.synth6581.gate", "synth6581Voice.gate", "gate(true) is taken", () => synth6581.voice[1].gate(true));
conformance.returns("instrument.synth6581.sync", "synth6581Voice.sync", "sync(true) is taken", () => synth6581.voice[1].sync(true));
conformance.returns("instrument.synth6581.ring", "synth6581Voice.ring", "ring(true) is taken", () => synth6581.voice[1].ring(true));
conformance.returns("instrument.synth6581.test-on", "synth6581Voice.test", "test(true) is taken", () => synth6581.voice[1].test(true));
conformance.returns("instrument.synth6581.test-off", "synth6581Voice.test", "test(false) is taken", () => synth6581.voice[1].test(false));
conformance.returns("instrument.synth6581.gate-off", "synth6581Voice.gate", "gate(false) is taken", () => synth6581.voice[1].gate(false));
expectTracked("instrument.synth6581.control", "synth6581Voice.waveform,synth6581Voice.gate,synth6581Voice.sync,synth6581Voice.ring,synth6581Voice.test", "each member keeps the bits the others last wrote: sawtooth, pulse, sync and ring stand, gate and test are off", () => synth6581.watch("voice1_control"), SAWTOOTH | PULSE | SYNC | RING);
conformance.throws("instrument.synth6581.gate-type", "synth6581Voice.gate", "gate given a number is a TypeError: it takes a boolean", "TypeError", () => conformance.call(synth6581.voice[2], "gate", 1));
// The model's copy of the registers is the chip's: a register set by name is one the members keep bits of.
conformance.returns("instrument.synth6581.control-by-name", "Device.set", "voice2_control set by name to pulse with gate is taken", () => synth6581.set("voice2_control", SET_CONTROL));
conformance.returns("instrument.synth6581.sync-after-set", "synth6581Voice.sync", "sync(true) after the register was set by name is taken", () => synth6581.voice[2].sync(true));
expectTracked("instrument.synth6581.control-kept-after-set", "synth6581Voice.sync,Device.set", "sync keeps the bits last written to the register by set: pulse, gate and sync", () => synth6581.watch("voice2_control"), SET_CONTROL | SYNC);

// envelope({ attack, decay, sustain, release }): the chip's 4-bit indices, each kept until given again.
conformance.returns("instrument.synth6581.envelope", "synth6581Voice.envelope", "an envelope of 15, 0, 15, 15 is taken", () => synth6581.voice[2].envelope({ attack: NIBBLE_MOST, decay: 0, sustain: NIBBLE_MOST, release: NIBBLE_MOST }));
conformance.returns("instrument.synth6581.envelope-decay", "synth6581Voice.envelope", "an envelope giving only decay is taken", () => synth6581.voice[2].envelope({ decay: 3 }));
expectTracked("instrument.synth6581.envelope-ad", "synth6581Voice.envelope", "attack stays 15 when only decay, 3, is given: 0xF3", () => synth6581.watch("voice2_attack_decay"), (NIBBLE_MOST << NIBBLE_BITS) | 3);
expectTracked("instrument.synth6581.envelope-sr", "synth6581Voice.envelope", "sustain and release 15 write 0xFF", () => synth6581.watch("voice2_sustain_release"), (NIBBLE_MOST << NIBBLE_BITS) | NIBBLE_MOST);
conformance.throws("instrument.synth6581.envelope-past", "synth6581Voice.envelope", "an attack of 16 is a RangeError", "RangeError", () => synth6581.voice[2].envelope({ attack: NIBBLE_MOST + 1 }));
conformance.throws("instrument.synth6581.envelope-negative", "synth6581Voice.envelope", "a release of -1 is a RangeError", "RangeError", () => synth6581.voice[2].envelope({ release: -1 }));

// filtered(on): the voice's routing bit, beside the resonance at 0x17.
conformance.returns("instrument.synth6581.filtered-1", "synth6581Voice.filtered", "voice 1 routed through the filter is taken", () => synth6581.voice[1].filtered(true));
conformance.returns("instrument.synth6581.filtered-3", "synth6581Voice.filtered", "voice 3 routed through the filter is taken", () => synth6581.voice[3].filtered(true));
conformance.returns("instrument.synth6581.resonance-most", "synth6581Filter.resonance", "a resonance of 15 is taken", () => synth6581.filter.resonance(NIBBLE_MOST));
expectTracked("instrument.synth6581.routing", "synth6581Voice.filtered,synth6581Filter.resonance,synth6581.filter", "routing bits for voices 1 and 3 and resonance 15 share 0x17: 0xF5", () => synth6581.watch("filter_resonance_routing"), (NIBBLE_MOST << NIBBLE_BITS) | 0b101);
conformance.throws("instrument.synth6581.resonance-past", "synth6581Filter.resonance", "a resonance of 16 is a RangeError", "RangeError", () => synth6581.filter.resonance(NIBBLE_MOST + 1));
conformance.throws("instrument.synth6581.resonance-negative", "synth6581Filter.resonance", "a resonance of -1 is a RangeError", "RangeError", () => synth6581.filter.resonance(-1));

// filter.cutoff(0 to 2,047): the low three bits at 0x15, the rest at 0x16.
conformance.returns("instrument.synth6581.cutoff-most", "synth6581Filter.cutoff", "a cutoff of 2,047 is taken", () => synth6581.filter.cutoff(CUTOFF_MOST));
expectTracked("instrument.synth6581.cutoff-low", "synth6581Filter.cutoff", "a cutoff of 2,047 writes its low three bits, 7", () => synth6581.watch("filter_cutoff_low"), CUTOFF_MOST & ((1 << CUTOFF_LOW_BITS) - 1));
expectTracked("instrument.synth6581.cutoff-high", "synth6581Filter.cutoff", "a cutoff of 2,047 writes its high eight bits, 255", () => synth6581.watch("filter_cutoff_high"), CUTOFF_MOST >> CUTOFF_LOW_BITS);
conformance.returns("instrument.synth6581.cutoff-zero", "synth6581Filter.cutoff", "a cutoff of 0 is taken", () => ntsc.filter.cutoff(0));
conformance.throws("instrument.synth6581.cutoff-past", "synth6581Filter.cutoff", "a cutoff of 2,048 is a RangeError", "RangeError", () => synth6581.filter.cutoff(CUTOFF_MOST + 1));

// filter.mode and volume share 0x18.
conformance.returns("instrument.synth6581.mode", "synth6581Filter.mode", "low pass with voice 3 off is taken", () => synth6581.filter.mode({ low: true, voice3Off: true }));
conformance.returns("instrument.synth6581.volume-most", "synth6581.volume", "a volume of 15 is taken", () => synth6581.volume(NIBBLE_MOST));
expectTracked("instrument.synth6581.mode-volume", "synth6581Filter.mode,synth6581.volume", "the mode bits and the volume share 0x18: low pass, voice 3 off, volume 15", () => synth6581.watch("filter_mode_volume"), LOW_PASS | VOICE3_OFF | NIBBLE_MOST);
conformance.returns("instrument.synth6581.volume-zero", "synth6581.volume", "a volume of 0 is taken", () => ntsc.volume(0));
conformance.throws("instrument.synth6581.volume-past", "synth6581.volume", "a volume of 16 is a RangeError", "RangeError", () => synth6581.volume(NIBBLE_MOST + 1));
conformance.throws("instrument.synth6581.volume-negative", "synth6581.volume", "a volume of -1 is a RangeError", "RangeError", () => synth6581.volume(-1));

// poke: the chip's own map, 0x00 to 0x18; a list keeps its order, and a second write to a control register in one list
// is ASID's `_second` write (S6581-11), applied after the first (S6581-15). A field is read by its identifier but its
// value is the register's last written byte (page-rules.md appendix A.1), so voice3_control and voice3_control_second,
// one register, both read the second write; had the list's order been lost, they would read the first.
conformance.returns("instrument.synth6581.poke", "synth6581.poke", "a byte poked to 0x0E is taken", () => synth6581.poke(VOICE3_FREQUENCY_LOW, POKED));
expectTracked("instrument.synth6581.poke-read", "synth6581.poke", "the byte poked to 0x0E is voice3_frequency_low", () => synth6581.watch("voice3_frequency_low"), POKED);
conformance.returns("instrument.synth6581.poke-list", "synth6581.poke", "a list writing voice 3's control register twice is taken", () => synth6581.poke([[VOICE3_CONTROL, FIRST_CONTROL], [VOICE3_CONTROL, SECOND_CONTROL]]));
expectTracked("instrument.synth6581.poke-register", "synth6581.poke", "voice3_control reads register 0x12's last written byte, the list's second write", () => synth6581.watch("voice3_control"), SECOND_CONTROL);
expectTracked("instrument.synth6581.poke-second", "synth6581.poke", "the list's second write to 0x12 is voice3_control_second, in order", () => synth6581.watch("voice3_control_second"), SECOND_CONTROL);
conformance.returns("instrument.synth6581.poke-last-address", "synth6581.poke", "address 0x18 is taken", () => ntsc.poke(LAST_ADDRESS, 0));
conformance.throws("instrument.synth6581.poke-past-address", "synth6581.poke", "address 0x19 is a RangeError", "RangeError", () => ntsc.poke(LAST_ADDRESS + 1, 0));
conformance.throws("instrument.synth6581.poke-negative-address", "synth6581.poke", "address -1 is a RangeError", "RangeError", () => ntsc.poke(-1, 0));
conformance.throws("instrument.synth6581.poke-past-value", "synth6581.poke", "a value of 256 is a RangeError", "RangeError", () => ntsc.poke(0, BYTE + 1));
conformance.throws("instrument.synth6581.poke-type", "synth6581.poke", "an address given as text is a TypeError", "TypeError", () => conformance.call(ntsc, "poke", "0", 0));

// raw.write: ASID's register data by identifier, 0 to REGISTER_IDS - 1.
conformance.ok("instrument.synth6581.raw-shape", "synth6581.raw", "the chip's raw is its register writes alone: it takes no MIDI", typeof synth6581.raw.write === "function" && conformance.read(synth6581.raw, "message") === undefined);
conformance.returns("instrument.synth6581.raw-write", "synth6581.raw.write", "a register write by ASID identifier 7 is taken", () => synth6581.raw.write({ [VOICE2_FREQUENCY_HIGH_ID]: RAW_WRITTEN }));
expectTracked("instrument.synth6581.raw-read", "synth6581.raw.write", "identifier 7 is voice2_frequency_high", () => synth6581.watch("voice2_frequency_high"), RAW_WRITTEN);
conformance.returns("instrument.synth6581.raw-last-id", "synth6581.raw.write", "identifier REGISTER_IDS - 1 is taken", () => ntsc.raw.write({ [REGISTER_IDS - 1]: 0 }));
conformance.throws("instrument.synth6581.raw-past-id", "synth6581.raw.write", "identifier REGISTER_IDS is a RangeError naming REGISTER_IDS", "RangeError", () => ntsc.raw.write({ [REGISTER_IDS]: 0 }), "REGISTER_IDS");
conformance.throws("instrument.synth6581.raw-past-value", "synth6581.raw.write", "a value of 256 is a RangeError", "RangeError", () => ntsc.raw.write({ 0: BYTE + 1 }));
conformance.throws("instrument.synth6581.raw-type", "synth6581.raw.write", "register writes given as null are a TypeError", "TypeError", () => conformance.call(ntsc.raw, "write", null));

// A voice's metered values (RULE-28 classes 5 and 6).
const stage = conformance.returns("instrument.synth6581.voice-watch", "synth6581Voice.watch", "voice 1 watches its envelopeStage", () => synth6581.voice[1].watch("envelopeStage"));
conformance.throws("instrument.synth6581.voice-watch-unknown", "synth6581Voice.watch", "a voice watching anything but envelopeStage or envelopeLevel is a TypeError", "TypeError", () => conformance.call(synth6581.voice[1], "watch", "voices"));

readTracked(
  "instrument.synth6581.read",
  () => {
    stage?.remove();
    synth6581.stop();
    ntsc.stop();
  },
  () => conformance.ok("instrument.synth6581.voice-watch-value", "synth6581Voice.watch,Watched.value", "a voice's envelope stage reads a whole number 0 to 4 (RULE-28)", stage !== undefined && Number.isInteger(stage.value) && stage.value >= 0 && stage.value <= 4, stage?.value),
);
conformance.finish();
