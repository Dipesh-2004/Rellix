import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="min-h-screen p-10">
      <h1 className="text-5xl font-bold">Page not found</h1>
      <Link to="/" className="mt-6 inline-block text-accent">Back to Home</Link>
    </main>
  )
}