import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import Books from './pages/Books.jsx'
import BookDetails from './pages/BookDetails.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <header>
      <Link to="/" className="brand">BookNest</Link>
      <nav><Link to="/books">Books</Link></nav>
    </header>
    <main>
      <Routes>
        <Route path="/" element={<Books />} />
        <Route path="/books" element={<Books />} />
        <Route path="/books/:id" element={<BookDetails />} />
        <Route path="*" element={<p>Page not found.</p>} />
      </Routes>
    </main>
  </BrowserRouter>,
)
