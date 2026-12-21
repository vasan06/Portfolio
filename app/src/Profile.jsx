import React, { useLayoutEffect, useRef } from 'react'
import './profile.css'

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
      </article>
    </dialog>
  )
}
