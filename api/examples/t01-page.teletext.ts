/*! nt { "api": 3, "renderer": "teletext", "tick": 60, "keys": ["1", "2"], "pointer": "press" } */
// script-api.md section 5.8's page, on the revised teletext API: a title, an index, a band and a clock.
const tt = nt.teletext;
tt.page.put(1, 2, "HARBOUR NEWS", { foreground: "yellow", size: "double-height" }); // attributes in columns 0-1
tt.page.put(4, 1, "1 Shipping forecast", { foreground: "cyan" });
tt.page.put(5, 1, "2 Tide tables", { foreground: "cyan" });
const amber = tt.colourMap.define("amber", "#fa0");
tt.enhancement.fill(22, 0, 1, 40, { background: amber, foreground: 0 }); // X/26 non-spacing: no neighbour touched
tt.enhancement.put(3, 2, "Updated hourly", { foreground: "white", underline: true, flash: { mode: "invert", rate: "slow" } });
tt.control("forecast", 4, 1, 19, { label: "Shipping forecast" }); // hover and pressed looks are the receiver's
tt.on("pointerup", "forecast", () => nt.navigate("102"));
nt.addEventListener("keydown", (e) => {
  if (e.key === "1") { nt.navigate("102"); e.preventDefault(); }
  else if (e.key === "2") { nt.navigate("103"); e.preventDefault(); }
});
nt.addEventListener("tick", () => {
  tt.page.put(22, 31, new Date().toTimeString().slice(0, 8), { foreground: "white" });
});
