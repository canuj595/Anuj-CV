/** All timings in seconds. Closing beats are anchored to the end so the duration can change. */
export const timeline = (duration: number) => ({
  fadeFromBlack: [0, 0.5],
  sealGlint: [0.5, 1.4],
  doors: [1.6, 3.3],
  camera: [1.6, 7.0],
  coupleIn: [2.5, 4.0],
  detailsIn: 2.9, // first detail line starts here
  detailsStep: 0.28,
  petals: duration - 5.2,
  glow: [duration - 5.0, duration - 2.5],
  tagline: [duration - 3.4, duration - 2.4],
  fadeOut: [duration - 0.9, duration],
});
