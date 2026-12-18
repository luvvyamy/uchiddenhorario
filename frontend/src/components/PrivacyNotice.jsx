export function PrivacyNotice() {
  return (
    <section className="win98-window privacy-notice" aria-label="Aviso de privacidad">
      <div className="win98-window__titlebar">
        <span className="win98-window__title">🔒 PRIVACIDAD.TXT -- BLOC DE NOTAS</span>
        <span className="win98-window__controls" aria-hidden="true">
          <span className="win98-window__ctrl-btn">×</span>
        </span>
      </div>
      <div className="win98-window__body">
        <div className="privacy-notice__paper">
          <p>
            <strong>Versión corta:</strong> sin cuentas, sin cookies publicitarias y sin vender tus datos. Hay logs
            normales de servidor y unos contadores anónimos.
          </p>
          <details>
            <summary>Leer el pergamino completo</summary>
            <ul>
              <li>
                <strong>Logs del servidor:</strong> guardan tu IP, navegador, país aproximado, la hora, desde qué link
                llegaste y lo que pides a la página, incluidas tus búsquedas. Los uso para arreglar errores, frenar
                bots y sacar estadísticas del sitio.
              </li>
              <li>
                <strong>Contadores anónimos:</strong> cuántas veces al día pasa algo, como darle play a la música,
                buscar o agregar un ramo, y si la visita fue desde celular o computador. No guardan tu IP, ni quién
                eres, ni qué ramo buscaste. Si tu navegador tiene activado Do Not Track o Global Privacy Control, no
                te cuentan.
              </li>
              <li>
                <strong>Tu horario:</strong> vive solo en tu navegador (localStorage). Si borras los datos del sitio,
                desaparece.
              </li>
              <li>
                <strong>Terceros:</strong> el tráfico pasa por Cloudflare, las fuentes se cargan desde Google Fonts
                (ambos ven tu IP) y tus búsquedas se consultan en Banner UC desde este servidor, sin enviarle tu IP.
              </li>
            </ul>
            <p>Sitio hecho por fans, no oficial ni afiliado a la UC.</p>
          </details>
        </div>
      </div>
    </section>
  );
}
