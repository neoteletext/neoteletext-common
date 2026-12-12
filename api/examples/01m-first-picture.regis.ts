/*! nt { "api": 3, "renderer": "regis" } */
// Task 1, minimal variant, ReGIS: one drawing, P to the centre, W(I(Y)), and F(C[+120]): a filled circle.
nt.regis.drawing("sun", { contents: [{ position: [[480, 270]] }, { write: { foregroundIntensity: "Y" } }, { fill: [{ curve: { circle: { through: ["+120", null] } } }] }] });
