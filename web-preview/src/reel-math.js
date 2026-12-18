/** Compute the next exact reel detent while always spinning in one direction. */
export function reelFinish(start, next, index) {
  const tau = 2 * Math.PI;
  const desired = -next * Math.PI / 2;
  let delta = ((start - desired) % tau + tau) % tau;
  if (delta < 0.01) delta = 0;
  return start - delta - tau * Math.floor(2 + index * 0.4);
}
