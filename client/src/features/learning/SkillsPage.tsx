import { useLiveQuery } from 'dexie-react-hooks'
import { Trash2, Rocket } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Select } from '@/components/ui/Field'
import { TagListEditor } from '@/components/ui/TagListEditor'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { useCurrentUserId, useCurrentUser } from '@/lib/hooks/useCurrentUser'
import { createId } from '@/lib/utils/id'
import type { LearningTrack } from '@/lib/db/types'

export default function SkillsPage() {
  const userId = useCurrentUserId()
  const user = useCurrentUser()
  const tracks = useLiveQuery(() => (userId ? db.learningTracks.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const customSkills = tracks.filter((t) => user?.skillsToLearn.includes(t.topic))
  const skillNames = user?.skillsToLearn ?? []

  async function updateSkills(next: string[]) {
    if (!userId || !user) return
    await db.userProfiles.update(userId, { skillsToLearn: next })
  }

  async function setStatus(topic: string, status: LearningTrack['status']) {
    if (!userId) return
    const existing = tracks.find((t) => t.topic === topic)
    const progressPct = status === 'not-started' ? 0 : status === 'in-progress' ? 50 : 100
    if (existing) await db.learningTracks.update(existing.id, { status, progressPct })
    else await db.learningTracks.add({ id: createId(), userId, topic, status, progressPct })
  }

  return (
    <div className="space-y-5">
      <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Skill Development</h2>

      <Card className="!p-4">
        <p className="text-[12.5px] mb-2" style={{ color: 'var(--color-text-secondary)' }}>Skills you want to learn</p>
        <TagListEditor values={skillNames} onChange={updateSkills} placeholder="e.g. Rust, Kubernetes..." />
      </Card>

      {skillNames.length === 0 ? (
        <Card><EmptyState icon={Rocket} title="No skills added yet" description="Add a skill above to start tracking your progress." /></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {skillNames.map((skill) => {
            const track = customSkills.find((t) => t.topic === skill)
            const status = track?.status ?? 'not-started'
            const pct = track?.progressPct ?? 0
            return (
              <Card key={skill} className="!p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[13px] font-medium truncate">{skill}</p>
                  <button onClick={() => updateSkills(skillNames.filter((s) => s !== skill))}>
                    <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} />
                  </button>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden mb-2.5" style={{ background: 'var(--color-border)' }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--color-success)' }} />
                </div>
                <Select value={status} onChange={(e) => setStatus(skill, e.target.value as LearningTrack['status'])}>
                  <option value="not-started">Not started</option>
                  <option value="in-progress">In progress</option>
                  <option value="proficient">Proficient</option>
                </Select>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
