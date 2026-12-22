import { MathUtils, Vector3 } from "three";

// Keep the hopper below the skyline, with space above the near corner for type.
// Interpolating the shot also handles square tablets and resizable windows.
function overview(aspect, sorterTarget) {
  const wide = MathUtils.smoothstep(aspect, 0.65, 1.65);
  const target = sorterTarget
    .clone()
    .add(new Vector3(-0.6, 6.1, -0.5).lerp(new Vector3(-6, 5.25, -2.5), wide));
  const offset = new Vector3(-7, 12, 30).lerp(new Vector3(-19, 14, 39), wide);
  return { pos: target.clone().add(offset), target, fov: 48 - 6 * wide };
}

// Side views reveal moving parts. Approach screens more squarely to retain
// legibility, especially for the research page mounted on the table.
const exhibitOffsets = {
  identity: [-2.9, 3.6, 8.5],
  sorter: [2.7, 7.7, 9.4],
  experience: [-3.6, 4.5, 11.5],
  lab: [-6.3, 4.6, 10.9],
  skills: [-1.65, 2.75, 9.4],
  projects: [0.3, 2.15, 9.65],
  research: [1.7, 5.45, 6.45],
  achievements: [2.9, 3.4, 10.45],
  contact: [1.0, 2.45, 7.6],
};

export function compose(s, aspect, sorterTarget) {
  if (s.id === "opening") return overview(aspect, sorterTarget);
  const target = s.target.clone();
  const offset = s.offset.clone();
  if (exhibitOffsets[s.id]) offset.fromArray(exhibitOffsets[s.id]);
  // Pull back continuously rather than popping at the orientation breakpoint.
  const width = s.id === "projects" || s.id === "skills" ? 1.2 : 0.88;
  offset.multiplyScalar(MathUtils.clamp(width / aspect, 1, 2.95));
  return { pos: target.clone().add(offset), target, fov: s.fov };
}
