import { Link } from 'react-router-dom'
import LegalPage, { LegalHeading } from '../components/layout/LegalPage.jsx'

// Change this to the real address people should write to.
const CONTACT_EMAIL = 'reelix529@gmail.com'

export default function Contact() {
  return (
    <LegalPage title="Contact">
      <p className="m-0">Questions, ideas, or a problem with your account? We’d like to hear from you.</p>

      <p className="m-0">
        Email us at{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-accent underline">
          {CONTACT_EMAIL}
        </a>
        .
      </p>

      <LegalHeading>Common reasons to write</LegalHeading>
      <ul className="m-0 list-disc pl-6">
        <li>You want your account and its data deleted.</li>
        <li>You found a bug or something that looks wrong.</li>
        <li>You have an idea to make Reelix better.</li>
      </ul>

      <p className="m-0">
        To report a review, use the <strong className="text-ink">Report</strong> link under it. Our moderators look at
        every report. Also see our{' '}
        <Link to="/privacy" className="font-semibold text-accent underline">
          Privacy
        </Link>{' '}
        and{' '}
        <Link to="/terms" className="font-semibold text-accent underline">
          Terms
        </Link>
        .
      </p>
    </LegalPage>
  )
}