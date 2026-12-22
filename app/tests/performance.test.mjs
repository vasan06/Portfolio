import test from 'node:test'
import assert from 'node:assert/strict'
import { adaptive } from '../src/performance.js'

function simulate(t, width = 1280, height = 800, density = 1) {
  globalThis.window = { innerWidth: width, innerHeight: height, devicePixelRatio: density }
  t.after(() => delete globalThis.window)
  const changes = []
  const tick = adaptive({
    getPixelRatio: () => changes.at(-1) ?? 1,
    setPixelRatio: value => changes.push(value),
  })
  let time = 0
  tick(time)
  return {
    changes,
    run(count, milliseconds) {
      for (let i = 0; i < count; i++) tick(time += milliseconds)
    },
  }
}

test('slow frames reduce resolution, keep a floor and avoid redundant resizes', t => {
  const { changes, run } = simulate(t)
  run(50, 20)
  assert.deepEqual(changes, [0.9])
  run(200, 50)
  assert.deepEqual(changes, [0.9, 0.75])
})

test('stable cadence holds resolution and recovery requires four fast windows', t => {
  const { changes, run } = simulate(t)
  run(50, 20)
  run(56, 18)
  run(3 * 59, 17)
  assert.deepEqual(changes, [0.9])
  run(59, 17)
  assert.ok(Math.abs(changes.at(-1) - 0.95) < 1e-6)
  run(10 * 59, 17)
  assert.equal(changes.at(-1), 1)
})

test('background gaps do not count toward a slow window', t => {
  const { changes, run } = simulate(t)
  run(49, 20)
  run(1, 4000)
  run(120, 16)
  assert.deepEqual(changes, [])
})

test('rotation, high DPI and desktop window changes reapply pixel budgets', t => {
  const { changes, run } = simulate(t, 390, 844, 3)
  assert.deepEqual(changes, [1.75])
  Object.assign(window, { innerWidth: 844, innerHeight: 390 })
  run(1, 16)
  assert.equal(changes.length, 1)
  Object.assign(window, { innerWidth: 1920, innerHeight: 1080 })
  run(1, 16)
  assert.ok(Math.abs(changes.at(-1) ** 2 * 1920 * 1080 - 3_000_000) < 1)
  window.devicePixelRatio = 1
  run(1, 16)
  assert.equal(changes.at(-1), 1)
})
