/*! nt { "api": 3, "renderer": "teletext" } */
// The graphic equaliser, graphicequaliser: its ten bands in decibels, bands() and flat() (script-api.md section 3.5.7; DEC-8300 item 6)
// Ticks: 30

/** The effect's channel: above channel 0, which it hears and takes as an insert (EFX-2, EFX-4). */
const EFFECT_CHANNEL = 1;
/** GEQ-3: ten bands, each −12 to +12 whole decibels, 0 at the start, named by their ISO 266 centres. */
const BANDS = ["band_31_5", "band_63", "band_125", "band_250", "band_500", "band_1000", "band_2000", "band_4000", "band_8000", "band_16000"] as const;
const MOST_DECIBELS = 12;
/** A shape no start gives, one value a band, lowest first. */
const SHAPE = [-12, -9, -6, -3, 0, 1, 3, 6, 9, 12] as const;
/** A cut within the range for the record form. */
const CUT = -4;

const equaliser = nt.sound.channels[EFFECT_CHANNEL].start("graphicequaliser", { inputs: { 0: 127 }, take: [0] });
const described = equaliser.describe("band_1000");
conformance.equal("instrument.equaliser.describe", "Device.describe", "a band describes itself as −12 to +12 decibels starting at 0", [described.least, described.greatest, described.start, described.unit], [-MOST_DECIBELS, MOST_DECIBELS, 0, "decibels"]);
conformance.equal("instrument.equaliser.limits", "Sound.limits", "the card gives the equaliser's ten bands and its ±12 decibels", [nt.sound.limits.equaliserBands, nt.sound.limits.equaliserMostDecibels], [BANDS.length, MOST_DECIBELS]);
conformance.throws("instrument.equaliser.set-past", "Device.set", "a band past +12 decibels is a RangeError naming FIELD_RANGE", "RangeError", () => equaliser.set("band_63", MOST_DECIBELS + 1), "FIELD_RANGE");
conformance.throws("instrument.equaliser.set-below", "Device.set", "a band below −12 decibels is a RangeError naming FIELD_RANGE", "RangeError", () => equaliser.set("band_63", -MOST_DECIBELS - 1), "FIELD_RANGE");
conformance.throws("instrument.equaliser.bands-short", "graphicequaliser.bands", "an array of other than ten gains is a RangeError", "RangeError", () => equaliser.bands([0, 0, 0]));
conformance.throws("instrument.equaliser.bands-past", "graphicequaliser.bands", "a gain past +12 decibels in bands() is a RangeError", "RangeError", () => equaliser.bands([0, 0, 0, 0, 0, 0, 0, 0, 0, MOST_DECIBELS + 1]));
conformance.throws("instrument.equaliser.bands-unknown", "graphicequaliser.bands", "a band name the equaliser does not have is a TypeError", "TypeError", () => conformance.call(equaliser, "bands", { band_20000: 1 }));

conformance.returns("instrument.equaliser.bands", "graphicequaliser.bands", "bands() of ten gains is taken", () => equaliser.bands(SHAPE));
const watched = BANDS.map((band) => equaliser.watch(band));
conformance.after(1, "instrument.equaliser.read-1", () => {
  conformance.equal("instrument.equaliser.bands-read", "graphicequaliser.bands,Device.watch", "each band reads the decibels bands() gave it, lowest first", watched.map((one) => one.value), [...SHAPE]);
  conformance.returns("instrument.equaliser.record", "graphicequaliser.bands", "bands() of a record sets the bands it names", () => equaliser.bands({ band_250: CUT }));
  conformance.after(1, "instrument.equaliser.read-2", () => {
    const expected = SHAPE.map((gain, place) => (BANDS[place] === "band_250" ? CUT : gain));
    conformance.equal("instrument.equaliser.record-read", "graphicequaliser.bands", "a record leaves the bands it does not name unchanged", watched.map((one) => one.value), expected);
    conformance.returns("instrument.equaliser.flat", "graphicequaliser.flat", "flat() is taken", () => equaliser.flat());
    conformance.after(1, "instrument.equaliser.read-3", () => {
      conformance.equal("instrument.equaliser.flat-read", "graphicequaliser.flat", "after flat() every band reads 0 decibels", watched.map((one) => one.value), BANDS.map(() => 0));
      for (const one of watched) one.remove();
      nt.sound.channels[EFFECT_CHANNEL].stop();
      conformance.finish();
    });
  });
});
