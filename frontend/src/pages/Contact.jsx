import { Link } from 'react-router-dom'
import { PageShell } from '../components/layout/LegalPage.jsx'

// Change this to the real address people should write to.
const CONTACT_EMAIL = 'reelix529@gmail.com'

const reasons = [
  {
    label: 'A review',
    title: 'Report a review',
    text: 'Use the Report link under the review. Our moderators look at every report.',
  },
  {
    label: 'Your data',
    title: 'Delete your account',
    text: 'Open Settings and choose Delete account. If you can’t sign in, email us and we’ll help.',
  },
  {
    label: 'Your idea',
    title: 'Bug or idea',
    text: 'Found something that looks wrong, or have an idea to make Reelix better? Tell us.',
  },
]

export default function Contact() {
  return (
    <PageShell
      title="Contact"
      label="Get in touch"
      intro="Questions, ideas, or a problem with your account? We’d like to hear from you."
    >
      <div className="gutter pb-24">
        <div className="mx-auto max-w-[1000px]">
          {/* The main card: our email */}
          <div className="rounded-[28px] bg-accent p-8 text-accent-ink md:p-12">
            <div className="text-xs font-bold uppercase tracking-[0.14em] opacity-70">Email us</div>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-3 block break-all text-[clamp(26px,4.4vw,48px)] font-extrabold leading-[1.1] tracking-[-0.02em] underline-offset-4 hover:underline"
            >
              {CONTACT_EMAIL}
            </a>
            <p className="mt-4 max-w-[480px] text-base opacity-80">
              Write to us about anything below, or anything else on your mind.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-7 inline-flex h-14 items-center rounded-full bg-accent-ink px-8 text-base font-bold text-accent hover:opacity-90"
            >
              Send an email
            </a>
          </div>

          {/* Three common reasons to write */}
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            {reasons.map((r) => (
              <div key={r.title} className="rounded-[22px] border border-line bg-surface p-7">
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">{r.label}</div>
                <h2 className="m-0 mt-3 text-xl font-bold tracking-[-0.01em]">{r.title}</h2>
                <p className="mt-3 text-base leading-[1.65] text-ink-soft">{r.text}</p>
              </div>
            ))}
          </div>

          <p className="mt-10 text-center text-sm text-muted">
            Also see our{' '}
            <Link to="/privacy" className="font-semibold text-accent underline">
              Privacy
            </Link>{' '}
            and{' '}
            <Link to="/terms" className="font-semibold text-accent underline">
              Terms
            </Link>
            .
          </p>
        </div>
      </div>
    </PageShell>
  )
}