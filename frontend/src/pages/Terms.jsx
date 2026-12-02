import LegalPage from '../components/layout/LegalPage.jsx'

const list = 'm-0 flex list-disc flex-col gap-2 pl-6 marker:text-accent'

const sections = [
  {
    title: 'Your account',
    content: (
      <p className="m-0">
        You are responsible for what happens on your account, so keep your password to yourself. Please give a real
        email address, so you can reset your password if you forget it.
      </p>
    ),
  },
  {
    title: 'What you post',
    content: (
      <p className="m-0">
        Your reviews, lists, and other writing stay yours. By posting them you let Reelix show them to others,
        according to your privacy setting. Only post things you wrote yourself.
      </p>
    ),
  },
  {
    title: 'Be kind',
    content: (
      <>
        <p className="m-0">Please don’t post:</p>
        <ul className={list}>
          <li>spam or advertising</li>
          <li>abuse, hate, or threats toward other people</li>
          <li>spoilers without a warning</li>
          <li>anything illegal</li>
        </ul>
        <p className="m-0">
          Members can report reviews. Moderators may hide a review, or suspend an account, that breaks these rules.
        </p>
      </>
    ),
  },
  {
    title: 'Film information',
    content: (
      <p className="m-0">
        Film details and posters come from TMDB and belong to their owners. This product uses the TMDB API but is not
        endorsed or certified by TMDB.
      </p>
    ),
  },
  {
    title: 'No promises',
    content: (
      <p className="m-0">
        Reelix is provided as it is. We try to keep it running and correct, but we can’t promise it will always be
        available or free of mistakes.
      </p>
    ),
  },
  {
    title: 'Changes',
    content: <p className="m-0">If we change these terms, we will update the date at the top.</p>,
  },
]

export default function Terms() {
  return (
    <LegalPage
      title="Terms"
      updated="23 October 2026"
      intro="By using Reelix you agree to these simple rules."
      sections={sections}
    />
  )
}