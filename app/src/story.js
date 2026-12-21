import { useEffect } from 'react'

// One caption per camera stop, in the same order as the rail tour.
export const chapters = [
  {
    id: 'opening',
    title: 'Engineering World',
    text: 'I’m Keerthivasan. Follow the tracks through my workshop, from my first lines of code to the tools I build today.',
  },
  {
    id: 'identity',
    title: 'About me',
    text: 'I study Software Systems at PSG College of Arts and Science. Spin the reels to see my path so far.',
  },
  {
    id: 'sorter',
    title: 'The sorter',
    text: 'I gave the menu a life of its own. Pick a colour and follow the ball to its destination.',
  },
  {
    id: 'experience',
    title: 'At SoftMania',
    text: 'My internship at SoftMania takes me behind a client portal, from checking eligibility to scheduling sessions and handling retries.',
  },
  {
    id: 'lab',
    title: 'Automation lab',
    text: 'Tap the robot arm to set it moving. My video editor, ChaoticClips, automates a different kind of cutting and sorting.',
  },
  {
    id: 'skills',
    title: 'My toolkit',
    text: 'I use React to build interfaces and Python to train models. Tap the display to browse the rest of my toolkit.',
  },
  {
    id: 'projects',
    title: 'Project gallery',
    text: 'I built DayLoop to put habits, tasks and notes in one place. Tap the screen to explore all eight projects.',
  },
  {
    id: 'research',
    title: 'Research',
    text: 'In my paper, I explore how quantum computing could change the way we automate software builds, testing and delivery.',
  },
  {
    id: 'achievements',
    title: 'Learning log',
    text: 'My coursework spans databases, cloud computing and machine learning. Tap the reactor to see what I’m building on GitHub.',
  },
  {
    id: 'contact',
    title: 'Get in touch',
    text: 'Thanks for visiting my workshop. If you have a project in mind, send me an email or find me on LinkedIn.',
  },
]

export const voiceAvailable = typeof window !== 'undefined'
  && !!window.speechSynthesis
  && typeof window.SpeechSynthesisUtterance === 'function'

export function useVoice(text, enabled) {
  useEffect(() => {
    if (!enabled || !voiceAvailable || !text || document.hidden) return

    const speech = window.speechSynthesis
    const line = new window.SpeechSynthesisUtterance(text)
    line.lang = 'en-IN'
    let active = true
    const finish = () => { active = false }
    line.onend = line.onerror = finish
    const stop = () => {
      if (active) {
        finish()
        speech.cancel()
      }
    }
    const stopIfHidden = () => {
      if (document.hidden) stop()
    }
    speech.speak(line)
    document.addEventListener('visibilitychange', stopIfHidden)
    window.addEventListener('pagehide', stop)

    // A fast jump between stops should never queue up earlier chapters.
    return () => {
      document.removeEventListener('visibilitychange', stopIfHidden)
      window.removeEventListener('pagehide', stop)
      stop()
    }
  }, [enabled, text])

  return voiceAvailable
}
