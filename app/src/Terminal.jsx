import React, { useEffect, useRef, useState } from "react";
import { SquareTerminal, X } from "lucide-react";
const commands = {
  whoami: 1,
  lab: 4,
  skills: 5,
  projects: 6,
  research: 7,
  contact: 9,
};

export default function Terminal({ go, ready }) {
  const dialog = useRef(null);
  const [value, setValue] = useState(""),
    [error, setError] = useState("");
  function run(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!Object.hasOwn(commands, cmd))
      return setError("Unknown command. Try one of the shortcuts above.");
    if (!ready) return setError("Waiting for the 3D workshop to load.");
    dialog.current.close();
    setError("");
    setValue("");
    go(commands[cmd]);
  }
  useEffect(() => {
    function shortcut(e) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        dialog.current.showModal();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <>
      <button
        className="terminal-toggle"
        title="Terminal (Ctrl / ⌘ K)"
        aria-label="Open terminal"
        onClick={() => dialog.current.showModal()}
      >
        <SquareTerminal />
      </button>
      <dialog
        className="terminal"
        ref={dialog}
        aria-label="Portfolio terminal"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(value);
          }}
        >
          <strong>vasan@psg ~</strong>
          <button
            type="button"
            aria-label="Close terminal"
            onClick={() => dialog.current.close()}
          >
            <X />
          </button>
          <p>M.Sc. Software Systems · 2023–2028</p>
          <p>Choose a command or type it below.</p>
          <div>
            {Object.keys(commands).map((cmd) => (
              <button type="button" onClick={() => run(cmd)} key={cmd}>
                {cmd}
              </button>
            ))}
          </div>
          <label>
            ${" "}
            <input
              autoFocus
              aria-label="Command"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
          <output>{error}</output>
        </form>
      </dialog>
    </>
  );
}
