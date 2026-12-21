import { useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from '../../components/BrandLogo.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAdminAuth } from '../../hooks/useAdminAuth.js';

export default function AdminLayout() {
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { notifySuccess } = useToast();
  const { admin, loading, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">{t('common.loading')}</span>
        </div>
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  const currentLang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);

  const handleLogout = async () => {
    await logout();
    notifySuccess(t('admin.loggedOut'));
    navigate('/admin/login', { replace: true });
  };

  const navItems = [
    { to: '/admin', end: true, icon: 'bi-speedometer2', label: t('admin.nav.dashboard') },
    { to: '/admin/orders', icon: 'bi-receipt', label: t('admin.nav.orders') },
    {
      to: '/admin/withdrawals',
      icon: 'bi-arrow-counterclockwise',
      label: t('admin.nav.withdrawals'),
    },
    { to: '/admin/products', icon: 'bi-disc', label: t('admin.nav.products') },
    { to: '/admin/inventory', icon: 'bi-box-seam', label: t('admin.nav.inventory') },
    { to: '/admin/settings', icon: 'bi-gear', label: t('admin.nav.settings') },
  ];

  const renderLinks = (onNavigate) => (
    <nav className="d-flex flex-column gap-1" aria-label={t('admin.panelTitle')}>
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
          onClick={onNavigate}
        >
          <i className={`bi ${item.icon}`} aria-hidden="true" />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="d-flex min-vh-100">
      <aside className="admin-sidebar d-none d-lg-flex flex-column p-3">
        <Link to="/admin" className="text-decoration-none mb-4 px-1">
          <BrandLogo height={30} />
        </Link>
        <div className="flex-grow-1">{renderLinks()}</div>
        <div className="pt-3 border-top">
          <div className="text-sm text-truncate mb-2" style={{ color: 'var(--text-muted)' }}>
            {admin.email}
          </div>
          <Link to="/" className="btn btn-outline-secondary btn-sm w-100 mb-2 touch-target">
            <i className="bi bi-shop me-2" aria-hidden="true" />
            {t('common.backToStore')}
          </Link>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm w-100 touch-target"
            onClick={handleLogout}
          >
            <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
            {t('admin.logout')}
          </button>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div
          className="offcanvas offcanvas-start show d-lg-none"
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          style={{ visibility: 'visible', backgroundColor: 'var(--surface)' }}
        >
          <div className="offcanvas-header border-bottom">
            <BrandLogo height={28} />
            <button
              type="button"
              className="btn-close"
              aria-label={t('common.close')}
              onClick={() => setMobileMenuOpen(false)}
            />
          </div>
          <div className="offcanvas-body d-flex flex-column">
            <div className="flex-grow-1">{renderLinks(() => setMobileMenuOpen(false))}</div>
            <div className="pt-3 border-top">
              <div className="text-sm text-truncate mb-2" style={{ color: 'var(--text-muted)' }}>
                {admin.email}
              </div>
              <Link
                to="/"
                className="btn btn-outline-secondary w-100 mb-2 touch-target"
                onClick={() => setMobileMenuOpen(false)}
              >
                {t('common.backToStore')}
              </Link>
              <button
                type="button"
                className="btn btn-outline-danger w-100 touch-target"
                onClick={handleLogout}
              >
                {t('admin.logout')}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-grow-1 d-flex flex-column min-w-0">
        <header
          className="border-bottom px-3 py-2 d-flex align-items-center justify-content-between sticky-top"
          style={{ backgroundColor: 'var(--surface)' }}
        >
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary d-lg-none touch-target"
              aria-label={t('admin.openMenu')}
              onClick={() => setMobileMenuOpen(true)}
            >
              <i className="bi bi-list fs-5" aria-hidden="true" />
            </button>
            <span className="fw-semibold">{t('admin.panelTitle')}</span>
          </div>

          <div className="d-flex align-items-center gap-2">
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
              onClick={() => i18n.changeLanguage(currentLang === 'es' ? 'en' : 'es')}
              aria-label={t('nav.language')}
            >
              {currentLang}
            </button>
          </div>
        </header>

        <main className="p-3 p-md-4 flex-grow-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
