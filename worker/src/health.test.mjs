import test from 'node:test'
import assert from 'node:assert/strict'
import { downNotice, noticeTime } from './health.ts'

test('suppressing error changes still allows the first delayed alert', () => {
  const start = 1000
  assert.equal(downNotice(start, start, 1060, false, 2, true), false)
  assert.equal(downNotice(start, start, 1120, false, 2, true), true)
  assert.equal(downNotice(start, 1120, 1180, true, 2, true), false)
  assert.equal(downNotice(start, 1120, 1180, true, 2, false), true)
})

test('a missed tick defers the first alert without duplicating it', () => {
  assert.equal(downNotice(1000, 1000, 1190, false, 2), true)
  assert.equal(downNotice(1000, 1190, 1250, false, 2), false)
  assert.equal(1000 >= noticeTime(1000, 2), false)
})

test('without a grace period the initial failure is immediately eligible', () => {
  assert.equal(downNotice(1000, 940, 1000, true, undefined, true), true)
  assert.equal(downNotice(1000, 1000, 1060, false), false)
})
