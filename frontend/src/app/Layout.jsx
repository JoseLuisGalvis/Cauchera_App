import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/Navbar.jsx';
import { Footer } from '../components/Footer.jsx';
import { CartOffcanvas } from '../components/CartOffcanvas.jsx';
import { CookieBanner } from '../components/CookieBanner.jsx';

export function Layout() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main className="flex-grow-1 py-4">
        <Outlet />
      </main>
      <Footer />
      <CartOffcanvas />
      <CookieBanner />
    </div>
  );
}
