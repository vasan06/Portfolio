import Terminal from "./Terminal";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  AudioLines,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Compass,
  Map,
  X,
  RotateCcw,
} from "lucide-react";
import { chapters, useVoice } from "./story";
import { useSound } from "./sound";
import Profile from "./Profile";
import "@fontsource-variable/manrope/index.css";
import "./style.css";

const actions = [
  ["Start tour"],
  ["Spin reels", "spin"],
  ["Draw a ball", "draw"],
  ["Run lift", "lift"],
  ["Move arm", "arm"],
  ["Next skill", "skill"],
  ["Next project", "project"],
  ["View profile"],
  ["GitHub", "reactor"],
  ["Contact me"],
];
function App() {
  const [index, setIndex] = useState(0),
    [profile, setProfile] = useState(false),
    [menu, setMenu] = useState(false);
  const [night, setNight] = useState(false),
    [voice, setVoice] = useState(false),
    [sound, setSound] = useState(false);
  const [status, setStatus] = useState("loading");
  const [project, setProject] = useState(null);
  const chapter =
      index === 6 && project
        ? {
            title: project.name,
            text: project.desc + ". " + project.stack + ".",
          }
        : chapters[index],
    ready = status === "ready";
  const canSpeak = useVoice(chapter.text, voice && !profile);
  useSound(index, sound);
  useEffect(() => {
    import("./world")
      .then((m) => m.mountWorld(setIndex, () => setProfile(true), setProject))
      .then(() => setStatus("ready"))
      .catch((e) => {
        console.error(e);
        setStatus("error");
      });
  }, []);
  const go = (i) => {
    setMenu(false);
    window.worldPreview.selectStage(i);
  };
  const act = () =>
    !index
      ? go(1)
      : actions[index][1]
        ? window.worldPreview.action(actions[index][1])
        : setProfile(true);
  const toggle = (label, icon, value, set) => (
    <button
      title={label}
      aria-label={label}
      aria-pressed={value}
      onClick={() => set(!value)}
    >
      {icon}
    </button>
  );
  return (
    <>
      <header>
        <button
          className="brand"
          onClick={() => (ready ? go(0) : setProfile(true))}
        >
          <Compass size={32} fill="#ef5731" color="white" />
          Keerthivasan R.
        </button>
        <div className="tools">
          <Terminal ready={ready} go={go} />
          {toggle("Dusk lighting", night ? <Sun /> : <Moon />, night, (v) => {
            document.body.dataset.night = v;
            setNight(v);
          })}
          {toggle(
            "Sound effects",
            sound ? <Volume2 /> : <VolumeX />,
            sound,
            setSound,
          )}
          {canSpeak && toggle("Narration", <AudioLines />, voice, setVoice)}
          <button className="dark" onClick={() => setProfile(true)}>
            Profile <ArrowUpRight />
          </button>
        </div>
      </header>
      <main key={index} className={index ? "caption" : "hero"}>
        <small>
          {index
            ? "Station " + String(index).padStart(2, "0")
            : "M.Sc. Software Systems"}
        </small>
        <h1>
          {index ? (
            chapter.title
          ) : (
            <>
              Engineering
              <br />
              World<span>.</span>
            </>
          )}
        </h1>
        {index > 0 && <p>{chapter.text}</p>}
        {status === "error" ? (
          <button className="dark" onClick={() => setProfile(true)}>
            3D unavailable · Open profile
          </button>
        ) : (
          <button disabled={!ready} className="primary" onClick={act}>
            {ready ? actions[index][0] : "Loading world…"} <ArrowRight />
          </button>
        )}
      </main>
      {ready && (
        <nav aria-label="World tour">
          <button aria-expanded={menu} onClick={() => setMenu(!menu)}>
            {menu ? <X /> : <Map />} Stations
          </button>
          <div className="track">
            {chapters.map((c, i) => (
              <button
                key={c.id}
                aria-current={index === i ? "step" : undefined}
                title={c.title}
                aria-label={c.title}
                onClick={() => go(i)}
              />
            ))}
          </div>
          <button
            aria-label="Previous"
            disabled={!index}
            onClick={() => go(index - 1)}
          >
            <ArrowLeft />
          </button>
          <button
            className="dark"
            aria-label={index === 9 ? "Restart" : "Next"}
            onClick={() => go((index + 1) % 10)}
          >
            {index === 9 ? <RotateCcw /> : <ArrowRight />}
          </button>
          {menu && (
            <div className="stops">
              {chapters.map((c, i) => (
                <button key={i} onClick={() => go(i)}>
                  <span>0{i}</span>
                  {c.title}
                </button>
              ))}
            </div>
          )}
        </nav>
      )}
      {profile && (
        <Profile
          onClose={() => setProfile(false)}
          onProject={
            ready
              ? (i) => {
                  setProfile(false);
                  window.worldPreview.setProject(i);
                }
              : undefined
          }
        />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
