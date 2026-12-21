import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext.jsx';
import { usePublicSettings } from '../hooks/usePublicSettings.js';
import { useCart } from '../hooks/useCart.js';
import { BrandLogo } from './BrandLogo.jsx';

export function Navbar() {
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const settings = usePublicSettings();
  const { itemCount, pulseCount, openCart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  const currentLang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);
  const showDemoBanner = settings ? settings.demoMode : true;

  const handleLanguageToggle = () => {
    const nextLang = currentLang === 'es' ? 'en' : 'es';
    i18n.changeLanguage(nextLang);
  };

  return (
    <header className="sticky-top shadow-sm">
      {showDemoBanner && (
        <div className="demo-banner py-1 px-3 text-center" role="status">
          <i className="bi bi-info-circle me-2" aria-hidden="true" />
          {t('demoBanner')}
        </div>
      )}
      <nav
        className="navbar navbar-expand-lg border-bottom"
        style={{ backgroundColor: 'var(--surface)' }}
        aria-label="Main navigation"
      >
        <div className="container">
          <Link
            className="navbar-brand d-flex align-items-center gap-2 touch-target"
            to="/"
            aria-label={t('brand.name')}
            onClick={() => setMenuOpen(false)}
          >
            <BrandLogo height={30} />
          </Link>

          <div className="d-flex align-items-center gap-2 order-lg-2">
            <button
              type="button"
              className="btn btn-outline-secondary touch-target"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('nav.toggleThemeLight') : t('nav.toggleThemeDark')}
            >
              <i
                className={theme === 'dark' ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill'}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary touch-target fw-semibold text-uppercase"
              onClick={handleLanguageToggle}
              aria-label={t('nav.language')}
            >
              {currentLang}
            </button>

            <button
              type="button"
              className="btn btn-brand-accent touch-target position-relative px-3"
              onClick={openCart}
              aria-label={`${t('nav.cart')} (${itemCount})`}
            >
              <i className="bi bi-cart3 fs-5" aria-hidden="true" />
              {itemCount > 0 && (
                <span
                  key={pulseCount}
                  className="position-absolute top-0 start-100 translate-middle badge rounded-pill text-bg-dark cart-badge-pulse"
                >
                  {itemCount}
                </span>
              )}
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary d-lg-none touch-target"
              aria-expanded={menuOpen}
              aria-controls="mainNavbar"
              aria-label={t('nav.toggleMenu')}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <i className={menuOpen ? 'bi bi-x-lg' : 'bi bi-list'} aria-hidden="true" />
            </button>
          </div>

          <div
            className={`collapse navbar-collapse order-lg-1 ${menuOpen ? 'show' : ''}`}
            id="mainNavbar"
          >
            <ul className="navbar-nav me-auto my-2 my-lg-0">
              <li className="nav-item">
                <NavLink
                  className="nav-link touch-target px-3 justify-content-start justify-content-lg-center"
                  to="/"
                  end
                  onClick={() => setMenuOpen(false)}
                >
                  {t('nav.home')}
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink
                  className="nav-link touch-target px-3 justify-content-start justify-content-lg-center"
                  to="/productos"
                  onClick={() => setMenuOpen(false)}
                >
                  {t('nav.products')}
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink
                  className="nav-link touch-target px-3 justify-content-start justify-content-lg-center"
                  to="/admin"
                  onClick={() => setMenuOpen(false)}
                >
                  {t('nav.admin')}
                </NavLink>
              </li>
            </ul>
          </div>
        </div>
      </nav>
    </header>
  );
}
