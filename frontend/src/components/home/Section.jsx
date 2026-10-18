import ArrowLink from '../ui/ArrowLink.jsx'

export default function Section({ id, label, heading, text, linkTo, linkLabel, children }) {
  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="gutter flex flex-wrap items-center gap-12 border-t border-line py-[88px]"
    >
      <div className="min-w-0 flex-[0_1_300px]">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">{label}</div>
        <h2
          id={`${id}-heading`}
          className="mb-0 mt-4 text-[clamp(34px,4vw,46px)] font-extrabold leading-none tracking-[-0.03em]"
        >
          {heading}
        </h2>
        <p className="mt-5 max-w-[260px] text-[15px] text-ink-soft">{text}</p>
        <div className="mt-9">
          <ArrowLink to={linkTo}>{linkLabel}</ArrowLink>
        </div>
      </div>
      <div className="flex min-w-0 flex-[1_1_560px] gap-5 overflow-x-auto pb-3.5">{children}</div>
    </section>
  )
}