import { Link } from 'react-router-dom'
import LegalPage, { LegalHeading } from '../components/layout/LegalPage.jsx'

export default function About() {
  return (
    <LegalPage title="About">
      <p className="m-0">
        Reelix is a place to log the films you watch, rate them, write down what you thought, and find what to watch
        next.
      </p>

      <LegalHeading>What you can do</LegalHeading>
      <ul className="m-0 list-disc pl-6">
        <li>Keep a diary of every film you watch, with a rating and a review.</li>
        <li>Save films to a watchlist, and make lists to share with others.</li>
        <li>Follow members with good taste, and read what they think.</li>
        <li>See where a film is streaming, who is in it, and watch its trailer.</li>
        <li>Get recommendations based on the films you rate.</li>
      </ul>

      <LegalHeading>Where the film information comes from</LegalHeading>
      <p className="m-0">
        Film details, cast and crew, trailers and streaming availability come from TMDB, and streaming data is
        provided by JustWatch. IMDb ratings are supplied through the OMDb API.
      </p>
      <p className="m-0">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>

      <LegalHeading>Who makes it</LegalHeading>
      {/* Change this paragraph if you want to say more about who you are. */}
      <p className="m-0">
        Reelix is a small independent project, built for people who love films. It is still growing, and your
        feedback helps shape it.
      </p>

      <LegalHeading>Get in touch</LegalHeading>
      <p className="m-0">
        Have a question or an idea? Visit the{' '}
        <Link to="/contact" className="font-semibold text-accent underline">
          Contact
        </Link>{' '}
        page. To see how we handle your information, read our{' '}
        <Link to="/privacy" className="font-semibold text-accent underline">
          Privacy
        </Link>{' '}
        page.
      </p>
    </LegalPage>
  )
}