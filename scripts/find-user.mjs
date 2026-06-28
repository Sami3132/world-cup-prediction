import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.trim() && !l.trim().startsWith('#'))
    .map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
    })
)

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

const NEEDLE = (process.argv[2] || 'lidexe').toLowerCase()

const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 })
if (error) throw error

const hits = data.users.filter((u) => JSON.stringify(u).toLowerCase().includes(NEEDLE))
if (!hits.length) {
  console.log(`No user has "${NEEDLE}" in any field.`)
} else {
  for (const u of hits) {
    console.log(JSON.stringify({
      id: u.id,
      email: u.email,
      new_email: u.new_email,
      email_change: u.email_change ?? u.email_change_token_new,
      phone: u.phone,
      identities: u.identities?.map((i) => ({ provider: i.provider, email: i.identity_data?.email })),
      user_metadata: u.user_metadata,
    }, null, 2))
  }
}
