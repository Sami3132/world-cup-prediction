import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'

// Load env from .env.local
const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.trim() && !l.trim().startsWith('#'))
    .map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
    })
)

const OLD_EMAIL = 'lidexe5858@dyleris.com'
const NEW_EMAIL = '0912914102a@gmail.com'

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

// Find the user by paging through users
let target = null
for (let page = 1; page <= 50 && !target; page++) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 })
  if (error) throw error
  if (!data.users.length) break
  target = data.users.find((u) => u.email?.toLowerCase() === OLD_EMAIL.toLowerCase())
  if (data.users.length < 1000) break
}

if (!target) {
  console.error(`No user found with email ${OLD_EMAIL}`)
  process.exit(1)
}

console.log(`Found user: id=${target.id}, current email=${target.email}`)

const { data: updated, error: updErr } = await supabase.auth.admin.updateUserById(target.id, {
  email: NEW_EMAIL,
  email_confirm: true,
})

if (updErr) {
  console.error('Update failed:', updErr.message)
  process.exit(1)
}

console.log(`✅ Email updated to: ${updated.user.email}`)
