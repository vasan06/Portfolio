import { useEffect, useRef } from 'react'

// A pentatonic scale keeps overlapping notes consonant during a quick tour.
const pitches = [
  293.66, 369.99, 440, 493.88, 587.33, 659.26, 587.33, 440, 369.99, 293.66,
]

function strike(ctx, pitch, duration, level) {
  const now = ctx.currentTime
  // A tuned bar's higher partial decays much faster than the fundamental.
  for (const [ratio, decay, strength] of [
    [1, duration, level],
    [4, duration * 0.19, level * 0.32],
  ]) {
    const oscillator = ctx.createOscillator()
    const envelope = ctx.createGain()
    oscillator.frequency.value = pitch * ratio
    envelope.gain.setValueAtTime(0, now)
    envelope.gain.linearRampToValueAtTime(strength, now + 0.003)
    envelope.gain.exponentialRampToValueAtTime(0.00001, now + decay)
    oscillator.connect(envelope).connect(ctx.destination)
    oscillator.onended = () => {
      oscillator.disconnect()
      envelope.disconnect()
    }
    oscillator.start(now)
    oscillator.stop(now + decay)
  }
}

export function useSound(chapterIndex, enabled) {
  const audio = useRef(null)

  useEffect(() => {
    if (!enabled || !window.AudioContext) return
    let ctx
    try {
      ctx = new AudioContext()
    } catch {
      return // Audio may be unavailable in embedded or restricted browsers.
    }
    audio.current = ctx
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    let lastTap = -1
    function tap(event) {
      if (document.hidden || !event.target.closest?.('button:enabled')) return
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
      if (ctx.currentTime - lastTap < 0.055) return
      lastTap = ctx.currentTime
      strike(ctx, 880, 0.07, 0.025)
    }
    // Native click includes keyboard activations and avoids double-playing touch events.
    document.addEventListener('click', tap, true)
    return () => {
      document.removeEventListener('click', tap, true)
      audio.current = null
      ctx.close().catch(() => {})
    }
  }, [enabled])

  useEffect(() => {
    const ctx = audio.current
    if (ctx && !document.hidden) {
      strike(ctx, pitches[chapterIndex] ?? pitches[0], 0.48, 0.065)
    }
  }, [chapterIndex, enabled])
}
