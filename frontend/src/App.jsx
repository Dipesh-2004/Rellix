
import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'

import VisitTracker from './components/VisitTracker.jsx'
import Home from './pages/Home.jsx'
import Search from './pages/Search.jsx'
import Movies from './pages/Movies.jsx'
import Movie from './pages/Movie.jsx'
import Person from './pages/Person.jsx'
import Diary from './pages/Diary.jsx'
import Watchlist from './pages/Watchlist.jsx'
import Interested from './pages/Interested.jsx'
import Lists from './pages/Lists.jsx'
import ListDetail from './pages/ListDetail.jsx'
import Community from './pages/Community.jsx'
import Admin from './pages/Admin.jsx'
import Profile from './pages/Profile.jsx'
import Settings from './pages/Settings.jsx'
import SignIn from './pages/SignIn.jsx'
import SignUp from './pages/SignUp.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import About from './pages/About Us.jsx'
import Privacy from './pages/Privacy.jsx'
import Terms from './pages/Terms.jsx'
import Contact from './pages/Contact.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  const { pathname } = useLocation()

  // Automatically scroll to top whenever the page changes
  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'smooth',
    })
  }, [pathname])

  return (
    <>
      <VisitTracker />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/search" element={<Search />} />
        <Route path="/movies" element={<Movies />} />
        <Route path="/movie/:id" element={<Movie />} />
        <Route path="/person/:id" element={<Person />} />
        <Route path="/diary" element={<Diary />} />
        <Route path="/watchlist" element={<Watchlist />} />

        {/* The header link says "Watchlists". */}
        <Route path="/watchlists" element={<Watchlist />} />

        <Route path="/interested" element={<Interested />} />
        <Route path="/lists" element={<Lists />} />
        <Route path="/lists/:id" element={<ListDetail />} />
        <Route path="/community" element={<Community />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/admin/reports" element={<Admin />} />
        <Route path="/u/:username" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/about" element={<About />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  )
}
