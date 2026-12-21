import React, { useLayoutEffect, useRef } from 'react'
import './profile.css'

// Order follows the mechanical project display.
const projects = [
  ['DayLoop', 'Productivity workspace for web and Android', 'Dayloop'],
  ['Modelora', 'Interactive machine learning studio', 'Modelora'],
  ['Intelligent Log Forensics', 'Log investigation with machine learning', 'Intelligent-Log-Forensics'],
  ['Browser Blocker', 'Focus tool for blocking distracting sites', 'browser-blocker'],
  ['Shared-AI', 'Personal AI workspace', 'Shared-ai'],
  ['ChaoticClips', 'Local video segment editor', 'ChaoticClips'],
  ['Streamline Video Platform', 'Adaptive video streaming platform', 'Streamline-Video-Platform'],
  ['PinEngine', 'Pinterest draft and publishing studio', 'PinEngine'],
]

export default function Profile({ onClose, onProject }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog className="folio" ref={ref} aria-labelledby="folio-name"
      onCancel={event => { event.preventDefault(); onClose() }}
      onKeyDown={event => event.stopPropagation()}
      onWheel={event => event.stopPropagation()}
      onClick={event => { if (event.target === ref.current) onClose() }}>
      <article>
        <header>
          <span>Developer profile</span>
          <button type="button" aria-label="Close profile" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 4L16 16M4 16L16 4" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        </header>
        <h1 id="folio-name">Keerthivasan R<span>.</span></h1>
        <p>Software Systems student · Building what I find missing.</p>
        <nav aria-label="Contact Keerthivasan">
          <a href="https://github.com/vasan06/">GitHub ↗</a>
          <a href="https://www.linkedin.com/in/keerthivasan83-r-">LinkedIn ↗</a>
          <a href="mailto:keerthivasan83000@gmail.com">Email ↗</a>
        </nav>
        <section>
          <h2>Education</h2>
          <div>
            <h3>Integrated M.Sc. in Software Systems</h3>
            <p>PSG College of Arts &amp; Science · 2023–2028 · CGPA 8.4+</p>
          </div>
        </section>
        <section>
          <h2>Experience</h2>
          <div>
            <h3>Associate Software Engineer Intern</h3>
            <p>SoftMania Technologies · June–September 2026</p>
            <p>Client portal development, including verification, eligibility checks and session scheduling.</p>
          </div>
        </section>
        <section>
          <h2>Skills</h2>
          <div>
            <p><strong>Development</strong> · Python, JavaScript, C, HTML, CSS, Flask, REST APIs</p>
            <p><strong>Cloud</strong> · AWS Lambda, EC2, S3, IAM, DynamoDB, API Gateway</p>
            <p><strong>Data</strong> · PostgreSQL, MongoDB, scikit-learn, Pandas, NumPy, Matplotlib</p>
          </div>
        </section>
        <section>
          <h2>Projects</h2>
          <ol>
            {projects.map(([name, description, repo], index) => (
              <li key={repo}>
                <h3>{name}</h3>
                <p>{description}</p>
                <a href={`https://github.com/vasan06/${repo}`} aria-label={`View ${name} on GitHub`}>
                  GitHub ↗
                </a>
                {onProject && (
                  <button type="button" aria-label={`View ${name} in 3D`}
                    onClick={() => { onProject(index); onClose() }}>
                    View in 3D →
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2>Research</h2>
          <div>
            <h3>Quantum Computing’s Role in Advancing DevOps Automation and CI/CD Pipelines</h3>
            <p>IJRPR · Vol. 7, Issue 3 · 2026</p>
          </div>
        </section>
      </article>
    </dialog>
  )
}
