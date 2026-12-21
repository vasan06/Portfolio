import {
  MeshBasicMaterial,
  DoubleSide,
  DynamicDrawUsage,
  CylinderGeometry,
  Quaternion,
  Vector3,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Silhouette from skirt to crown. Slightly scalloped seams separate the fabric gores.
function envelope() {
  const profile = [
    [0.34, -2.3],
    [0.39, -2.08],
    [0.52, -1.91],
    [1.15, -1.15],
    [1.52, -0.57],
    [1.72, -0.04],
    [1.76, 0.4],
    [1.69, 0.84],
    [1.5, 1.22],
    [1.22, 1.51],
    [0.87, 1.72],
    [0.45, 1.84],
    [0, 1.88],
  ];
  const positions = [],
    colors = [],
    indices = [];
  const red = new Color("#dc3426"),
    cream = new Color("#fff3cf");
  const panels = 16,
    subdivisions = 6;
  for (let panel = 0; panel < panels; panel++) {
    for (let j = 0; j <= subdivisions; j++) {
      const t = j / subdivisions;
      const angle = ((panel + t) * Math.PI * 2) / panels;
      profile.forEach(([radius, y], row) => {
        const r = radius * (1 + 0.047 * Math.sin(Math.PI * t));
        positions.push(r * Math.cos(angle), y, r * Math.sin(angle));
        const color = panel % 2 && row > 1 && row < 11 ? cream : red;
        colors.push(color.r, color.g, color.b);
        if (row && j) {
          const i = positions.length / 3 - 1,
            prev = i - profile.length;
          indices.push(prev - 1, prev, i, prev - 1, i, i - 1);
        }
      });
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true }));
}

// Bake the gondola and its suspension into one draw call.
function gondola() {
  const pieces = [];
  const up = new Vector3(0, 1, 0);
  function rod(start, end, top, bottom, tint, sides = 8) {
    const axis = end.clone().sub(start);
    const part = new CylinderGeometry(top, bottom, axis.length(), sides);
    const mid = start.clone().lerp(end, 0.5);
    part.applyQuaternion(
      new Quaternion().setFromUnitVectors(up, axis.normalize()),
    );
    part.translate(mid.x, mid.y, mid.z);
    const color = new Color(tint);
    const rgb = new Float32BufferAttribute(
      new Float32Array(part.attributes.position.count * 3),
      3,
    );
    for (let i = 0; i < rgb.count; i++)
      rgb.setXYZ(i, color.r, color.g, color.b);
    part.setAttribute("color", rgb);
    pieces.push(part);
  }
  const center = (y) => new Vector3(0, y, 0);
  rod(center(-3.52), center(-3.08), 0.4, 0.32, "#ba743b");
  rod(center(-3.15), center(-3.07), 0.43, 0.43, "#623825");
  rod(center(-3.47), center(-3.42), 0.35, 0.35, "#75442b");
  rod(center(-2.34), center(-2.24), 0.38, 0.36, "#63372e");
  rod(center(-2.59), center(-2.35), 0.14, 0.1, "#fa9726");
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const radial = (r, y) => new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    rod(radial(0.37, -3.1), radial(0.34, -2.28), 0.02, 0.02, "#583229", 5);
    rod(radial(0.34, -2.28), radial(1.15, -1.12), 0.016, 0.016, "#7e4731", 5);
  }
  return new Mesh(
    mergeGeometries(pieces),
    new MeshStandardMaterial({ vertexColors: true }),
  );
}

// A small flock banks along one shared ellipse. Give each bird its own glide interval.
function flock(scene) {
  const formation = [
    [0, 0],
    [-1.5, 0.8],
    [1.8, -0.45],
    [-3, 0.12],
    [3.5, 0.4],
  ];
  const geometry = new BufferGeometry();
  const coords = new Float32BufferAttribute(
    new Float32Array(formation.length * 8 * 3),
    3,
  );
  coords.setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", coords);
  const triangles = [];
  for (let i = 0; i < formation.length; i++) {
    const base = i * 8;
    triangles.push(
      ...[0, 1, 2, 2, 1, 3, 3, 2, 4, 0, 1, 5, 5, 1, 6, 6, 5, 7].map(
        (n) => n + base,
      ),
    );
  }
  geometry.setIndex(triangles);
  const birds = new Mesh(
    geometry,
    new MeshBasicMaterial({ color: "#283742", side: DoubleSide }),
  );
  birds.name = "Swallows";
  birds.frustumCulled = false;
  scene.add(birds);

  return (t) => {
    for (let i = 0; i < formation.length; i++) {
      const [spread, rise] = formation[i];
      const a = 3.75 + t * 0.21 - Math.abs(spread) * 0.085;
      const x = (17 + spread) * Math.cos(a);
      const z = -7 + (10 + spread) * Math.sin(a);
      const y = 13 + rise + Math.sin(a * 2 + i * 0.2);
      const direction = Math.atan2(
        (10 + spread) * Math.cos(a),
        -(17 + spread) * Math.sin(a),
      );
      const dx = Math.cos(direction),
        dz = Math.sin(direction);
      const flap =
        Math.max(0, Math.sin(t * 1.6 + i)) * Math.sin(t * 15 + i) * 0.67;
      function point(index, f, side, height) {
        coords.setXYZ(
          i * 8 + index,
          x + f * dx - side * dz,
          y + height - side * 0.25,
          z + f * dz + side * dx,
        );
      }
      point(0, 0.24, 0, 0);
      point(1, -0.34, 0, 0);
      for (let wing = 0; wing < 2; wing++) {
        const n = 2 + wing * 3,
          sign = wing ? -1 : 1;
        point(n, 0.17, sign * 0.35, 0.12 + flap * 0.32);
        point(n + 1, -0.08, sign * 0.35, 0.12 + flap * 0.32);
        point(n + 2, -0.26, sign * 0.83 * Math.cos(flap), 0.04 + flap * 0.8);
      }
    }
    coords.needsUpdate = true;
  };
}

export function play(scene) {
  const balloon = new Group();
  balloon.name = "Alpine balloon";
  balloon.add(envelope(), gondola());
  scene.add(balloon);
  const fly = flock(scene);
  function tick(seconds, reduced) {
    const t = reduced ? 0 : seconds;
    fly(t);
    const wide = Math.min(1, Math.max(0, innerWidth / innerHeight - 0.65));
    balloon.position.set(
      5 + 19 * wide + 1.4 * Math.sin(t * 0.13),
      15 - 3 * wide + 0.6 * Math.sin(t * 0.43),
      -10 + 4 * wide,
    );
    balloon.rotation.set(
      0.04 * Math.cos(t * 0.45),
      t * 0.041,
      0.065 * Math.sin(t * 0.39),
    );
  }
  tick(0, true);
  return tick;
}
