import LegalPage from '../components/layout/LegalPage.jsx'

const list = 'm-0 flex list-disc flex-col gap-2 pl-6 marker:text-accent'

const sections = [
  {
    title: 'What we keep',
    content: (
      <ul className={list}>
        <li>Your account: username, email address, and a scrambled (hashed) version of your password. We never store your real password.</li>
        <li>If you use “Continue with Google”: your Google name, email address, and profile picture, as Google shares them with us. We never see your Google password.</li>
        <li>What you add: diary entries, ratings, reviews, watchlist, lists, the films you are “Interested” in, and the members you follow.</li>
        <li>Notifications we send you inside Reelix, for example when a film you were waiting for is released.</li>
        <li>Profile details you choose to add: display name, bio, and picture.</li>
        <li>Reports you send about reviews, so a moderator can look at them.</li>
        <li>Visits: once a day for each browser, we record the date and how many pages it opened. If you are signed in, this is linked to your account, so the team can see which members are active. If you are not signed in, it is linked only to a random number kept in your browser, never to your name. We don’t store your IP address, and we delete these records after 90 days. If your browser sends “Do Not Track” or “Global Privacy Control”, we record nothing about your visits.</li>
      </ul>
    ),
  },
  {
    title: 'Who can see it',
    content: (
      <ul className={list}>
        <li>A <strong className="text-ink">public</strong> profile shows your stats, recent films, and reviews to everyone.</li>
        <li>A <strong className="text-ink">private</strong> profile hides your stats, diary, and reviews from other members. Your ratings still count in the film’s total average, as plain numbers that cannot be traced to you.</li>
        <li>A <strong className="text-ink">private</strong> list can only be seen by you.</li>
        <li>Reviews are only shown to members who are signed in.</li>
        <li>Your email address is never shown to other members.</li>
        <li>The small Reelix team that runs the site can see member email addresses, sign-up dates, and activity counts. They can read the reviews of public profiles, and can hide a review or suspend an account that breaks the rules. They cannot read the diary or reviews of a private profile.</li>
        <li>Visit figures, including which signed-in members visited and how often, can be seen by admins only.</li>
      </ul>
    ),
  },
  {
    title: 'Browser storage',
    content: (
      <p className="m-0">
        To keep you signed in, Reelix saves a sign-in token in your browser’s storage. It is needed for the site to
        work. We also remember the country you pick under “Where to watch”, only in your browser, so you don’t have
        to pick it again, and we keep a random visitor number in your browser, which is used to count visits as
        described above. We don’t use advertising or tracking cookies.
      </p>
    ),
  },
  {
    title: 'Film information and credits',
    content: (
      <>
        <p className="m-0">
          Film details, cast and crew, trailers and streaming availability come from TMDB. Our server asks TMDB for
          them, so TMDB does not receive your account details. Posters and photos load from TMDB’s image servers,
          which means your browser contacts those servers the way it does for any picture on a web page.
        </p>
        <ul className={list}>
          <li>This product uses the TMDB API but is not endorsed or certified by TMDB.</li>
          <li>Streaming availability data is provided by JustWatch.</li>
          <li>IMDb ratings are supplied through the OMDb API. IMDb is a trademark of its owner, and Reelix is not affiliated with it.</li>
        </ul>
      </>
    ),
  },
  {
    title: 'Trailers and links',
    content: (
      <p className="m-0">
        When you press Play on a trailer, the video is loaded from YouTube. YouTube then receives your connection
        details, as it does on any site that shows its videos. The player is not loaded until you press Play. Links
        to streaming services, IMDb and YouTube take you to other websites, which have their own privacy rules.
      </p>
    ),
  },
  {
    title: 'Your choices',
    content: (
      <p className="m-0">
        You can edit or delete your diary entries and lists at any time, and switch your profile between public and
        private in Settings. You can also delete your whole account yourself in Settings. This removes your profile,
        diary, reviews, lists, watchlist and follows. If anything can’t be removed completely, your name, email,
        picture and bio are wiped and the account is closed, so it can no longer be linked to you. If you have a
        question, use the Contact page.
      </p>
    ),
  },
  {
    title: 'Changes',
    content: <p className="m-0">If we change this page, we will update the date at the top.</p>,
  },
]

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy"
      updated="24 November 2026"
      intro="Reelix is a place to log the films you watch. This page explains what we keep about you and why, in plain words."
      sections={sections}
    />
  )
}