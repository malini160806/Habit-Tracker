import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react'
import clsx from 'clsx'

const fieldStyle = {
  background: 'var(--color-bg-secondary)',
  borderColor: 'var(--color-border)',
  color: 'var(--color-text)',
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <label className="block text-[12.5px] font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>
      {children}
    </label>
  )
}

export function ErrorText({ children }: { children?: string }) {
  if (!children) return null
  return <p className="text-[12px] mt-1" style={{ color: 'var(--color-danger)' }}>{children}</p>
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={clsx('w-full rounded-lg border px-3 py-2 text-[13.5px] outline-none focus:ring-2', className)}
      style={{ ...fieldStyle, ['--tw-ring-color' as string]: 'var(--color-primary)' }}
      {...props}
    />
  )
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={clsx('w-full rounded-lg border px-3 py-2 text-[13.5px] outline-none focus:ring-2 resize-none', className)}
      style={{ ...fieldStyle, ['--tw-ring-color' as string]: 'var(--color-primary)' }}
      {...props}
    />
  )
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={clsx('w-full rounded-lg border px-3 py-2 text-[13.5px] outline-none focus:ring-2', className)}
      style={{ ...fieldStyle, ['--tw-ring-color' as string]: 'var(--color-primary)' }}
      {...props}
    >
      {children}
    </select>
  )
}
