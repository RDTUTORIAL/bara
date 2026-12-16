import assert from 'node:assert/strict'
import { test } from 'node:test'
import { localProject } from '../../../infrastructure/db.mjs'

test('separate checkouts have independent, repeatable Compose project names', () => {
  const a = '/first/apps/api/.env'
  const b = '/second/apps/api/.env'
  const first = localProject(a)
  assert.match(first, /^bara-local-[0-9a-f]{12}$/)
  assert.equal(localProject(a), first)
  assert.notEqual(localProject(b), first)
  assert.equal(localProject(a, 'bara-local'), 'bara-local')
  assert.throws(() => localProject(a, 'unrelated-project'))
})
