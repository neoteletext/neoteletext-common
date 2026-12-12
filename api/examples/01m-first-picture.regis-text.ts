/*! nt { "api": 3, "renderer": "regis" } */
// The ReGIS-text twin of 01m-first-picture.regis.ts (DEC-7818): the same picture and logic, written in ReGIS's own text
// through the `regis` template; both forms produce the same commands.
// Task 1, minimal variant, ReGIS: one drawing, P to the centre, W(I(Y)), and F(C[+120]): a filled circle.
nt.regis.drawing("sun", { contents: regis`P[480,270]W(I(Y))F(C[+120])` });
