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

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const { data, error } = await supabase
  .from('matches')
  .select('api_id, stage, group_label, kickoff_utc, home_team, home_code, away_team, away_code, status, home_score, away_score, penalty_winner')
  .neq('stage', 'group')
  .order('kickoff_utc', { ascending: true })

if (error) throw error
console.log(`knockout matches: ${data.length}`)
const byStage = {}
for (const m of data) (byStage[m.stage] ??= []).push(m)
for (const [stage, ms] of Object.entries(byStage)) {
  console.log(`\n=== ${stage} (${ms.length}) ===`)
  for (const m of ms) {
    console.log(`api:${m.api_id} ${m.kickoff_utc?.slice(0,16)} | ${m.home_team} (${m.home_code}) vs ${m.away_team} (${m.away_code}) | ${m.status} ${m.home_score ?? '-'}:${m.away_score ?? '-'}${m.penalty_winner ? ' pen:'+m.penalty_winner : ''}`)
  }
}
