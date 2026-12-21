import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { usePublicSettings } from '../hooks/usePublicSettings.js';
import { BrandLogo } from './BrandLogo.jsx';

export function Footer() {
  const { t, i18n } = useTranslation();
  const settings = usePublicSettings();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);

  const pickupHours =
    lang === 'en'
      ? settings?.pickupHoursEn || 'Monday to Friday 8 AM–7 PM · Saturdays 8 AM–1 PM (demo)'
      : settings?.pickupHoursEs || 'Lunes a viernes 8 a 19 h · Sábados 8 a 13 h (demo)';
  const whatsappDigits = (settings?.whatsapp || '5491100000000').replace(/\D/g, '');
  const phone = settings?.phone || '011 0000-0000';
  const address = settings?.address || 'Av. Parche y calle Repuesto 1200, CABA';
  const email = settings?.contactEmail || 'contacto@micaucho.example';

  return (
    <footer className="border-top mt-auto pt-5 pb-4" style={{ backgroundColor: 'var(--surface)' }}>
      <div className="container">
        <div className="row g-4 pb-4 border-bottom">
          <div className="col-12 col-md-4">
            <div className="mb-2">
              <BrandLogo height={30} />
            </div>
            <p className="text-sm mb-2" style={{ color: 'var(--text-muted)' }}>
              {t('brand.tagline')}
            </p>
            <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
              <i className="bi bi-geo-alt me-1" aria-hidden="true" />
              {address}
            </p>
          </div>

          <div className="col-12 col-md-4">
            <h2 className="h6 fw-bold mb-3">{t('footer.navTitle')}</h2>
            <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
              <li>
                <Link to="/" className="text-decoration-none">
                  {t('nav.home')}
                </Link>
              </li>
              <li>
                <Link to="/productos" className="text-decoration-none">
                  {t('nav.products')}
                </Link>
              </li>
              <li>
                <Link to="/arrepentimiento" className="text-decoration-none fw-semibold">
                  {t('footer.withdrawalButton')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-12 col-md-4">
            <h2 className="h6 fw-bold mb-3">{t('footer.contactTitle')}</h2>
            <p className="text-sm mb-2" style={{ color: 'var(--text-muted)' }}>
              <i className="bi bi-clock me-1" aria-hidden="true" />
              {pickupHours}
            </p>
            <p className="text-sm mb-2">
              <a href={`tel:${phone.replace(/\s+/g, '')}`} className="text-decoration-none me-3">
                <i className="bi bi-telephone me-1" aria-hidden="true" />
                {phone}
              </a>
              <a href={`mailto:${email}`} className="text-decoration-none">
                <i className="bi bi-envelope me-1" aria-hidden="true" />
                {email}
              </a>
            </p>
            <div className="d-flex flex-wrap gap-2">
              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-outline-success touch-target"
              >
                <i className="bi bi-whatsapp me-1" aria-hidden="true" />
                {t('footer.whatsapp')}
              </a>
              {settings?.instagramUrl && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-outline-secondary touch-target"
                  aria-label="Instagram"
                >
                  <i className="bi bi-instagram" aria-hidden="true" />
                </a>
              )}
              {settings?.facebookUrl && (
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-outline-secondary touch-target"
                  aria-label="Facebook"
                >
                  <i className="bi bi-facebook" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="pt-3 d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 text-sm">
          <div className="d-flex flex-wrap gap-3">
            <Link to="/arrepentimiento" className="text-decoration-none fw-semibold">
              {t('footer.withdrawalButton')}
            </Link>
            <Link to="/terminos" className="text-decoration-none">
              {t('footer.terms')}
            </Link>
            <Link to="/privacidad" className="text-decoration-none">
              {t('footer.privacy')}
            </Link>
            <Link to="/cookies" className="text-decoration-none">
              {t('footer.cookies')}
            </Link>
            <a
              href="https://www.argentina.gob.ar/economia/comercio/defensadelconsumidor"
              target="_blank"
              rel="noopener noreferrer"
              className="text-decoration-none"
            >
              {t('footer.consumerDefense')}
            </a>
          </div>
          <div style={{ color: 'var(--text-muted)' }}>
            {settings?.legalName || 'Mi Caucho (demo)'} · CUIT{' '}
            {settings?.cuit || '30-00000000-0 (demo)'} · © {new Date().getFullYear()}{' '}
            {t('footer.rights')}
          </div>
        </div>
      </div>
    </footer>
  );
}
