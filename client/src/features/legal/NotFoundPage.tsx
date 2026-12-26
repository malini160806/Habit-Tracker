import { useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export default function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <div className="min-h-screen grid place-items-center px-4 text-center" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      <div>
        <div
          className="h-14 w-14 rounded-2xl grid place-items-center mx-auto mb-5"
          style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-pink))' }}
        >
          <Sparkles className="h-7 w-7" style={{ color: 'var(--color-bg)' }} />
        </div>
        <p className="text-[52px] leading-none mb-2" style={{ fontFamily: 'var(--font-display)' }}>404</p>
        <p className="text-[15px] mb-6" style={{ color: 'var(--color-text-secondary)' }}>
          This page doesn't exist — but your progress is right where you left it.
        </p>
        <Button onClick={() => navigate('/')}>Back to home</Button>
      </div>
    </div>
  )
}
