import { useState } from 'react';

export function PrivacyNotice() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="privacy-notice">
      <button
        type="button"
        className={`btn-90s btn-90s--sm ${isOpen ? 'btn-90s--pink btn-90s--pressed' : ''}`}
        aria-expanded={isOpen}
        aria-controls="privacidad-txt"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        🔒 {isOpen ? 'CERRAR' : 'LEER'} PRIVACY NOTICE
      </button>

      <section
        id="privacidad-txt"
        className="win98-window privacy-notice__window"
        aria-label="Privacy notice"
        hidden={!isOpen}
      >
        <div className="win98-window__titlebar">
          <span className="win98-window__title">🔒 PRIVACIDAD.TXT -- BLOC DE NOTAS</span>
        </div>
        <div className="win98-window__body">
          <div className="privacy-notice__paper">
            <p>
              <strong>Versión corta:</strong> sin cuentas, sin cookies publicitarias y sin vender tus datos. Hay logs
              normales de servidor, como en cualquier página, y unos contadores anónimos.
            </p>
            <ul>
              <li>
                <strong>Contadores anónimos:</strong> cuántas veces al día pasa algo, como darle play a la música,
                buscar o agregar un ramo, y si la visita fue desde celular o computador. Son puros números: no guardan
                quién eres ni qué ramo buscaste. Si tu navegador tiene activado Do Not Track o Global Privacy Control,
                no te cuentan.
              </li>
              <li>
                <strong>Tu horario:</strong> vive solo en tu navegador (localStorage). Si borras los datos del sitio,
                desaparece.
              </li>
              <li>
                <strong>Terceros:</strong> la página usa Cloudflare y Google Fonts, y tus búsquedas se consultan en
                Banner UC de forma anónima.
              </li>
            </ul>
            <p>Sitio hecho por fans, no oficial ni afiliado a la UC.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
