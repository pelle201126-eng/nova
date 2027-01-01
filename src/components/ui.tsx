import { Check, Plus, X, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { uid } from '../lib/factory'
import { t } from '../lib/i18n'
import type { CheckItem, Priority, Status } from '../lib/types'
import { priorityLabel, statusLabel } from '../lib/labels'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'secondary' | 'ghost' | 'danger'; icon?: LucideIcon }
export function Button({ kind = 'secondary', icon: Icon, className, children, ...p }: BtnProps) {
  const look = {
    primary: 'bg-accent text-on-accent font-medium hover:brightness-110',
    secondary: 'border border-line bg-raised hover:bg-hover hover:border-strong',
    ghost: 'text-mute hover:bg-hover hover:text-ink',
    danger: 'text-danger hover:bg-hover',
  }[kind]
  return (
    <button type="button" className={cx('inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 whitespace-nowrap transition pointer-coarse:h-10', look, className)} {...p}>
      {Icon && <Icon size={15} strokeWidth={1.75} />}
      {children}
    </button>
  )
}

export function IconButton({ icon: Icon, label, className, size = 16, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string; size?: number }) {
  return (
    <button type="button" aria-label={label} title={label} className={cx('inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-mute transition hover:bg-hover hover:text-ink pointer-coarse:size-10', className)} {...p}>
      <Icon size={size} strokeWidth={1.75} />
    </button>
  )
}

export function Page({ title, sub, actions, children, wide }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cx('mx-auto w-full px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-16', wide ? 'max-w-[1400px]' : 'max-w-[1080px]')}>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {sub && <p className="mt-0.5 text-mute">{sub}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  )
}

export function Card({ title, action, children, className, pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cx('card min-w-0', className)}>
      {title && (
        <div className="flex min-h-11 items-center justify-between gap-2 border-b border-line px-4">
          <h2 className="font-medium">{title}</h2>
          {action}
        </div>
      )}
      <div className={pad ? 'p-4' : undefined}>{children}</div>
    </section>
  )
}

export function Progress({ value, label, className }: { value: number; label?: string; className?: string }) {
  return (
    <div role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? t('Framsteg')} className={cx('h-1.5 w-full overflow-hidden rounded-full bg-hover', className)}>
      <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${value}%` }} />
    </div>
  )
}

export function Ring({ value, size = 120, stroke = 7, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--hover)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} opacity={value ? 1 : 0} className="transition-[stroke-dashoffset] duration-500" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}

export function Empty({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <Icon size={22} strokeWidth={1.5} className="mb-3 text-faint" />
      <p className="font-medium">{title}</p>
      {text && <p className="mt-1 max-w-sm text-mute">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Tabs<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string; count?: number }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full gap-0.5 overflow-x-auto rounded-lg border border-line bg-side p-0.5">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={cx('h-7 shrink-0 rounded-md px-2.5 transition pointer-coarse:h-9', value === o.id ? 'bg-hover text-ink' : 'text-mute hover:text-ink')}>
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 text-faint tabular-nums">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block min-w-0', className)}>
      <span className="mb-1 block text-[13px] text-mute">{label}</span>
      {children}
    </label>
  )
}

export function Select<T extends string>({ value, options, onChange, label, className }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; label?: string; className?: string }) {
  return (
    <select aria-label={label} className={cx('field', className)} value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx('relative h-5 w-9 shrink-0 rounded-full transition', on ? 'bg-accent' : 'bg-strong')}>
      <span className={cx('absolute top-0.5 left-0.5 size-4 rounded-full transition', on ? 'translate-x-4 bg-on-accent' : 'bg-ink')} />
    </button>
  )
}

/** Modal eller sidopanel på <dialog>, som ger fokusfälla, Esc och rätt lager på köpet. */
export function Modal({ onClose, children, side, label, className }: { onClose: () => void; children: ReactNode; side?: boolean; label: string; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    if (!el.open) el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); onClose() } }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose() }}
      className={cx(
        'border border-line bg-panel p-0 shadow-2xl shadow-black/40',
        side
          ? 'slide m-0 ml-auto h-dvh max-h-none w-full max-w-none rounded-none border-y-0 border-r-0 sm:max-w-[500px]'
          : 'rise mx-auto mt-[12vh] max-h-[76dvh] w-[calc(100%-24px)] max-w-[560px] rounded-xl',
        className,
      )}
    >
      {children}
    </dialog>
  )
}

/** Sidopanel för formulär. Varnar en gång innan osparade ändringar kastas. */
export function FormPanel({ title, dirty, canSave, onSave, onClose, onDelete, children }: { title: string; dirty: boolean; canSave: boolean; onSave: () => void; onClose: () => void; onDelete?: () => void; children: ReactNode }) {
  const [warned, setWarned] = useState(false)
  const close = () => (dirty && !warned ? setWarned(true) : onClose())
  return (
    <Modal side label={title} onClose={close}>
      <form
        className="flex h-full flex-col"
        onSubmit={(e) => { e.preventDefault(); if (canSave) onSave() }}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canSave) { e.preventDefault(); onSave() } }}
      >
        <div className="flex h-13 shrink-0 items-center justify-between border-b border-line pr-2.5 pl-5">
          <h2 className="font-medium">{title}</h2>
          <IconButton icon={X} label={t('Stäng')} onClick={close} />
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">{children}</div>
        <div className="shrink-0 border-t border-line px-5 py-3">
          {warned && dirty && <p role="alert" className="mb-2 text-warn">{t('Du har ändringar som inte är sparade.')}</p>}
          <div className="flex items-center gap-2">
            {onDelete && <Button kind="danger" onClick={onDelete}>{t('Radera')}</Button>}
            <span className="flex-1" />
            <Button kind="ghost" onClick={warned && dirty ? onClose : close}>{warned && dirty ? t('Kasta ändringar') : t('Avbryt')}</Button>
            <Button kind="primary" type="submit" disabled={!canSave}>{t('Spara')}</Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

export function Checkbox({ on, onChange, label, round }: { on: boolean; onChange: () => void; label: string; round?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} aria-label={label} onClick={(e) => { e.stopPropagation(); onChange() }} className="group -m-1.5 inline-flex shrink-0 p-1.5">
      <span className={cx('flex size-[18px] items-center justify-center border transition', round ? 'rounded-full' : 'rounded-[5px]', on ? 'border-accent bg-accent text-on-accent' : 'border-strong group-hover:border-accent')}>
        {on && <Check size={12} strokeWidth={3} />}
      </span>
    </button>
  )
}

export function Checklist({ items, onChange, placeholder }: { items: CheckItem[]; onChange: (v: CheckItem[]) => void; placeholder: string }) {
  const [text, setText] = useState('')
  const add = () => { if (text.trim()) { onChange([...items, { id: uid(), title: text.trim(), done: false }]); setText('') } }
  return (
    <div className="rounded-lg border border-line">
      {items.map((i) => (
        <div key={i.id} className="group flex items-center gap-2.5 border-b border-line px-3 py-1.5">
          <Checkbox on={i.done} label={i.title} onChange={() => onChange(items.map((x) => (x.id === i.id ? { ...x, done: !x.done } : x)))} />
          <input aria-label={placeholder} className={cx('plain min-w-0', i.done && 'text-faint line-through')} value={i.title} onChange={(e) => onChange(items.map((x) => (x.id === i.id ? { ...x, title: e.target.value } : x)))} />
          <IconButton icon={X} size={14} label={t('Ta bort')} className="size-6" onClick={() => onChange(items.filter((x) => x.id !== i.id))} />
        </div>
      ))}
      <div className="flex items-center gap-2.5 px-3 py-1.5">
        <Plus size={16} className="text-faint" />
        <input aria-label={placeholder} placeholder={placeholder} className="plain h-7" value={text} onChange={(e) => setText(e.target.value)} onBlur={add} onKeyDown={(e) => { if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); add() } }} />
      </div>
    </div>
  )
}

/** Prioritet som fyllda staplar, så att den går att läsa utan färg. */
export function PriorityMark({ p }: { p: Priority }) {
  const n = { low: 1, medium: 2, high: 3, urgent: 4 }[p]
  return (
    <svg width="16" height="14" viewBox="0 0 16 14" role="img" aria-label={priorityLabel(p)} className={cx('shrink-0', p === 'urgent' ? 'text-danger' : p === 'high' ? 'text-warn' : 'text-mute')}>
      {[0, 1, 2, 3].map((i) => <rect key={i} x={i * 4} y={9 - i * 3} width="2.5" height={5 + i * 3} rx="1" fill="currentColor" opacity={i < n ? 1 : 0.22} />)}
    </svg>
  )
}

export function StatusMark({ s, size = 16 }: { s: Status; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" role="img" aria-label={statusLabel(s)} className={cx('shrink-0', s === 'done' || s === 'progress' ? 'text-accent' : 'text-faint')}>
      <circle cx="8" cy="8" r="6.5" fill={s === 'done' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" />
      {s === 'progress' && <path d="M8 4a4 4 0 0 1 0 8Z" fill="currentColor" />}
      {s === 'done' && <path d="m5.2 8.200 1.900 1.900 3.700-4" fill="none" stroke="var(--on-accent)" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round" />}
      {s === 'cancelled' && <path d="m5.800 5.800 4.400 4.400m0-4.400-4.400 4.400" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" />}
    </svg>
  )
}

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <path d="M16 2c1.100 8.400 5.600 12.900 14 14-8.400 1.100-12.900 5.600-14 14-1.100-8.400-5.600-12.900-14-14 8.400-1.100 12.900-5.600 14-14Z" fill="currentColor" />
    </svg>
  )
}
