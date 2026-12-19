import { useLiveQuery } from 'dexie-react-hooks'
import { Card } from '@/components/ui/Card'
import { Select } from '@/components/ui/Field'
import { VocabularySection } from './VocabularySection'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { createId } from '@/lib/utils/id'
import type { LearningTrack } from '@/lib/db/types'

const TOPICS = ['System design', 'Backend development', 'Distributed systems', 'Database engineering', 'DevOps', 'Cloud computing', 'AI & machine learning', 'Data engineering']

export default function LearningPage() {
  const userId = useCurrentUserId()
  const tracks = useLiveQuery(() => (userId ? db.learningTracks.where('userId').equals(userId).toArray() : []), [userId]) ?? []

  async function setStatus(topic: string, status: LearningTrack['status']) {
    if (!userId) return
    const existing = tracks.find((t) => t.topic === topic)
    const progressPct = status === 'not-started' ? 0 : status === 'in-progress' ? 50 : 100
    if (existing) {
      await db.learningTracks.update(existing.id, { status, progressPct })
    } else {
      await db.learningTracks.add({ id: createId(), userId, topic, status, progressPct })
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Learning</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {TOPICS.map((topic) => {
          const track = tracks.find((t) => t.topic === topic)
          const status = track?.status ?? 'not-started'
          const pct = track?.progressPct ?? 0
          return (
            <Card key={topic} className="!p-4">
              <p className="text-[13px] font-medium mb-2">{topic}</p>
              <div className="h-1.5 rounded-full overflow-hidden mb-2.5" style={{ background: 'var(--color-border)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--color-primary)' }} />
              </div>
              <Select value={status} onChange={(e) => setStatus(topic, e.target.value as LearningTrack['status'])}>
                <option value="not-started">Not started</option>
                <option value="in-progress">In progress</option>
                <option value="proficient">Proficient</option>
              </Select>
            </Card>
          )
        })}
      </div>

      <VocabularySection />
    </div>
  )
}
