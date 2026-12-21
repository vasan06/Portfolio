import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  MeshStandardMaterial,
  MeshBasicMaterial,
  Raycaster,
  Vector2,
  Mesh,
  SphereGeometry,
  BoxGeometry,
  CanvasTexture,
  PlaneGeometry,
  TubeGeometry,
  CatmullRomCurve3,
  Box3,
  Group,
  Vector3,
  SRGBColorSpace,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import L from "../../world-assembly/revision/layout.json";
import { environment } from "./environment";
import { lighting } from "./lighting";
import { play } from "./play";
import { adaptive } from "./performance";
import { compose } from "./camera";
import { batch } from "./batch";
async function loadModel() {
  const response = await fetch(import.meta.env.BASE_URL + "world.glb.gz");
  if (!response.ok) throw Error("Model download failed");
  const bytes = await response.arrayBuffer();
  const buffer =
    new Uint8Array(bytes)[0] === 31
      ? await new Response(
          new Blob([bytes])
            .stream()
            .pipeThrough(new DecompressionStream("gzip")),
        ).arrayBuffer()
      : bytes;
  return new GLTFLoader().parseAsync(buffer, "");
}
export async function mountWorld(onChapter, onProfile) {
  const V = (p) => new Vector3(p[0], p[2], -p[1]),
    v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
  const stage = document.querySelector("#stage"),
    status = document.querySelector("#status"),
    live = document.querySelector("#live");
  if (!L || !stage) throw new Error("Missing world layout or stage");
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
    lerp = (a, b, t) => a + (b - a) * t,
    smooth = (t) => {
      t = clamp(t);
      return t * t * (3 - 2 * t);
    },
    mod = (a, n) => ((a % n) + n) % n;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = () =>
    innerWidth < 740 || (navigator.maxTouchPoints > 0 && innerWidth < 1000);
  const colors = [0x36aaff, 0x45d19b, 0xff953d, 0xe95167, 0xa88af0, 0xf3ca67];
  const labels = L.labels || [
    "Tools",
    "Skills",
    "Projects",
    "Achievements",
    "Research",
    "Contact",
  ];
  const nameKey = (s) => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const rng = (() => {
    let s = 837477;
    return () => {
      s = (1664525 * s + 1013904223) >>> 0;
      return s / 4294967296;
    };
  })();
  const links = {
    github: "https://github.com/vasan06/",
    linkedin: "https://www.linkedin.com/in/keerthivasan83-r-",
    mail: "mailto:keerthivasan83000@gmail.com",
  };
  const projects = [
    {
      name: "DayLoop",
      kind: "Personal · Web + Android",
      desc: "Productivity workspace",
      stack: "React · Firebase · offline workspace",
      repo: "Dayloop",
      flow: ["Plan", "Check in", "Review", "Sync"],
    },
    {
      name: "Modelora",
      kind: "Personal",
      desc: "Interactive machine-learning studio",
      stack: "Python · Flask · MongoDB · scikit-learn",
      repo: "Modelora",
      flow: ["Dataset", "Prepare", "Train", "Evaluate"],
    },
    {
      name: "Intelligent Log Forensics",
      kind: "Academic",
      desc: "ML-assisted log investigation",
      stack: "Flask · PostgreSQL · Python",
      repo: "Intelligent-Log-Forensics",
      flow: ["Log input", "Anomaly", "ATT&CK", "Report"],
    },
    {
      name: "Browser Blocker",
      kind: "Academic",
      desc: "Focused productivity utility",
      stack: "Technology stack not verified",
      repo: "browser-blocker",
      flow: ["Rules", "Validate", "Block", "Focus"],
    },
    {
      name: "Shared-AI",
      kind: "Personal · Automation",
      desc: "Personal AI workspace",
      stack: "FastAPI · WebSockets · MCP",
      repo: "Shared-ai",
      flow: ["Prompt", "Route", "Memory", "Stream"],
    },
    {
      name: "ChaoticClips",
      kind: "Personal",
      desc: "Local video segment editor",
      stack: "FastAPI · FFmpeg · yt-dlp",
      repo: "ChaoticClips",
      flow: ["Source", "Trim", "Render", "Export"],
    },
    {
      name: "Streamline Video Platform",
      kind: "Internship",
      desc: "Adaptive video streaming platform",
      stack: "Next.js · FastAPI · FFmpeg",
      repo: "Streamline-Video-Platform",
      flow: ["Upload", "Encode", "Stream", "Analyze"],
    },
    {
      name: "PinEngine",
      kind: "Personal · Automation",
      desc: "Pinterest draft and publishing studio",
      stack: "FastAPI · SQLite · Pillow",
      repo: "PinEngine",
      flow: ["Generate", "Review", "Queue", "Publish"],
    },
  ];
  const certs = [
    [
      "Machine Learning Terminology and Process",
      "AWS Training & Certification · 2026",
    ],
    ["Cloud Computing", "NPTEL · 2025"],
    ["Full Stack Fusion: React & Node", "PSG CAS · 2025"],
    ["Database Management Systems", "NPTEL · 2024"],
    [
      "Data Science Using Python",
      "Ethical Ltd. / Pravega · IISc Bangalore · 2024",
    ],
    ["Java for Android", "Coursera · 2025"],
  ];
  let renderer;
  try {
    renderer = new WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
  } catch (e) {
    if (status)
      status.textContent =
        "WebGL is unavailable. Open in a current browser with hardware acceleration.";
    const f = document.querySelector("#fallback");
    if (f) f.hidden = false;
    throw e;
  }
  renderer.setSize(innerWidth, innerHeight);
  stage.appendChild(renderer.domElement);
  const can = renderer.domElement;
  can.tabIndex = 0;
  can.style.touchAction = "none";
  can.style.display = "block";
  can.setAttribute(
    "aria-label",
    "Engineering portfolio. Scroll or swipe through the miniature world. Arrow keys travel, Home for opening, P for projects, C for contact, R for a random category. Select physical objects by clicking or tapping.",
  );
  const scene = new Scene();
  const sky = environment(scene),
    light = lighting(scene, renderer),
    balloon = play(scene),
    adjust = adaptive(renderer);
  const cam = new PerspectiveCamera(40, innerWidth / innerHeight, 0.06, 210);
  const controls = new OrbitControls(cam, can);
  controls.enableDamping = true;
  controls.dampingFactor = 0.1;
  controls.enableZoom = true;
  controls.enablePan = false;
  controls.enableRotate = true;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = 1.51;
  controls.minDistance = 2.8;
  controls.maxDistance = 120;
  const mat = (c, metal = 0, rough = 0.5) =>
    new MeshStandardMaterial({ color: c, metalness: metal, roughness: rough });
  const cyan = new MeshBasicMaterial({ color: 0x45deff, toneMapped: false }),
    brass = mat(0xd6a85b, 0.79, 0.24),
    dark = mat(0x18323c, 0.58, 0.31);
  const invisible = new MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    transparent: true,
    opacity: 0,
  });
  const pickables = [],
    surf = {};
  const ray = new Raycaster(),
    ndc = new Vector2();
  const state = {
    ready: false,
    stage: "opening",
    project: 0,
    skill: 0,
    identity: 0,
    cert: 0,
    draw: null,
    draws: 0,
    landed: 0,
    collisions: 0,
    wallContacts: 0,
    physicsSteps: 0,
    gearA: 0,
    gearB: 0,
    armPhase: "idle",
    payloadPlaced: false,
    liftHeight: 0,
    coreDistance: 0,
    fps: 0,
    drawCalls: 0,
    triangles: 0,
  };
  function announce(t) {
    if (live) live.textContent = t;
  }
  function mesh(g, m, p, parent = scene, shadow = true) {
    const o = new Mesh(g, m);
    if (p) o.position.copy(p);
    o.castShadow = shadow;
    o.receiveShadow = shadow;
    parent.add(o);
    return o;
  }
  function sphere(r, m, p, parent = scene, shadow = true) {
    return mesh(new SphereGeometry(r, 24, 16), m, p, parent, shadow);
  }
  function box(w, h, d, m, p, parent = scene, shadow = true) {
    return mesh(new BoxGeometry(w, h, d), m, p, parent, shadow);
  }
  function clickable(o, act) {
    o.userData.action = act;
    pickables.push(o);
    return o;
  }
  function hitBox(act, p, size) {
    return clickable(box(...size, invisible, p, scene, false), act);
  }
  function canvasTex(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = Math.min(12, renderer.capabilities.getMaxAnisotropy());
    return { c, ctx, tex, w, h };
  }
  function makeSurface(id, p, w, h, tw, th, flat = false) {
    const s = canvasTex(tw, th);
    s.mesh = mesh(
      new PlaneGeometry(w, h),
      new MeshBasicMaterial({ map: s.tex, toneMapped: false }),
      p,
      scene,
      false,
    );
    if (flat) s.mesh.rotation.x = -Math.PI / 2;
    s.mesh.name = "Physical screen " + id;
    surf[id] = s;
    clickable(s.mesh, id);
    return s;
  }
  function fit(g, s, x, y, max, size = 35, c = "#e7f1ee", weight = "600") {
    g.font = weight + " " + size + "px Arial";
    while (g.measureText(s).width > max && size > 13) {
      size--;
      g.font = weight + " " + size + "px Arial";
    }
    g.fillStyle = c;
    g.fillText(s, x, y);
  }
  function roundRect(g, x, y, w, h, r = 6) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
  }
  function line(g, x, y, a, b, c = "#476b72", w = 2) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(a, b);
    g.stroke();
  }
  function baseScreen(s, top, title, sub) {
    let { ctx: g, w, h } = s;
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#071c25";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#153943";
    g.fillRect(0, 0, w, 9);
    fit(g, top.toUpperCase(), 30, 48, w - 60, 24, "#7ed7db", "600");
    fit(g, title, 30, 106, w - 60, 54, "#f1f7ed");
    if (sub) fit(g, sub, 30, 144, w - 60, 29, "#a6c1c3", "400");
    line(g, 30, 163, w - 30, 163, "#28434e");
  }
  function titleText(g, x, y, s, w) {
    fit(g, s, x, y, w, 25, "#8ccfcb");
  }
  function drawProject() {
    const s = surf.project;
    if (!s) return;
    const p = projects[state.project],
      { ctx: g, w, h } = s;
    baseScreen(s, p.kind, p.name, p.desc);
    const n = state.project;
    if (n === 0) {
      titleText(g, 36, 207, "TODAY / DEMO", 480);
      const tasks = [
        "Plan sprint",
        "Review code",
        "Study system design",
        "Update notes",
      ];
      tasks.forEach((t, i) => {
        g.strokeStyle = i < 2 ? "#55cbb2" : "#467079";
        g.lineWidth = 2;
        g.strokeRect(37, 232 + i * 45, 23, 23);
        if (i < 2) {
          line(g, 40, 244 + i * 45, 47, 251 + i * 45, "#70e3ba", 3);
          line(g, 47, 251 + i * 45, 57, 236 + i * 45, "#70e3ba", 3);
        }
        fit(g, t, 78, 251 + i * 45, 455, 25, "#d9eae6", "400");
      });
      titleText(g, 592, 207, "HABIT HISTORY / SAMPLE", 520);
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 14; i++) {
          g.fillStyle = ["#15373f", "#28545b", "#438d8d", "#6db9b0", "#a1d7c6"][
            (i * 11 + r * 7 + i * r) % 5
          ];
          g.fillRect(594 + i * 35, 236 + r * 38, 29, 30);
        }
    } else if (n === 1) {
      titleText(g, 36, 210, "DATASET WORKSPACE", 490);
      ["feature_01", "feature_02", "feature_03", "target"].forEach((q, i) => {
        g.fillStyle = i % 2 ? "#123741" : "#102930";
        g.fillRect(36, 229 + i * 37, 493, 35);
        fit(g, q, 52, 253 + i * 37, 460, 22, "#dce7e5", "400");
      });
      titleText(g, 595, 210, "TRAINING PIPELINE", 520);
      ["Prepare data", "Select estimator", "Evaluate output"].forEach(
        (x, i) => {
          const y = 232 + i * 51;
          g.fillStyle = ["#295460", "#245e65", "#236f67"][i];
          g.fillRect(595, y, 520, 41);
          fit(g, x, 611, y + 28, 490, 23, "#e1f2eb");
        },
      );
    } else if (n === 2) {
      titleText(g, 36, 208, "LOG STREAM / EXAMPLE", 650);
      [
        "GET /signin  401",
        "POST /api/auth  403",
        "GET /dashboard  200",
        "GET /admin  403",
      ].forEach((q, i) => {
        g.fillStyle = i === 1 || i === 3 ? "#482f34" : "#122e38";
        g.fillRect(36, 229 + i * 38, 635, 35);
        fit(g, q, 52, 253 + i * 38, 610, 24, "#dce9e9", "400");
      });
      titleText(g, 717, 208, "INVESTIGATION", 400);
      ["ML ensemble", "ATT&CK mapping", "Incident report"].forEach((x, i) => {
        g.fillStyle = "#163d4b";
        g.fillRect(717, 229 + i * 50, 400, 43);
        fit(g, x, 734, 258 + i * 50, 376, 22, "#d9f1e9");
      });
    } else if (n === 5) {
      titleText(g, 36, 208, "SOURCE / CLIP / EXPORT", 1050);
      g.fillStyle = "#0e3543";
      g.fillRect(36, 231, 1080, 72);
      for (let i = 0; i < 12; i++) {
        g.fillStyle = ["#52686b", "#2e6278", "#507e8b", "#26616b"][i % 4];
        g.fillRect(39 + i * 89, 234, 84, 65);
        line(g, 51 + i * 89, 277, 112 + i * 89, 247, "#739298", 3);
      }
      g.strokeStyle = "#5ae7d8";
      g.lineWidth = 4;
      g.strokeRect(216, 225, 353, 84);
      g.fillStyle = "#1c494b";
      g.fillRect(36, 326, 1080, 39);
      g.fillStyle = "#4bbaad";
      g.fillRect(216, 326, 353, 39);
      fit(
        g,
        "Selected segment → FFmpeg rendering",
        42,
        403,
        1070,
        27,
        "#bed8d6",
      );
    } else if (n === 6) {
      titleText(g, 36, 208, "ADAPTIVE STREAMING", 1060);
      ["Video input", "HLS encoding", "Adaptive bitrate", "Playback"].forEach(
        (x, i) => {
          const xx = 36 + i * 279;
          g.fillStyle = i % 2 ? "#163c49" : "#174f5c";
          g.fillRect(xx, 233, 253, 115);
          fit(g, x, xx + 15, 284, 223, 25, "#dcece8");
          for (let j = 0; j < 3; j++)
            g.fillRect(xx + 19, 303 + j * 10, 75 + j * 42, 4);
          g.fillStyle = "#5dcbb6";
          g.fillRect(xx + 19, 317, 180, 7);
          if (i < 3) line(g, xx + 253, 290, xx + 276, 290, "#52b6c4", 3);
        },
      );
    } else {
      titleText(g, 36, 208, "SYSTEM WORKFLOW", 1060);
      p.flow.forEach((t, i) => {
        let x = 36 + i * 279;
        g.fillStyle = ["#174c59", "#1e5360", "#235e62", "#296460"][i];
        g.beginPath();
        g.moveTo(x, 231);
        g.lineTo(x + 241, 231);
        g.lineTo(x + 258, 292);
        g.lineTo(x + 241, 354);
        g.lineTo(x, 354);
        g.closePath();
        g.fill();
        fit(g, t, x + 20, 282, 218, 28);
        fit(
          g,
          ["INPUT", "PROCESS", "VALIDATE", "OUTPUT"][i],
          x + 20,
          320,
          215,
          19,
          "#95cdca",
        );
        if (i < 3) line(g, x + 258, 292, x + 278, 292, "#55d4d4", 3);
      });
    }
    line(g, 30, 430, w - 30, 430, "#36545a");
    fit(g, p.stack, 36, 465, w - 70, 24, "#a6cace", "400");
    fit(g, "PREV   ‹", 36, h - 20, 240, 25, "#9cdeda");
    fit(g, "SOURCE  ↗", w / 2 - 85, h - 20, 280, 27, "#8aead7");
    fit(g, "NEXT   ›", w - 177, h - 20, 154, 25, "#9cdeda");
    s.tex.needsUpdate = true;
  }
  function drawSkill() {
    const s = surf.skill;
    if (!s) return;
    const { ctx: g, w, h } = s;
    const groups = [
      [
        "Core development",
        ["Python", "JavaScript", "C", "HTML / CSS", "Flask", "REST APIs"],
      ],
      [
        "Cloud & DevOps",
        [
          "Git / GitHub",
          "AWS cloud",
          "API Gateway",
          "EC2 / Lambda",
          "IAM / S3",
          "DynamoDB",
        ],
      ],
      [
        "Data & ML",
        [
          "scikit-learn",
          "Pandas",
          "NumPy",
          "Matplotlib",
          "PostgreSQL",
          "MongoDB",
        ],
      ],
      [
        "Working skills",
        [
          "Problem solving",
          "Debugging",
          "Research",
          "Collaboration",
          "Learning",
          "Communication",
        ],
      ],
    ];
    const a = groups[state.skill];
    baseScreen(s, "SKILL STACK", a[0], "Tap to explore");
    a[1].forEach((t, i) => {
      const y = 218 + i * 108;
      g.fillStyle = "#14343f";
      g.fillRect(29, y, 542, 79);
      g.fillStyle = ["#7fd0d4", "#a8cf84", "#e5ad69", "#b6abe4"][state.skill];
      g.fillRect(29, y, 7, 79);
      fit(g, t, 56, y + 52, 488, 39, "#e8f3ef", "500");
    });
    fit(
      g,
      "‹   " + (state.skill + 1) + " / 4   ›",
      34,
      h - 31,
      520,
      31,
      "#9ed7d3",
    );
    s.tex.needsUpdate = true;
  }
  function drawIdentity() {
    const s = surf.identity;
    if (!s) return;
    const { ctx: g, w, h } = s;
    const p = [
      [
        "KEERTHIVASAN R",
        "Software Systems Student",
        "Building what I find missing.",
      ],
      [
        "M.Sc. SOFTWARE SYSTEMS",
        "PSG College of Arts & Science",
        "Integrated · 2023 – 2028 · CGPA 8.4+",
      ],
      [
        "ASSOCIATE SOFTWARE ENGINEER INTERN",
        "SoftMania Technologies",
        "Jun – Sep 2026 · Client portal / scheduling",
      ],
    ][state.identity];
    g.fillStyle = "#0c2633";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#5fc3bb";
    g.fillRect(0, 0, w, 8);
    fit(g, p[0], 22, 71, w - 44, 44);
    fit(g, p[1], 22, 127, w - 44, 31, "#b3d7d4");
    fit(g, p[2], 22, 180, w - 44, 25, "#d8e8e4", "400");
    fit(
      g,
      "‹  " + (state.identity + 1) + " / 3   ›",
      22,
      h - 18,
      w - 44,
      20,
      "#6cc4c4",
    );
    s.tex.needsUpdate = true;
  }
  function drawCloud() {
    const s = surf.cloud;
    if (!s) return;
    const { ctx: g, w, h } = s;
    g.fillStyle = "#09242e";
    g.fillRect(0, 0, w, h);
    fit(g, "SOFTWARE", 24, 54, w - 48, 35, "#a9d6d2");
    fit(g, "ENGINEERING", 24, 99, w - 48, 37);
    line(g, 24, 117, w - 24, 117, "#3e6774");
    fit(g, "SOFTMANIA", 24, 173, w - 48, 43);
    fit(g, "2026 · INTERNSHIP", 24, 215, w - 48, 22, "#7fbbb9");
    [
      "Verification",
      "Session scheduling",
      "Eligibility checks",
      "Retries and records",
    ].forEach((x, i) => {
      g.fillStyle = "#174350";
      g.fillRect(24, 253 + i * 61, w - 48, 46);
      fit(g, x, 36, 284 + i * 61, w - 72, 25, "#d3f1ea");
    });
    s.tex.needsUpdate = true;
  }
  function drawResearch() {
    const s = surf.research;
    if (!s) return;
    const { ctx: g, w, h } = s;
    g.fillStyle = "#f4e8d0";
    g.fillRect(0, 0, w, h);
    fit(g, "RESEARCH PAPER", 22, 35, w - 44, 22, "#3d6d6a");
    fit(g, "Quantum Computing's Role", 22, 84, w - 44, 36, "#1f3338");
    fit(g, "in Advancing DevOps Automation", 22, 126, w - 44, 29, "#243f41");
    fit(g, "and CI/CD Pipelines", 22, 163, w - 44, 30, "#243f41");
    line(g, 22, 182, w - 22, 182, "#af9f84");
    fit(g, "IJRPR · Vol. 7, Issue 3 · 2026", 22, 219, w - 44, 23, "#3b5756");
    s.tex.needsUpdate = true;
  }
  function drawWireless() {
    const s = surf.wireless;
    if (!s) return;
    const { ctx: g, w, h } = s;
    g.fillStyle = "#0b2834";
    g.fillRect(0, 0, w, h);
    fit(g, "CONNECT", 18, 47, w - 36, 36, "#c1f0e3");
    fit(g, "GitHub  ·  LinkedIn  ·  Email", 18, 88, w - 36, 26, "#b9d6ce");
    fit(g, "Tap to open contact", 18, h - 17, w - 36, 20, "#80bbba");
    s.tex.needsUpdate = true;
  }
  /* Exact centerline sampling; every metre is integrated in a fixed simulation step. */
  function smoothPath(points, n = 10) {
    const ps = points.map((p) => (p instanceof Vector3 ? p.clone() : V(p)));
    if (ps.length < 3) return ps;
    let a = [];
    for (let i = 0; i < ps.length - 1; i++) {
      let p0 = ps[Math.max(0, i - 1)],
        p1 = ps[i],
        p2 = ps[i + 1],
        p3 = ps[Math.min(ps.length - 1, i + 2)];
      for (let j = 0; j < n; j++) {
        const t = j / n,
          t2 = t * t,
          t3 = t2 * t;
        let x = p1
          .clone()
          .multiplyScalar(2)
          .addScaledVector(p2.clone().sub(p0), t)
          .addScaledVector(
            p0
              .clone()
              .multiplyScalar(2)
              .addScaledVector(p1, -5)
              .addScaledVector(p2, 4)
              .sub(p3),
            t2,
          )
          .addScaledVector(
            p0
              .clone()
              .negate()
              .addScaledVector(p1, 3)
              .addScaledVector(p2, -3)
              .add(p3),
            t3,
          )
          .multiplyScalar(0.5);
        a.push(x);
      }
    }
    a.push(ps.at(-1));
    return a;
  }
  class Rail {
    constructor(points, sample = true) {
      this.points = (
        sample
          ? smoothPath(points)
          : points.map((p) => (p instanceof Vector3 ? p.clone() : V(p)))
      ).filter((p, i, a) => !i || p.distanceToSquared(a[i - 1]) > 1e-8);
      this.cum = [0];
      for (let i = 1; i < this.points.length; i++)
        this.cum.push(
          this.cum.at(-1) + this.points[i].distanceTo(this.points[i - 1]),
        );
      this.length = this.cum.at(-1) || 0;
    }
    at(d) {
      d = clamp(d, 0, this.length);
      let lo = 0,
        hi = this.cum.length - 1;
      while (hi - lo > 1) {
        let m = (lo + hi) >> 1;
        if (this.cum[m] < d) lo = m;
        else hi = m;
      }
      return this.points[lo]
        .clone()
        .lerp(
          this.points[hi] || this.points[lo],
          (d - this.cum[lo]) /
            Math.max(0.00001, (this.cum[hi] || 0) - this.cum[lo]),
        );
    }
    tangent(d) {
      return this.at(Math.min(this.length, d + 0.045))
        .sub(this.at(Math.max(0, d - 0.045)))
        .normalize();
    }
    nearest(p) {
      let b = Infinity,
        d = 0;
      for (let i = 0; i < this.points.length; i++) {
        const q = p.distanceToSquared(this.points[i]);
        if (q < b) {
          b = q;
          d = this.cum[i];
        }
      }
      return d;
    }
    segment(a, b, wrap = false) {
      let p = [this.at(a)],
        step = b >= a ? 1 : -1;
      if (wrap && b < a) {
        let q = this.segment(a, this.length, false);
        q.push(...this.segment(0, b, false));
        return q;
      }
      if (step > 0) {
        for (let i = 0; i < this.cum.length; i++)
          if (this.cum[i] > a && this.cum[i] < b)
            p.push(this.points[i].clone());
      } else {
        for (let i = this.cum.length - 1; i >= 0; i--)
          if (this.cum[i] < a && this.cum[i] > b)
            p.push(this.points[i].clone());
      }
      p.push(this.at(b));
      return p;
    }
  }
  const mainRail = new Rail(
      L.sampledMainPath || L.mainPath || L.path,
      !L.sampledMainPath,
    ),
    identityRail = new Rail(
      L.sampledIdentityPath || L.identityPath,
      !L.sampledIdentityPath,
    );
  const routes = L.routes.map((p) => new Rail(p, false)),
    hubCenter = V(L.hopper),
    shift = (p, o) => V(p.map((x, i) => x + (o?.[i] || 0)));
  const sorterTarget = V(L.hub.focus),
    identityFocus = V(L.identity.focus),
    skillsFocus = V(L.finals.mobile),
    projectFocus = V(L.finals.analytics),
    researchFocus = V(L.finals.research),
    reactorFocus = V([17.57, 21.32, 9.4]),
    contactFocus = V(L.finals.wireless);
  const stages = [
    {
      id: "opening",
      label: "World overview",
      target: v(1.1, 3.4, -7.6),
      offset: v(8, 34, 43),
      fov: 39,
      rail: null,
    },
    {
      id: "identity",
      label: "About and education",
      target: identityFocus.clone().add(v(0.9, -0.05, 0.25)),
      offset: v(-2.0, 4.5, 8.3),
      fov: 36,
      rail: "identity",
    },
    {
      id: "sorter",
      label: "Ball sorter navigation",
      target: sorterTarget.clone().add(v(0, 0.3, -0.3)),
      offset: v(0.8, 6.8, 10.3),
      fov: 38,
      rail: "hub",
    },
    {
      id: "experience",
      label: "Internship and engineering experience",
      target: V([-12.7, 11.1, 4.23]),
      offset: v(-2.7, 4.8, 11.4),
      fov: 37,
      socket: L.destinations[0].socket,
    },
    {
      id: "lab",
      label: "Engineering and automation lab",
      target: V([0.7, 22.0, 7.3]),
      offset: v(-4.8, 4.2, 11.8),
      fov: 37,
      socket: L.destinations[1].socket,
    },
    {
      id: "skills",
      label: "Languages, tools and skills",
      target: skillsFocus.clone().add(v(1.4, -0.3, 0)),
      offset: v(-1, 3.7, 9.3),
      fov: 36,
      socket: [10.6, -4.22, 2.82],
    },
    {
      id: "projects",
      label: "Project demonstrations",
      target: projectFocus.clone().add(v(0, -0.1, 0.3)),
      offset: v(0.6, 3.1, 9.4),
      fov: 36,
      socket: L.destinations[2].socket,
    },
    {
      id: "research",
      label: "Research and publications",
      target: researchFocus.clone().add(v(-0.3, 0.25, 0.15)),
      offset: v(2.6, 4.0, 7.0),
      fov: 35,
      socket: L.destinations[4].socket,
    },
    {
      id: "achievements",
      label: "Certifications and contributions",
      target: reactorFocus,
      offset: v(4.0, 3.7, 10),
      fov: 36,
      socket: L.destinations[3].socket,
    },
    {
      id: "contact",
      label: "Contact and profiles",
      target: contactFocus.clone().add(v(0.15, 0.1, 0)),
      offset: v(1.5, 3.1, 7.4),
      fov: 35,
      socket: L.destinations[5].socket,
    },
  ];
  for (const s of stages)
    s.d = s.socket ? mainRail.nearest(V(s.socket)) : s.rail === "hub" ? 0 : 0;
  const stageIndex = (id) => {
    const alias = {
      skill: "skills",
      project: "projects",
      achievement: "achievements",
      education: "identity",
      arm: "lab",
    };
    return stages.findIndex((s) => s.id === (alias[id] || id));
  };
  const catStage = [
    "experience",
    "skills",
    "projects",
    "achievements",
    "research",
    "contact",
  ];
  function transportRoute(idx) {
    const s = stages[stageIndex(catStage[idx])],
      branch = new Rail(L.branchPaths[idx]);
    const q = identityRail.nearest(branch.points.at(-1));
    return new Rail(
      [
        ...branch.points,
        ...identityRail.segment(q, identityRail.length),
        ...mainRail.segment(0, s.d),
      ],
      false,
    );
  }
  const transportRoutes = L.branchPaths.map((_, i) => transportRoute(i));
  function interRoute(a, b) {
    const first =
        a.rail === "identity"
          ? identityRail.segment(
              Math.max(0, identityRail.length * 0.03),
              identityRail.length,
            )
          : a.id === "opening"
            ? [identityRail.at(0)]
            : [mainRail.at(a.d)],
      last =
        b.rail === "identity"
          ? identityRail.segment(identityRail.length, 0)
          : [mainRail.at(b.d)];
    let da = a.rail === "identity" || a.id === "opening" ? 0 : a.d,
      db = b.rail === "identity" ? 0 : b.d;
    const d0 = mod(db - da, mainRail.length),
      d1 = mod(da - db, mainRail.length);
    let path;
    if (a === b || Math.abs(da - db) < 0.001) path = [mainRail.at(da)];
    else if (d0 <= d1) path = mainRail.segment(da, db, true);
    else
      path =
        da >= db
          ? mainRail.segment(da, db)
          : [
              ...mainRail.segment(da, 0),
              ...mainRail.segment(mainRail.length, db),
            ];
    return new Rail([...first, ...path, ...last], false);
  }
  const transit = stages.map((a, i) =>
    interRoute(a, stages[Math.min(i + 1, stages.length - 1)]),
  );
  let model = null,
    dynamicReady = false;
  const originals = new Map(),
    byKey = new Map();
  function find(n) {
    return model?.getObjectByName(n) || byKey.get(nameKey(n)) || null;
  }
  function parentToWorld(o) {
    if (!o) return;
    scene.updateMatrixWorld(true);
    scene.attach(o);
  }
  let core,
    coreLamp,
    coreTint,
    coreVelocity = 0,
    coreAngle = 0,
    lastCorePos = null;
  const capsuleRadius = 0.125;
  function buildCore() {
    core = find("Hero • data capsule") || find("Hero data capsule");
    if (core) {
      parentToWorld(core);
      core.scale.multiplyScalar(1.0);
      coreTint = core.isMesh ? core.material : null;
    } else {
      core = new Group();
      scene.add(core);
      const shell = mat(0x429dc1, 0.62, 0.21);
      sphere(0.13, shell, v(), core, true);
      coreTint = shell;
      const ringPoints = [];
      for (let i = 0; i < 25; i++) {
        let a = (i * Math.PI * 2) / 24;
        ringPoints.push(v(0.134 * Math.cos(a), 0.134 * Math.sin(a), 0));
      }
      const r = mesh(
        new TubeGeometry(
          new CatmullRomCurve3(ringPoints, true),
          48,
          0.013,
          6,
          true,
        ),
        brass,
        v(),
        core,
        false,
      );
      r.rotation.y = Math.PI / 3;
    }
    coreLamp = sphere(
      0.065,
      new MeshBasicMaterial({ color: 0x9cfaff, toneMapped: false }),
      v(),
      core,
      false,
    );
    core.position.copy(mainRail.at(0));
    lastCorePos = core.position.clone();
    core.visible = true;
  }
  function roll(o, p, last, r) {
    if (last) {
      const delta = p.clone().sub(last),
        dist = delta.length();
      if (dist > 1e-6 && dist < 1.2) {
        let axis = v(0, 1, 0).cross(delta).normalize();
        if (axis.lengthSq() < 0.001) axis = v(1, 0, 0);
        o.rotateOnWorldAxis(axis, dist / r);
      }
    }
    o.position.copy(p);
  }
  function placeCore(p) {
    if (!core) return;
    roll(core, p, lastCorePos, capsuleRadius);
    lastCorePos = p.clone();
  }
  let hopper = [],
    slotBalls = Array(6).fill(null),
    burst = null,
    run = null,
    drawBag = [],
    simT = 0,
    auto = { s: 0, v: 0 },
    arm = null,
    lift = null,
    photons = [],
    reels = [],
    reelTargets = [],
    gearPhase = 0,
    fuseSparks = [];
  const hopperR = 0.13,
    bowlY = 2.92,
    bowlTop = 4.02;
  function bowlRadius(y) {
    return lerp(0.23, 1.04, clamp((y - bowlY) / (bowlTop - bowlY)));
  }
  function hopperPhysics(h) {
    if (!hopper.length) return;
    for (const b of hopper) {
      if (b.disabled) continue;
      b.velocity.y -= 9.81 * h;
      b.velocity.multiplyScalar(Math.exp(-0.35 * h));
      const p = b.o.position.clone().addScaledVector(b.velocity, h);
      const rel = p.clone().sub(hubCenter),
        rad = Math.hypot(rel.x, rel.z),
        bottom = bowlY + hopperR;
      if (p.y < bottom) {
        p.y = bottom;
        if (b.velocity.y < 0) b.velocity.y *= -0.34;
        b.velocity.x *= 0.85;
        b.velocity.z *= 0.85;
        state.wallContacts++;
      }
      const maxR = Math.max(0.035, bowlRadius(p.y) - hopperR);
      if (rad > maxR && p.y < bowlTop + hopperR) {
        const nx = rel.x / (rad || 1),
          nz = rel.z / (rad || 1);
        p.x = hubCenter.x + nx * maxR;
        p.z = hubCenter.z + nz * maxR;
        const vn = b.velocity.x * nx + b.velocity.z * nz;
        if (vn > 0) {
          b.velocity.x -= nx * vn * 1.45;
          b.velocity.z -= nz * vn * 1.45;
          b.velocity.y += Math.abs(vn) * 0.18;
        }
        state.wallContacts++;
      }
      if (p.y > bowlTop + 0.35) {
        p.y = bowlTop + 0.35;
        if (b.velocity.y > 0) b.velocity.y *= -0.28;
      }
      roll(b.o, p, b.o.position.clone(), hopperR);
    }
    for (let i = 0; i < hopper.length; i++)
      for (let j = i + 1; j < hopper.length; j++) {
        const a = hopper[i],
          b = hopper[j];
        if (a.disabled || b.disabled) continue;
        let d = b.o.position.clone().sub(a.o.position),
          len = d.length();
        const min = hopperR * 2;
        if (len >= min) continue;
        let n =
            len > 0.0001
              ? d.multiplyScalar(1 / len)
              : v(Math.cos(i + j), 0, Math.sin(i + j)),
          ov = (min - len) * 0.5 + 0.0002;
        a.o.position.addScaledVector(n, -ov);
        b.o.position.addScaledVector(n, ov);
        const rv = b.velocity.clone().sub(a.velocity).dot(n);
        if (rv < 0) {
          const imp = (-(1 + 0.42) * rv) / 2;
          a.velocity.addScaledVector(n, -imp);
          b.velocity.addScaledVector(n, imp);
        }
        state.collisions++;
      }
    // Correct contact projections again after pair resolution to prevent a sphere through a taper or bottom.
    for (const b of hopper) {
      if (b.disabled) continue;
      let p = b.o.position;
      p.y = Math.max(bowlY + hopperR, p.y);
      let dx = p.x - hubCenter.x,
        dz = p.z - hubCenter.z,
        d = Math.hypot(dx, dz),
        lim = Math.max(0.035, bowlRadius(p.y) - hopperR);
      if (d > lim && p.y < bowlTop + 0.13) {
        p.x = hubCenter.x + (dx / d) * lim;
        p.z = hubCenter.z + (dz / d) * lim;
      }
    }
  }
  function resetHopper() {
    slotBalls.fill(null);
    for (const b of hopper) {
      b.disabled = false;
      b.o.visible = true;
      b.o.position.copy(b.origin);
      b.velocity.set(0, 0, 0);
      if (b.originalColor && b.o.material?.color)
        b.o.material.color.copy(b.originalColor);
    }
    state.draw = null;
    burst = null;
  }
  function nextCat() {
    if (!drawBag.length) {
      drawBag = [0, 1, 2, 3, 4, 5];
      for (let i = 5; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [drawBag[i], drawBag[j]] = [drawBag[j], drawBag[i]];
      }
    }
    return drawBag.pop();
  }
  let cameraMode = "tour",
    current = 0,
    desired = 0,
    direct = null,
    active = -1,
    manual = false,
    lastWheel = -9;
  function startDraw(i) {
    if (!state.ready) return;
    if (state.draw) {
      resetHopper();
    }
    if (i == null) i = nextCat();
    i = clamp(Math.floor(i), 0, 5);
    drawBag = drawBag.filter((q) => q !== i);
    const avail = hopper.filter((b) => !b.disabled);
    if (!avail.length) resetHopper();
    let balls = hopper.filter((b) => !b.disabled);
    if (!balls.length) return;
    const b = balls[Math.floor(rng() * balls.length)];
    for (const q of balls) {
      const f = q === b ? 1 : 0.68;
      q.velocity.add(
        v((rng() - 0.5) * 1.4 * f, 1.45 + rng() * 0.6, (rng() - 0.5) * 1.4 * f),
      );
    }
    b.o.material = b.o.material.clone();
    if (b.o.material.color) b.o.material.color.set(colors[i]);
    state.draw = {
      i,
      phase: "juggle",
      t: 0,
      s: 0,
      v: 0,
      ball: b,
      route: routes[i],
      nextRoute: transportRoutes[i],
      prev: b.o.position.clone(),
    };
    state.draws++;
    state.landed = state.landed || 0;
    coreLamp.material.color.set(colors[i]);
    core.visible = false;
    manual = false;
    cameraMode = "draw";
    direct = null;
    announce("Sorting " + labels[i]);
  }
  function advanceRail(r, h, drive, limit) {
    const t = r.route.tangent(r.s);
    const slope = t.y;
    const acceleration =
      -(5 / 7) * 9.81 * slope -
      0.18 * r.v +
      (drive ? 2.1 + Math.max(0, (5 / 7) * 9.81 * slope) : 0);
    r.v = clamp(r.v + acceleration * h, 0, limit);
    if (r.v < 0.11 && !drive && r.t > 0.5) r.v = 0.11; // low-speed guide rollers carry only horizontal selector seams
    r.s = Math.min(r.route.length, r.s + r.v * h);
    return r.route.at(r.s);
  }
  function updateDraw(h) {
    const a = state.draw;
    if (!a) return;
    a.t += h;
    if (a.phase === "juggle" && a.t > 0.82) {
      a.phase = "align";
      a.t = 0;
      a.ball.disabled = true;
      a.align = new Rail(
        [
          a.ball.o.position.clone(),
          v(hubCenter.x, Math.max(3.62, a.ball.o.position.y), hubCenter.z),
          a.route.at(0),
        ],
        false,
      );
      a.s = 0;
      a.v = Math.max(0.5, -a.ball.velocity.y);
      a.prev = a.ball.o.position.clone();
      return;
    }
    if (a.phase === "align") {
      a.s = Math.min(a.align.length, a.s + h * 1.65);
      const p = a.align.at(a.s);
      roll(a.ball.o, p, a.prev, hopperR);
      a.prev = p;
      if (a.s >= a.align.length - 0.002) {
        a.phase = "descending";
        a.s = 0;
        a.v = 0.18;
        a.t = 0;
      }
      return;
    }
    if (a.phase === "descending") {
      const p = advanceRail(a, h, false, 3.8);
      roll(a.ball.o, p, a.prev, hopperR);
      a.prev = p;
      if (a.s >= a.route.length - 0.0001) {
        a.phase = "seated";
        a.t = 0;
        a.v = 0;
        state.landed++;
        if (slotBalls[a.i] && slotBalls[a.i] !== a.ball.o)
          slotBalls[a.i].visible = false;
        slotBalls[a.i] = a.ball.o;
        announce(labels[a.i] + " selected; transfer energy to department.");
      }
      return;
    }
    if (a.phase === "seated") {
      if (a.t < 0.42) return;
      a.phase = "energy";
      a.route = a.nextRoute;
      a.s = 0;
      a.t = 0;
      a.v = 0.4;
      core.visible = true;
      lastCorePos = null;
      placeCore(a.route.at(0));
      return;
    }
    if (a.phase === "energy") {
      const p = advanceRail(a, h, true, 6.9);
      placeCore(p);
      if (a.s >= a.route.length - 0.0001) {
        const idx = stageIndex(catStage[a.i]);
        auto.s = mainRail.nearest(p);
        auto.v = a.v;
        state.draw = null;
        cameraMode = "tour";
        desired = current = idx;
        activate(idx, true);
        announce(stages[idx].label);
      }
    }
  }
  function makeArc(a, b) {
    const pts = [a.clone()];
    for (let i = 1; i < 7; i++) {
      const p = a.clone().lerp(b, i / 7);
      p.y += (rng() - 0.5) * 0.26;
      p.z += (rng() - 0.5) * 0.19;
      pts.push(p);
    }
    pts.push(b.clone());
    return mesh(
      new TubeGeometry(
        new CatmullRomCurve3(pts, false, "catmullrom"),
        24,
        0.014,
        5,
        false,
      ),
      cyan,
      null,
      scene,
      false,
    );
  }
  let arcs = [];
  function fireArc(a, b) {
    arcs.push({ o: makeArc(a, b), end: simT + 0.13 });
  }
  function setArmPose(x, z) {
    if (!arm || !arm.groups.shoulder) return;
    const m = L.arm,
      [l1, l2] = m.lengths;
    let dx = x - m.shoulder[0],
      dy = z - m.shoulder[2],
      d = Math.hypot(dx, dy);
    if (d > l1 + l2 - 0.025) {
      const f = (l1 + l2 - 0.025) / d;
      dx *= f;
      dy *= f;
      x = m.shoulder[0] + dx;
      z = m.shoulder[2] + dy;
    }
    const q = Math.acos(
        clamp((dx * dx + dy * dy - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1),
      ),
      a =
        Math.atan2(dy, dx) +
        Math.atan2(l2 * Math.sin(q), l1 + l2 * Math.cos(q)),
      b = a - q;
    arm.groups.shoulder.rotation.z = a - m.angles[0];
    arm.groups.elbow.position.set(
      m.shoulder[0] + l1 * Math.cos(a),
      m.shoulder[2] + l1 * Math.sin(a),
      -m.shoulder[1],
    );
    arm.groups.elbow.rotation.z = b - m.angles[1];
    arm.groups.wrist.position.set(x, z, -m.shoulder[1]);
    return [x, z];
  }
  function startArm() {
    if (!arm) return;
    arm.t = 0;
    arm.running = true;
    state.armPhase = "approach";
    state.payloadPlaced = false;
    if (arm.payload) arm.payload.position.copy(V(L.arm.pickup));
  }
  function startLift() {
    if (!lift) return;
    lift.phase = "rise";
    lift.velocity = 0;
    lift.age = 0;
  }
  function updateMechanics(h) {
    gearPhase += h * (arm?.running && arm.t > 5.8 ? 1.65 : 0.26);
    if (arm) {
      arm.gearA.rotation.z = gearPhase;
      arm.gearB.rotation.z = -gearPhase * 1.6;
      state.gearA = gearPhase;
      state.gearB = -gearPhase * 1.6;
      if (arm.running) {
        arm.t += h;
        const m = L.arm,
          p = m.pickup,
          s = m.place,
          w = m.wrist,
          g = m.gripperDepth;
        const k = [
          [0, w[0], w[2]],
          [1.1, p[0], p[2] + g],
          [1.45, p[0], p[2] + g],
          [2.45, p[0], 8.18],
          [3.62, s[0], 8.18],
          [4.7, s[0], s[2] + g],
          [5.15, s[0], s[2] + g],
          [6.25, w[0], w[2]],
        ];
        let i = 0;
        while (i < k.length - 2 && arm.t > k[i + 1][0]) i++;
        const a = k[i],
          b = k[i + 1],
          z = smooth((arm.t - a[0]) / (b[0] - a[0])),
          xx = lerp(a[1], b[1], z),
          yy = lerp(a[2], b[2], z);
        const pose = setArmPose(xx, yy);
        const grip = arm.t >= 1.45 && arm.t < 5.15;
        state.armPhase =
          arm.t < 1.1
            ? "approach"
            : arm.t < 1.45
              ? "grip"
              : arm.t < 4.7
                ? "carry"
                : arm.t < 5.15
                  ? "place"
                  : arm.t < 6.25
                    ? "release"
                    : "discharge";
        if (arm.payload) {
          if (grip && pose)
            arm.payload.position.set(pose[0], pose[1] - g, -p[1]);
          else if (arm.t >= 5.15) {
            arm.payload.position.copy(V(s));
            state.payloadPlaced = true;
          }
        }
        arm.jaws.forEach((j, n) => {
          j.o.position.copy(j.origin);
          j.o.position.x += (n % 2 ? 1 : -1) * 0.045 * (grip ? 0 : 1);
        });
        if (
          arm.t > 5.15 &&
          arm.t < 8.6 &&
          Math.floor(arm.t * 9) !== Math.floor((arm.t - h) * 9)
        ) {
          const u = clamp((arm.t - 5.15) / 2.8),
            i = Math.min(
              m.stages.length - 2,
              Math.floor(u * (m.stages.length - 1)),
            );
          fireArc(V(m.stages[i]), V(m.stages[i + 1]));
        }
        if (arm.t > 8.9) {
          arm.running = false;
          state.armPhase = "complete";
        }
      }
    }
    if (lift) {
      let y = lift.o.position.y;
      if (lift.phase === "rise") {
        const dist = lift.top - y;
        lift.velocity = Math.min(
          1.15,
          Math.sqrt(Math.max(0, dist * 4)),
          lift.velocity + h * 2.7,
        );
        y += lift.velocity * h;
        if (y >= lift.top - 0.009) {
          y = lift.top;
          lift.phase = "hold";
          lift.age = 0;
          lift.velocity = 0;
        }
      } else if (lift.phase === "hold") {
        lift.age += h;
        if (lift.age > 1.1) {
          lift.phase = "fall";
          lift.velocity = 0;
        }
      } else if (lift.phase === "fall") {
        const dist = y - lift.bottom;
        lift.velocity = Math.min(
          1.5,
          Math.sqrt(Math.max(0, dist * 5)),
          lift.velocity + 9.81 * h,
        );
        y -= lift.velocity * h;
        if (y <= lift.bottom + 0.009) {
          y = lift.bottom;
          lift.phase = "idle";
          lift.velocity = 0;
        }
      }
      lift.o.position.y = y;
      state.liftHeight = y;
    }
    for (let i = 0; i < photons.length; i++) {
      const q = photons[i],
        a = q.a + simT * 0.72;
      const p = v(
        17.57 + q.r * Math.cos(a),
        8.48 + mod(q.y - 8.48 + simT * 0.26, 2.11),
        -21.32 + q.r * Math.sin(a),
      );
      q.o.position.copy(p);
    }
    for (let i = 0; i < reels.length; i++) {
      if (reels[i])
        reels[i].rotation.x = lerp(
          reels[i].rotation.x,
          reelTargets[i],
          1 - Math.exp(-5 * h),
        );
    }
    for (let i = arcs.length - 1; i >= 0; i--)
      if (arcs[i].end <= simT) {
        scene.remove(arcs[i].o);
        arcs[i].o.geometry.dispose();
        arcs.splice(i, 1);
      }
    for (let i = 0; i < fuseSparks.length; i++) {
      let o = fuseSparks[i],
        on = arm?.running && arm.t > 6.5 && arm.t < 8.6;
      o.visible = !!on;
      if (on) {
        let a = simT * 19 + i * 2.41,
          p = V(L.arm.transmission[0]).lerp(
            V(L.arm.transmission[1]),
            mod(simT * 1.7 + i * 0.13, 1),
          );
        o.position.copy(p).add(v(0, 0.16 * Math.sin(a), 0.17 * Math.cos(a)));
        o.scale.setScalar(0.5 + 0.6 * Math.abs(Math.sin(a * 1.2)));
      }
    }
  }
  function simulation(h) {
    simT += h;
    state.physicsSteps++;
    hopperPhysics(h);
    updateDraw(h);
    updateMechanics(h);
    if (!state.draw) {
      const t = mainRail.tangent(auto.s);
      auto.v = clamp(
        auto.v +
          h *
            (-(5 / 7) * 9.81 * t.y -
              0.3 * auto.v +
              2.4 +
              Math.max(0, (5 / 7) * 9.81 * t.y)),
        0.55,
        5.6,
      );
      auto.s = mod(auto.s + auto.v * h, mainRail.length);
      state.coreDistance = auto.s;
      core.visible = true;
      placeCore(mainRail.at(auto.s));
    }
  }
  function attachRig(prefix, p) {
    const o = new Group();
    o.name = "Runtime pivot " + prefix;
    o.position.copy(V(p));
    scene.add(o);
    const matches = [];
    model.traverse((x) => {
      if (x.isMesh && nameKey(x.name).startsWith(nameKey(prefix)))
        matches.push(x);
    });
    scene.updateMatrixWorld(true);
    matches.forEach((x) => o.attach(x));
    return o;
  }
  function materialSetup() {
    const seen = new Set();
    model.traverse((o) => {
      if (!o.isMesh) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {
        if (!m || seen.has(m)) continue;
        seen.add(m);
        const n = (m.name || "").toLowerCase();
        if (n.includes("sandstone") || n.includes("limestone")) {
          m.color.set(0xd2b993);
          m.metalness = 0;
          m.roughness = 0.71;
        } else if (n.includes("ivory road") || n.includes("glazed ceramic")) {
          m.color.set(0xf1e7cb);
          m.roughness = 0.37;
          m.metalness = 0.02;
        } else if (m.transmission || n.includes("glass") || n.includes("borosilicate")) {
          m.transmission = 0;
          if (
            n.includes("device glass") ||
            n.includes("graphite") ||
            n.includes("screen")
          ) {
            m.color.set(0x203641);
            m.roughness = 0.25;
          } else {
            m.transmission = 0;
            m.transparent = true;
            m.opacity = n.includes("hollow tube") ? 0.22 : 0.25;
            m.depthWrite = false;
            m.roughness = 0.14;
            m.metalness = 0.08;
            m.color.set(0xb9ebf3);
          }
        } else if (n.includes("brass") || n.includes("bronze")) {
          m.color.set(0xcda45f);
          m.roughness = 0.27;
          m.metalness = 0.79;
        } else if (n.includes("steel") || n.includes("titanium")) {
          m.roughness = 0.28;
          m.metalness = 0.72;
        } else if (
          n.includes("ionized") ||
          n.includes("signal blue") ||
          n.includes("signal white") ||
          n.includes("phosphor")
        ) {
          m.emissive?.set(0x39bde9);
          m.emissiveIntensity = 2.5;
          m.roughness = 0.25;
        } else if (n.includes("leaf") || n.includes("leaves")) {
          m.roughness = 0.68;
          m.metalness = 0;
        }
        if (m.transparent && m.opacity < 0.6) o.renderOrder = 2;
        m.needsUpdate = true;
      }
      o.receiveShadow = true;
      o.castShadow = !ms.some((m) => m?.transparent && m.opacity < 0.7);
      if (/paving|floor|urban bed|ground|tile joints/i.test(o.name))
        o.castShadow = false;
    });
  }
  function prepare() {
    model.updateMatrixWorld(true);
    model.traverse((o) => {
      originals.set(o.name, o);
      byKey.set(nameKey(o.name), o);
    });
    materialSetup();
    // Exact coordinates / transforms are obtained from the exported model where possible.
    for (let i = 0; i < 12; i++) {
      let o = find("Hopper ball " + i);
      if (!o) continue;
      parentToWorld(o);
      o.material = o.material.clone();
      hopper.push({
        o,
        origin: o.position.clone(),
        originalColor: o.material.color?.clone(),
        velocity: v(),
        disabled: false,
      });
    }
    if (hopper.length < 6) {
      for (let i = hopper.length; i < 12; i++) {
        const a = i * 2.399,
          r = i < 4 ? 0.16 : 0.45,
          p = v(
            hubCenter.x + r * Math.cos(a),
            3.22 + 0.15 * Math.floor(i / 4),
            hubCenter.z + r * Math.sin(a),
          );
        let o = sphere(hopperR, mat(colors[i % 6], 0.1, 0.25), p);
        hopper.push({
          o,
          origin: p.clone(),
          originalColor: o.material.color.clone(),
          velocity: v(),
          disabled: false,
        });
      }
    }
    buildCore();
    const A = L.arm,
      gs = {
        shoulder: attachRig("ARM_UPPER_", A.shoulder),
        elbow: attachRig("ARM_FORE_", A.elbow),
        wrist: attachRig("ARM_WRIST_", A.wrist),
      };
    const ga = attachRig("ARM_GEAR_A_", A.gearCenters[0]),
      gb = attachRig("ARM_GEAR_B_", A.gearCenters[1]);
    let payload = find("ARM_PAYLOAD");
    if (payload) parentToWorld(payload);
    arm = {
      groups: gs,
      gearA: ga,
      gearB: gb,
      payload,
      running: false,
      t: 0,
      jaws: gs.wrist.children
        .filter((o) => /jaw/i.test(o.name))
        .map((o) => ({ o, origin: o.position.clone() })),
    };
    const liftObj = find("Magnetic lift carriage");
    if (liftObj) {
      parentToWorld(liftObj);
      lift = {
        o: liftObj,
        bottom: 3.85,
        top: 4.83,
        phase: "idle",
        velocity: 0,
        age: 0,
      };
    }
    for (let i = 1; i <= 3; i++) {
      const o = find("REEL_" + i);
      if (o) {
        parentToWorld(o);
        reels.push(o);
        reelTargets.push(o.rotation.x);
      } else {
        const names = ["ABOUT", "EDUCATION", "EXPERIENCE"],
          center = shift(
            [
              [-12.24, -6.52, 4.02],
              [-10.89, -6.52, 4.02],
              [-9.54, -6.52, 4.02],
            ][i - 1],
            L.identityOffset,
          ),
          g = new Group();
        scene.add(g);
        g.position.copy(center);
        const arr = [];
        model.traverse((x) => {
          if (
            x.isMesh &&
            new RegExp(
              "ceramic sleeve|reel (edge|polished)|reel.*face|index tick",
              "i",
            ).test(x.name) &&
            x.name.toUpperCase().includes(names[i - 1])
          )
            arr.push(x);
        });
        scene.updateMatrixWorld(true);
        arr.forEach((x) => g.attach(x));
        reels.push(g);
        reelTargets.push(0);
      }
    }
    for (const [n, o] of originals) {
      if (nameKey(n).startsWith("reactorcirculatingphoton")) {
        parentToWorld(o);
        const d = o.position.clone().sub(v(17.57, 0, -21.32));
        photons.push({
          o,
          a: Math.atan2(d.z, d.x),
          r: Math.hypot(d.x, d.z),
          y: o.position.y,
        });
      }
    }
    for (let i = 0; i < 14; i++) {
      const o = sphere(0.025, cyan, v(), scene, false);
      o.visible = false;
      fuseSparks.push(o);
    }
    // Screens use exact installed devices. No world-space billboards or information popups.
    makeSurface(
      "identity",
      shift([-6.76, -6.63, 3.025], L.identityOffset),
      1.39,
      0.77,
      900,
      500,
      true,
    );
    drawIdentity();
    makeSurface("cloud", V([-17.05, 10.94, 4.4]), 1.29, 1.19, 600, 550);
    drawCloud();
    makeSurface(
      "skill",
      shift([-1.65, 8.445, 4.83], L.skillOffset),
      1.93,
      3.43,
      600,
      1060,
    );
    drawSkill();
    makeSurface("project", V([14.55, 9.57, 6.77]), 6.18, 2.28, 1400, 516);
    drawProject();
    // Flat readout attached to an existing research book; only if present in the export.
    const book =
      find("Research book") ||
      find("Research paper") ||
      find("P5 research page");
    if (book) {
      let b = new Box3().setFromObject(book),
        p = b.getCenter(v());
      p.y = b.max.y + 0.025;
      let size = b.getSize(v());
      if (size.x > 0.2 && size.z > 0.2) {
        makeSurface(
          "research",
          p,
          size.x * 0.93,
          size.z * 0.92,
          720,
          405,
          true,
        );
        drawResearch();
      }
    }
    makeSurface("wireless", V([17.64, 19.15, 8.23]), 1.6, 0.47, 900, 265);
    drawWireless();
    hitBox("draw", hubCenter.clone().add(v(0, 0.13, 0)), [2.2, 1.6, 2.2]);
    hitBox("draw", V(L.hub.button), [1.7, 0.4, 0.7]);
    hitBox("draw", V(L.hub.redraw), [1.7, 0.4, 0.7]);
    L.station_centers.forEach((p, i) =>
      hitBox("category:" + i, V(p).add(v(0, 0.1, 0)), [1.8, 0.8, 1.45]),
    );
    for (let i = 0; i < 3; i++) {
      const p = shift(
        [
          [-12.36, -8.14, 3.04],
          [-11.51, -8.14, 3.04],
          [-10.66, -8.14, 3.04],
        ][i],
        L.identityOffset,
      );
      hitBox("reel:" + i, p, [0.48, 0.32, 0.48]);
      const r = reels[i];
      if (r) {
        let b = new Box3().setFromObject(r),
          sz = b.getSize(v());
        if (sz.length() > 0.1)
          hitBox("reel:" + i, b.getCenter(v()), sz.toArray());
      }
    }
    hitBox(
      "spin",
      shift([-9.55, -8.14, 3.04], L.identityOffset),
      [0.55, 0.34, 0.5],
    );
    hitBox("lift", V(L.cloud.button), [1.6, 0.55, 1.05]);
    hitBox("arm", V(L.arm.button), [1.7, 0.55, 1.1]);
    hitBox("arm", V([-3.15, 22.2, 7.75]), [3.3, 3.2, 1.7]);
    hitBox("lift", V([-8.23, 11.1, 4.4]), [1.12, 1.8, 1.12]);
    for (let i = 0; i < 8; i++)
      hitBox(
        "project:" + i,
        V([11.88 + i * 0.74, 9.6, 5.31]),
        [0.65, 0.37, 0.1],
      );
    for (let i = 0; i < 4; i++)
      hitBox(
        "skills:" + i,
        shift([1.57, 8.41, 3.53 + i * 0.69], L.skillOffset),
        [2, 0.46, 0.35],
      );
    hitBox("research", researchFocus, [2.2, 1.3, 1.5]);
    hitBox("reactor", reactorFocus, [2.1, 2.8, 2.0]);
    hitBox("contact", contactFocus, [2.1, 0.9, 1.05]);
    dynamicReady = true;
  }
  function shot(s) {
    return compose(s, cam.aspect, sorterTarget);
  }
  function tracking(p, tangent, q, kind = "rail") {
    const side = v(0, 1, 0).cross(tangent).normalize();
    if (side.lengthSq() < 0.001) side.set(1, 0, 0);
    const target = p.clone().addScaledVector(tangent, 0.5);
    const dist = isMobile() ? 8.2 : 6.2;
    let pos = p
      .clone()
      .addScaledVector(side, dist)
      .add(v(0, 3.0 + 1.2 * Math.sin(q * Math.PI), 0))
      .addScaledVector(tangent, -2.35 + 1.6 * q);
    pos.y = Math.max(2.5, pos.y);
    return { pos, target, fov: 39 };
  }
  function blendShot(a, b, q) {
    q = clamp(q);
    return {
      pos: a.pos.clone().lerp(b.pos, q),
      target: a.target.clone().lerp(b.target, q),
      fov: lerp(a.fov, b.fov, q),
    };
  }
  function applyShot(s, dt) {
    if (manual) return;
    let k = reduced ? 1 : 1 - Math.exp(-6.5 * dt);
    cam.position.lerp(s.pos, k);
    controls.target.lerp(s.target, k);
    cam.fov = lerp(cam.fov, s.fov, k);
    cam.position.y = Math.max(1.2, cam.position.y);
    cam.updateProjectionMatrix();
    controls.update();
  }
  function activate(i, force = false) {
    if (i === active && !force) return;
    active = i;
    onChapter(i);
    state.stage = stages[i].id;
    announce(stages[i].label);
    if (state.stage === "experience") startLift();
    if (state.stage === "lab") startArm();
    if (state.stage === "identity") drawIdentity();
    if (state.stage === "projects") drawProject();
  }
  function cameraTick(dt) {
    if (manual) {
      controls.update();
      return;
    }
    if (cameraMode === "draw" && state.draw) {
      let a = state.draw,
        z;
      if (a.phase === "energy") {
        const p = a.route.at(a.s),
          t = a.route.tangent(a.s);
        z = tracking(p, t, a.s / a.route.length);
        if (a.s / a.route.length > 0.9) {
          let dest = stages[stageIndex(catStage[a.i])];
          z = blendShot(
            z,
            shot(dest),
            smooth((a.s / a.route.length - 0.9) / 0.1),
          );
        }
      } else {
        z = shot(stages[2]);
      }
      applyShot(z, dt);
      return;
    }
    if (direct) {
      direct.t += dt;
      const f = clamp(direct.t / direct.duration),
        q = smooth(f),
        to = shot(stages[direct.idx]);
      let s = blendShot(direct.from, to, q);
      s.pos.y +=
        Math.sin(Math.PI * q) *
        Math.min(4.2, direct.from.pos.distanceTo(to.pos) * 0.1);
      applyShot(s, dt);
      if (f === 1) {
        activate(direct.idx);
        current = desired = direct.idx;
        direct = null;
        cameraMode = "tour";
      }
      return;
    }
    const k = reduced ? 1 : 1 - Math.exp(-4.1 * dt);
    current = lerp(current, desired, k);
    let i = clamp(Math.floor(current), 0, stages.length - 1),
      f = clamp(current - i),
      next = Math.min(i + 1, stages.length - 1);
    const a = stages[i],
      b = stages[next],
      route = transit[i];
    let s;
    if (i === next || route.length < 0.25) {
      s = blendShot(shot(a), shot(b), smooth(f));
    } else if (i === 0) {
      s = blendShot(shot(a), shot(b), smooth(f));
      s.pos.y += Math.sin(f * Math.PI) * 3.8;
    } else {
      const q = smooth(f),
        p = route.at(route.length * q),
        t = route.tangent(route.length * q);
      s = tracking(p, t, q);
      if (f < 0.24) s = blendShot(shot(a), s, smooth(f / 0.24));
      else if (f > 0.75) s = blendShot(s, shot(b), smooth((f - 0.75) / 0.25));
    }
    if (
      Math.abs(current - desired) < 0.024 &&
      Math.abs(desired - Math.round(desired)) < 0.06
    ) {
      let ix = clamp(Math.round(desired), 0, stages.length - 1);
      s = shot(stages[ix]);
      activate(ix);
    }
    applyShot(s, dt);
  }
  function cancelDraw() {
    if (!state.draw) return;
    let a = state.draw;
    if (a.ball && a.phase !== "seated" && a.phase !== "energy") {
      a.ball.disabled = false;
      a.ball.o.position.copy(a.ball.origin);
      a.ball.velocity.set(0, 0, 0);
    }
    state.draw = null;
    core.visible = true;
    cameraMode = "tour";
  }
  function selectStage(id) {
    if (!state.ready) return;
    let idx =
      typeof id === "number"
        ? clamp(id | 0, 0, stages.length - 1)
        : stageIndex(id);
    if (idx < 0) return;
    cancelDraw();
    manual = false;
    direct = {
      idx,
      t: 0,
      duration: reduced
        ? 0.01
        : Math.min(
            2.15,
            1.2 + cam.position.distanceTo(shot(stages[idx]).pos) / 60,
          ),
      from: {
        pos: cam.position.clone(),
        target: controls.target.clone(),
        fov: cam.fov,
      },
    };
    cameraMode = "direct";
  }
  function step(d) {
    cancelDraw();
    manual = false;
    direct = null;
    cameraMode = "tour";
    desired = clamp(Math.round(desired) + d, 0, stages.length - 1);
  }
  function pctProject(n) {
    state.project = mod(n | 0, projects.length);
    drawProject();
    announce(projects[state.project].name);
  }
  function userLink(url) {
    window.open(url, "_blank", "noopener,noreferrer");
  }
  function contact() {
    onProfile();
  }
  function action(act, uv) {
    if (act === "draw") {
      startDraw(null);
      return;
    }
    if (act.startsWith("category:")) {
      startDraw(+act.split(":")[1]);
      return;
    }
    if (act === "identity") {
      state.identity = (state.identity + 1) % 3;
      drawIdentity();
      reelTargets[state.identity] -= Math.PI / 2;
      return;
    }
    if (act.startsWith("reel:")) {
      state.identity = +act.split(":")[1];
      reelTargets[state.identity] -= Math.PI / 2;
      drawIdentity();
      return;
    }
    if (act === "spin") {
      reelTargets = reelTargets.map((x) => x - Math.PI * 2.5);
      state.identity = (state.identity + 1) % 3;
      drawIdentity();
      return;
    }
    if (act === "lift" || act === "cloud") {
      startLift();
      selectStage("experience");
      return;
    }
    if (act === "arm") {
      startArm();
      selectStage("lab");
      return;
    }
    if (act === "skill") {
      state.skill = (state.skill + 1) % 4;
      drawSkill();
      return;
    }
    if (act.startsWith("skills:")) {
      state.skill = +act.split(":")[1];
      drawSkill();
      return;
    }
    if (act === "project") {
      if (uv && uv.y < 0.16) {
        if (uv.x < 0.3) pctProject(state.project - 1);
        else if (uv.x > 0.7) pctProject(state.project + 1);
        else if (state.project !== 3)
          userLink(links.github + projects[state.project].repo);
        else announce("Browser Blocker repository not verified.");
      } else pctProject(state.project + 1);
      return;
    }
    if (act.startsWith("project:")) {
      pctProject(+act.split(":")[1]);
      selectStage("projects");
      return;
    }
    if (act === "research") {
      selectStage("research");
      return;
    }
    if (act === "reactor") {
      userLink(links.github);
      return;
    }
    if (act === "contact" || act === "wireless") {
      contact();
      return;
    }
  }
  function hit(e) {
    if (!state.ready) return null;
    const r = can.getBoundingClientRect();
    ndc.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      1 - ((e.clientY - r.top) / r.height) * 2,
    );
    ray.setFromCamera(ndc, cam);
    const h = ray
      .intersectObjects(pickables, false)
      .find((q) => q.object.visible);
    return h ? { act: h.object.userData.action, uv: h.uv } : null;
  }
  let start = null,
    dragging = false;
  can.addEventListener(
    "pointerdown",
    (e) => {
      start = { x: e.clientX, y: e.clientY };
      dragging = false;
    },
    { capture: true },
  );
  can.addEventListener("pointermove", (e) => {
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 9) {
      dragging = true;
      manual = true;
      direct = null;
      cameraMode = "tour";
    } else if (!start) can.style.cursor = hit(e) ? "pointer" : "grab";
  });
  can.addEventListener("pointerup", (e) => {
    if (!start) return;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    start = null;
    if (
      e.pointerType === "touch" &&
      Math.abs(dy) > 42 &&
      Math.abs(dy) > Math.abs(dx) * 1.35
    ) {
      manual = false;
      step(dy < 0 ? 1 : -1);
      return;
    }
    if (Math.hypot(dx, dy) < 10) {
      const h = hit(e);
      if (h) action(h.act, h.uv);
    }
  });
  can.addEventListener("pointercancel", () => {
    start = null;
  });
  can.addEventListener(
    "wheel",
    (e) => {
      if (
        document.body?.dataset?.view === "resume" ||
        document.querySelector("dialog[open]")
      )
        return;
      if (e.shiftKey || e.ctrlKey || e.metaKey) {
        manual = true;
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!state.ready) return;
      cancelDraw();
      direct = null;
      cameraMode = "tour";
      manual = false;
      desired = clamp(
        desired +
          clamp((e.deltaY * (e.deltaMode === 1 ? 16 : 1)) / 510, -0.7, 0.7),
        0,
        stages.length - 1,
      );
      lastWheel = simT;
    },
    { capture: true, passive: false },
  );
  window.addEventListener("keydown", (e) => {
    if (
      document.body?.dataset?.view === "resume" ||
      document.querySelector("dialog[open]") ||
      e.target?.closest?.("input,textarea,select,button,dialog")
    )
      return;
    if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(e.key)) {
      e.preventDefault();
      step(1);
    } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) {
      e.preventDefault();
      step(-1);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectStage("opening");
    } else if (e.key === "End") {
      e.preventDefault();
      selectStage("contact");
    } else if (e.key.toLowerCase() === "p") selectStage("projects");
    else if (e.key.toLowerCase() === "c") selectStage("contact");
    else if (e.key.toLowerCase() === "r") startDraw(null);
    else if (/^[1-6]$/.test(e.key)) startDraw(+e.key - 1);
    else if (e.key === "Escape") {
      cancelDraw();
      direct = null;
      manual = false;
      desired = Math.round(current);
    } else if (e.key === "Enter") {
      switch (state.stage) {
        case "sorter":
          startDraw(null);
          break;
        case "identity":
          action("identity");
          break;
        case "experience":
          startLift();
          break;
        case "lab":
          startArm();
          break;
        case "projects":
          pctProject(state.project + 1);
          break;
        case "skills":
          action("skill");
          break;
        case "contact":
          contact();
          break;
      }
    }
  });
  window.addEventListener("resize", () => {
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    if (!manual) {
      const s = shot(stages[Math.round(current)]);
      cam.fov = s.fov;
      cam.updateProjectionMatrix();
      cam.position.copy(s.pos);
      controls.target.copy(s.target);
      controls.update();
    }
  });
  const opening = shot(stages[0]);
  cam.fov = opening.fov;
  cam.updateProjectionMatrix();
  cam.position.copy(opening.pos);
  controls.target.copy(opening.target);
  controls.update();
  function diagnostics() {
    const a = state.draw;
    return {
      ...state,
      draw: a
        ? {
            category: a.i,
            phase: a.phase,
            distance: a.s,
            length: a.route.length,
          }
        : null,
      modelMeshes: model
        ? Array.from(originals.values()).filter((o) => o.isMesh).length
        : 0,
      hopperBodies: hopper.length,
      allRoutesFinite: [...routes, ...transportRoutes].every((r) =>
        r.points.every((p) => Number.isFinite(p.x + p.y + p.z)),
      ),
      routeLengths: routes.map((r) => +r.length.toFixed(3)),
      transportLengths: transportRoutes.map((r) => +r.length.toFixed(3)),
      mainLength: +mainRail.length.toFixed(2),
      render: renderer.info.render.calls,
      armMeshCounts: arm
        ? Object.fromEntries(
            Object.entries(arm.groups).map(([k, g]) => [k, g.children.length]),
          )
        : {},
      gearMeshCounts: arm
        ? [arm.gearA.children.length, arm.gearB.children.length]
        : [],
      camera: cam.position.toArray(),
      core: core?.position.toArray() || null,
    };
  }
  window.worldDiagnostics = diagnostics;
  window.worldPreview = {
    selectStage,
    step,
    draw: startDraw,
    setProject: (n) => {
      pctProject(n);
      selectStage("projects");
    },
    reset: () => {
      resetHopper();
      selectStage(0);
    },
    startArm,
    startLift,
    diagnostics,
    state: diagnostics,
    projects: projects.map((p) => p.name),
    stages: stages.map((s) => s.id),
    testStep: (seconds) => {
      if (!state.ready) return;
      for (let i = 0; i < Math.floor(clamp(seconds, 0, 60) * 120); i++)
        simulation(1 / 120);
      return diagnostics();
    },
    routes: transportRoutes.map((r, i) => ({
      category: i,
      length: r.length,
      finite: r.points.every((p) => Number.isFinite(p.x + p.y + p.z)),
    })),
  };
  window.portfolioReady = false;
  if (status) status.textContent = "Loading 3D world…";
  model = (await loadModel()).scene;
  scene.add(model);
  prepare();
  batch(model, new Set([...pickables, ...arm.jaws.map((j) => j.o)]), [
    ...reels,
    ...Object.values(arm.groups),
    arm.gearA,
    arm.gearB,
  ]);
  renderer.shadowMap.needsUpdate = true;
  state.ready = window.portfolioReady = true;
  window.worldPreview.action = action;
  let last = performance.now(),
    acc = 0,
    drawTime = 0,
    reportTime = last,
    frames = 0,
    smoothedFPS = 0,
    q = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (
      document.body?.dataset?.view === "resume" ||
      document.querySelector("dialog[open]")
    ) {
      last = now;
      acc = 0;
      drawTime = now;
      reportTime = now;
      frames = 0;
      return;
    }
    const dt = Math.min(0.25, Math.max(0, (now - last) / 1000));
    last = now;
    if (state.ready) {
      acc += dt;
      let q = 0;
      while (acc >= 1 / 120 && q++ < 30) {
        simulation(1 / 120);
        acc -= 1 / 120;
      }
      if (
        simT - lastWheel > 0.44 &&
        !direct &&
        cameraMode === "tour" &&
        Math.abs(desired - Math.round(desired)) < 0.28
      )
        desired = Math.round(desired);
      cameraTick(Math.min(0.1, dt));
    } else controls.update();
    adjust(now);
    const night = document.body.dataset.night === "true";
    sky(simT, night);
    light(simT, night);
    balloon(simT, reduced);
    renderer.render(scene, cam);
    frames++;
    if (now - reportTime >= 2200) {
      const fps = (frames * 1000) / (now - reportTime);
      smoothedFPS = smoothedFPS ? lerp(smoothedFPS, fps, 0.35) : fps;
      state.fps = Math.round(smoothedFPS);
      state.drawCalls = renderer.info.render.calls;
      state.triangles = renderer.info.render.triangles;
      window.worldMetrics = {
        fps: state.fps,
        drawCalls: state.drawCalls,
        triangles: state.triangles,
        stage: state.stage,
        loaded: state.ready,
      };
      frames = 0;
      reportTime = now;
    }
  }
  requestAnimationFrame(frame);
}
