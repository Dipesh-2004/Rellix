import LegalPage, { LegalHeading } from '../components/layout/LegalPage.jsx'

export default function Privacy() {
  return (
    <LegalPage title="Privacy" updated="23 October 2026">
      <p className="m-0">
        Reelix is a place to log the films you watch. This page explains what we keep about you and why, in plain
        words.
      </p>

      <LegalHeading>What we keep</LegalHeading>
      <ul className="m-0 list-disc pl-6">
        <li>Your account: username, email address, and a scrambled (hashed) version of your password. We never store your real password.</li>
        <li>If you use “Continue with Google”: your Google name, email address, and profile picture, as Google shares them with us. We never see your Google password.</li>
        <li>What you add: diary entries, ratings, reviews, watchlist, lists, and the members you follow.</li>
        <li>Profile details you choose to add: display name, bio, and picture.</li>
        <li>Reports you send about reviews, so a moderator can look at them.</li>
      </ul>

      <LegalHeading>Who can see it</LegalHeading>
      <ul className="m-0 list-disc pl-6">
        <li>A <strong className="text-ink">public</strong> profile shows your stats, recent films, and reviews to everyone.</li>
        <li>A <strong className="text-ink">private</strong> profile hides your stats, diary, and reviews from other members. Your ratings still count in the film’s total average, as plain numbers that cannot be traced to you.</li>
        <li>A <strong className="text-ink">private</strong> list can only be seen by you.</li>
        <li>Your email address is never shown to other members.</li>
        <li>The small Reelix team that runs the site can see member email addresses, sign-up dates, and activity counts. They can read the reviews of public profiles, and can hide a review or suspend an account that breaks the rules. They cannot read the diary or reviews of a private profile.</li>
      </ul>

      <LegalHeading>Browser storage</LegalHeading>
      <p className="m-0">
        To keep you signed in, Reelix saves a sign-in token in your browser’s storage. It is needed for the site to
        work. We don’t use advertising or tracking cookies.
      </p>

      <LegalHeading>Film information</LegalHeading>
      <p className="m-0">
        Film details and posters come from TMDB. Our server asks TMDB for them, so your browser does not talk to TMDB
        and TMDB does not receive your account details. This product uses the TMDB API but is not endorsed or
        certified by TMDB.
      </p>

      <LegalHeading>Your choices</LegalHeading>
      <p className="m-0">
        You can edit or delete your diary entries and lists at any time, and switch your profile between public and
        private in Settings. To have your account and everything in it deleted, contact us using the Contact page.
      </p>

      <LegalHeading>Changes</LegalHeading>
      <p className="m-0">If we change this page, we will update the date at the top.</p>
    </LegalPage>
  )
}