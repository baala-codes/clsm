// Live smoke test for COLOSSEUM's Supabase backend.
//
// Usage:
//   1. Put VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in .env.local
//   2. Add SMOKE_EMAIL / SMOKE_PASSWORD for an existing account
//   3. npm run smoke
//
// It creates a temporary quote, exercises read/update/favorite/delete, and
// checks that anonymous access and foreign-user inserts are blocked by RLS.
// The temporary quote is always removed, even when a check fails.

import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'

const url = process.env.VITE_SUPABASE_URL?.trim()
const anonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim()
const email = process.env.SMOKE_EMAIL?.trim()
const password = process.env.SMOKE_PASSWORD

const missing = [
  ['VITE_SUPABASE_URL', url],
  ['VITE_SUPABASE_ANON_KEY', anonKey],
  ['SMOKE_EMAIL', email],
  ['SMOKE_PASSWORD', password],
]
  .filter(([, value]) => !value)
  .map(([name]) => name)

if (missing.length > 0) {
  console.error(`Missing env vars: ${missing.join(', ')}`)
  console.error('Add them to .env.local (git-ignored), then re-run npm run smoke.')
  process.exit(1)
}

const client = createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})

let passed = 0
let failed = 0
let createdId = null

function check(label, ok, detail = '') {
  if (ok) {
    passed += 1
    console.log(`PASS  ${label}`)
  } else {
    failed += 1
    console.log(`FAIL  ${label}${detail ? ` — ${detail}` : ''}`)
  }
}

function fail(label, error) {
  check(label, false, error?.message ?? String(error))
}

const content = 'காலம் என்பது வழி… समय एक नदी है ✦ smoke-test'

async function main() {
  const signIn = await client.auth.signInWithPassword({ email, password })
  if (signIn.error) {
    fail('sign in', signIn.error)
    return
  }
  const user = signIn.data.user
  check('sign in returns a session', Boolean(signIn.data.session && user), 'no session')
  if (!user) return

  const session = await client.auth.getSession()
  check('session persists in the client', session.data.session?.user.id === user.id)

  // Create
  const insert = await client
    .from('quotes')
    .insert({
      user_id: user.id,
      content,
      author: 'Smoke Test',
      source: null,
      tags: ['smoke', 'தமிழ்'],
      is_favorite: false,
    })
    .select()
    .single()

  if (insert.error) {
    fail('create quote', insert.error)
    return
  }
  const quote = insert.data
  createdId = quote.id
  check('create quote', typeof quote.id === 'string')
  check('content is stored exactly (Unicode preserved)', quote.content === content)

  // Read back through the same query shape the app uses
  const read = await client
    .from('quotes')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50)
  check('read own quotes', !read.error && read.data.some((row) => row.id === quote.id), read.error?.message)

  // Update
  const update = await client
    .from('quotes')
    .update({ content: `${content} (edited)`, tags: ['smoke'] })
    .eq('id', quote.id)
    .select()
    .single()
  check('update quote', !update.error && update.data.content.endsWith('(edited)'), update.error?.message)
  check(
    'updated_at trigger moves forward',
    !update.error && new Date(update.data.updated_at) >= new Date(update.data.created_at),
  )

  // Favorite toggle (the dashboard's optimistic path)
  const favorite = await client.from('quotes').update({ is_favorite: true }).eq('id', quote.id).select().single()
  check('favorite quote', !favorite.error && favorite.data.is_favorite === true, favorite.error?.message)
  const unfavorite = await client.from('quotes').update({ is_favorite: false }).eq('id', quote.id).select().single()
  check('unfavorite quote', !unfavorite.error && unfavorite.data.is_favorite === false, unfavorite.error?.message)

  // RLS: signed-in user cannot write a row owned by somebody else
  const foreign = await client
    .from('quotes')
    .insert({ user_id: randomUUID(), content: 'should never be stored' })
    .select()
  check('RLS blocks insert for another user_id', Boolean(foreign.error), 'insert unexpectedly succeeded')

  // RLS: signed-in user cannot update somebody else's row
  const foreignUpdate = await client
    .from('quotes')
    .update({ content: 'hijacked' })
    .eq('id', randomUUID())
    .select()
  check('foreign update touches no rows', !foreignUpdate.error && foreignUpdate.data.length === 0)

  // RLS: the public anon key alone has no access
  const anon = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const anonSelect = await anon.from('quotes').select('id').limit(1)
  check(
    'anon cannot read quotes',
    Boolean(anonSelect.error) || anonSelect.data.length === 0,
    'anon read returned rows',
  )
  const anonInsert = await anon.from('quotes').insert({ content: 'anon write' }).select()
  check('anon cannot insert quotes', Boolean(anonInsert.error), 'anon insert unexpectedly succeeded')

  // Delete
  const remove = await client.from('quotes').delete().eq('id', quote.id)
  check('delete quote', !remove.error, remove.error?.message)
  if (!remove.error) createdId = null
}

try {
  await main()
} catch (error) {
  failed += 1
  console.log(`FAIL  unexpected error — ${error?.message ?? error}`)
} finally {
  if (createdId) {
    const cleanup = await client.from('quotes').delete().eq('id', createdId)
    console.log(cleanup.error ? 'NOTE  cleanup failed' : 'NOTE  temporary quote removed')
  }
  await client.auth.signOut()
  console.log(`\n${passed} passed, ${failed} failed`)
  process.exit(failed === 0 ? 0 : 1)
}
