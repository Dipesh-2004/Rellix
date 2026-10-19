export default function TextField({
  id,
  label,
  labelAside,
  hint,
  error,
  trailing,
  inputBg = 'bg-surface',
  ...props
}) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        {labelAside}
      </div>

      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={`h-[52px] w-full rounded-xl border pl-[18px] text-base text-ink placeholder:text-muted ${inputBg} ${
            error ? 'border-danger' : 'border-line-strong'
          } ${trailing ? 'pr-[76px]' : 'pr-[18px]'}`}
          {...props}
        />
        {trailing}
      </div>

      {hint && !error && (
        <span id={`${id}-hint`} className="text-[13px] text-muted">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} role="alert" className="text-[13px] text-danger">
          {error}
        </span>
      )}
    </div>
  )
}