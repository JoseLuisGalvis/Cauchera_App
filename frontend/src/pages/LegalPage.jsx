import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { usePublicSettings } from '../hooks/usePublicSettings.js';
import { usePageMeta } from '../hooks/usePageMeta.js';

export function LegalPage({ type }) {
  const { t, i18n } = useTranslation();
  const settings = usePublicSettings();
  const isEn = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2) === 'en';

  const legalName = settings?.legalName || 'Mi Caucho (demo)';
  const tradeName = settings?.tradeName || 'Mi Caucho';
  const cuit = settings?.cuit || '30-00000000-0 (demo)';
  const address = settings?.address || 'Av. Parche y calle Repuesto 1200, CABA';
  const email = settings?.contactEmail || 'contacto@micaucho.example';
  const phone = settings?.phone || '011 0000-0000';
  const hours = isEn
    ? settings?.pickupHoursEn || 'Monday to Friday 8 AM–7 PM · Saturdays 8 AM–1 PM (demo)'
    : settings?.pickupHoursEs || 'Lunes a viernes 8 a 19 h · Sábados 8 a 13 h (demo)';

  const titles = {
    terms: t('legal.terms.title'),
    privacy: t('legal.privacy.title'),
    cookies: t('legal.cookies.title'),
  };

  usePageMeta({
    title: `${titles[type]} — ${tradeName}`,
    description: t(`legal.${type}.subtitle`),
  });

  return (
    <div className="container py-2" style={{ maxWidth: '860px' }}>
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb mb-0 text-sm">
          <li className="breadcrumb-item">
            <Link to="/">{t('nav.home')}</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {titles[type]}
          </li>
        </ol>
      </nav>

      <article className="surface-card p-4 p-md-5">
        <h1 className="h2 mb-2">{titles[type]}</h1>
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
          {t(`legal.${type}.subtitle`)}
        </p>

        {type === 'terms' && (
          <div className="d-flex flex-column gap-3">
            <section>
              <h2 className="h5">
                {isEn ? '1. Store identification' : '1. Identificación del proveedor'}
              </h2>
              <p className="mb-0">
                {isEn
                  ? `${tradeName} (${legalName}, Tax ID / CUIT ${cuit}), located at ${address}. Contact: ${email} · ${phone}.`
                  : `${tradeName} (Razón social: ${legalName}, CUIT ${cuit}), con domicilio comercial en ${address}. Contacto: ${email} · ${phone}.`}
              </p>
            </section>
            <section>
              <h2 className="h5">
                {isEn ? '2. Prices & electronic payment' : '2. Precios y pago electrónico'}
              </h2>
              <p className="mb-0">
                {isEn
                  ? 'All prices are expressed in Argentine Pesos (ARS) with VAT included. Payment is processed exclusively through Mercado Pago Checkout Pro using electronic payment methods (credit/debit cards, account balance or Mercado Crédito). Cash coupons and in-store cash payments are not accepted. Stock is only confirmed and deducted upon verified Mercado Pago approval.'
                  : 'Todos los precios están expresados en Pesos Argentinos (ARS) e incluyen IVA. El pago se realiza exclusivamente de forma electrónica mediante Mercado Pago Checkout Pro (tarjetas de crédito/débito, dinero en cuenta o Mercado Crédito). No se aceptan pagos en efectivo ni cupones (Rapipago / Pago Fácil). El stock se descuenta únicamente cuando Mercado Pago acredita efectivamente el pago.'}
              </p>
            </section>
            <section>
              <h2 className="h5">
                {isEn
                  ? '3. In-store pickup only (no shipping)'
                  : '3. Retiro presencial exclusivamente (sin envíos)'}
              </h2>
              <p className="mb-0">
                {isEn
                  ? `Purchases are picked up exclusively at ${address} (${hours}). We do not offer shipping or workshop installation services. Once you receive our "Ready for pickup" email, you have 7 calendar days to pick up your order presenting your pickup code and DNI.`
                  : `Las compras se retiran únicamente en nuestro local de ${address} (${hours}). No realizamos envíos a domicilio ni servicios de taller/colocación. Una vez recibido el aviso "Disponible para retirar", el plazo de retiro es de 7 días corridos presentando el código de retiro y tu DNI.`}
              </p>
            </section>
            <section>
              <h2 className="h5">
                {isEn
                  ? '4. Right of withdrawal (10 calendar days)'
                  : '4. Derecho de arrepentimiento (10 días corridos)'}
              </h2>
              <p className="mb-0">
                {isEn
                  ? 'Under Argentine Consumer Protection Law No. 24.240 (Art. 34) and Res. 424/2020, you may revoke your purchase within 10 calendar days from purchase or delivery with no reason and at no cost using our '
                  : 'Conforme al Art. 34 de la Ley 24.240 de Defensa del Consumidor y Res. 424/2020, podés revocar tu compra dentro de los 10 días corridos desde la compra o entrega del producto, sin expresión de causa ni cargo, mediante el '}
                <Link to="/arrepentimiento" className="fw-semibold">
                  {t('footer.withdrawalButton')}
                </Link>
                .
              </p>
            </section>
            <section>
              <h2 className="h5">
                {isEn ? '5. Consumer Defense Authority' : '5. Defensa de las y los Consumidores'}
              </h2>
              <p className="mb-0">
                <a
                  href="https://www.argentina.gob.ar/economia/comercio/defensadelconsumidor"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t('footer.consumerDefense')}
                </a>
              </p>
            </section>
          </div>
        )}

        {type === 'privacy' && (
          <div className="d-flex flex-column gap-3">
            <section>
              <h2 className="h5">
                {isEn
                  ? '1. Data controller (Law 25.326)'
                  : '1. Responsable del tratamiento (Ley 25.326)'}
              </h2>
              <p className="mb-0">
                {isEn
                  ? `${legalName} (CUIT ${cuit}), located at ${address}, processes personal data in compliance with Argentine Personal Data Protection Law No. 25.326.`
                  : `${legalName} (CUIT ${cuit}), con domicilio en ${address}, trata tus datos personales conforme a la Ley 25.326 de Protección de Datos Personales de la República Argentina.`}
              </p>
            </section>
            <section>
              <h2 className="h5">
                {isEn ? '2. Data we collect and purpose' : '2. Datos recolectados y finalidad'}
              </h2>
              <p className="mb-0">
                {isEn
                  ? 'Because no customer account is required, we only collect your first name, last name, email, phone and DNI during checkout to process your order, verify payment with Mercado Pago, send transactional status emails and verify identity during in-store pickup. We never store credit card numbers or CVV codes.'
                  : 'Como no requerimos registro de cuenta para comprar, únicamente solicitamos nombre, apellido, correo electrónico, teléfono y DNI en el checkout para gestionar el pedido, validar el pago con Mercado Pago, enviar notificaciones transaccionales y verificar tu identidad al retirar en el local. Nunca almacenamos datos de tarjetas ni códigos de seguridad.'}
              </p>
            </section>
            <section>
              <h2 className="h5">
                {isEn ? '3. Third-party processors' : '3. Proveedores tecnológicos'}
              </h2>
              <p className="mb-0">
                {isEn
                  ? 'Payments are processed by Mercado Pago S.R.L. and transactional emails are delivered via Brevo SMTP. We do not sell your data or run third-party advertising trackers.'
                  : 'Los pagos son procesados exclusivamente por Mercado Pago S.R.L. y los correos transaccionales se envían mediante Brevo. No comercializamos tus datos ni utilizamos rastreadores publicitarios de terceros.'}
              </p>
            </section>
            <section>
              <h2 className="h5">
                {isEn
                  ? '4. Access, rectification & deletion rights'
                  : '4. Derechos de acceso, rectificación y supresión'}
              </h2>
              <p className="mb-0">
                {isEn
                  ? `You may exercise your rights under Law 25.326 by writing to ${email}. The Agency for Access to Public Information (AAIP) is the enforcement authority for Law 25.326.`
                  : `Podés ejercer tus derechos de acceso, rectificación o supresión escribiendo a ${email}. La Agencia de Acceso a la Información Pública (AAIP), en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos.`}
              </p>
            </section>
          </div>
        )}

        {type === 'cookies' && (
          <div className="d-flex flex-column gap-3">
            <section>
              <h2 className="h5">
                {isEn ? '1. Technical storage only' : '1. Solo almacenamiento técnico necesario'}
              </h2>
              <p className="mb-0">
                {isEn
                  ? `${tradeName} does not use advertising, behavioral profiling or third-party analytics cookies. We strictly use technical browser storage required for the storefront to work:`
                  : `${tradeName} no utiliza cookies publicitarias, de perfilado ni analíticas de terceros. Únicamente utilizamos almacenamiento técnico indispensable para el funcionamiento de la tienda:`}
              </p>
            </section>
            <ul className="mb-0 d-flex flex-column gap-2">
              <li>
                <strong>
                  {isEn ? 'Shopping cart (localStorage):' : 'Carrito de compras (localStorage):'}
                </strong>{' '}
                {isEn
                  ? 'Preserves selected tires and quantities in your browser until checkout.'
                  : 'Mantiene los cauchos y cantidades elegidos en tu navegador hasta completar la compra.'}
              </li>
              <li>
                <strong>
                  {isEn
                    ? 'Theme & language preferences (localStorage):'
                    : 'Preferencia de tema e idioma (localStorage):'}
                </strong>{' '}
                {isEn
                  ? 'Remembers light/dark mode and ES/EN language selection.'
                  : 'Recuerda tu elección de modo claro/oscuro e idioma Español/Inglés.'}
              </li>
              <li>
                <strong>
                  {isEn
                    ? 'Cookie notice acknowledgement (localStorage):'
                    : 'Confirmación de aviso de cookies (localStorage):'}
                </strong>{' '}
                {isEn
                  ? 'Remembers that you dismissed the informational notice.'
                  : 'Evita volver a mostrarte el aviso informativo una vez cerrado.'}
              </li>
              <li>
                <strong>
                  {isEn
                    ? 'Admin session cookie (httpOnly):'
                    : 'Cookie de sesión administrativa (httpOnly):'}
                </strong>{' '}
                {isEn
                  ? 'Used exclusively for authenticated store operators in the admin panel.'
                  : 'Utilizada exclusivamente para operadores autenticados del panel administrativo.'}
              </li>
            </ul>
          </div>
        )}
      </article>
    </div>
  );
}
