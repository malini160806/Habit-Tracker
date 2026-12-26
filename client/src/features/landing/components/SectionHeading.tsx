export function SectionHeading({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return (
    <div className="text-center max-w-[640px] mx-auto">
      {eyebrow && (
        <p className="text-[12px] uppercase tracking-[0.12em] mb-3" style={{ color: 'var(--color-primary)' }}>{eyebrow}</p>
      )}
      <h2 className="text-[28px] md:text-[36px] font-semibold tracking-tight" style={{ color: 'var(--color-text)' }}>{title}</h2>
      {description && (
        <p className="mt-3 text-[15px] leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>{description}</p>
      )}
    </div>
  )
}
