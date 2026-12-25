import type { Metadata } from "next";
import { SheetPage } from "@/components/sheet-page";
import styles from "./privacidad.module.css";

export const metadata: Metadata = {
  title: "Privacidad · Rumbo",
  description: "Qué datos guarda Rumbo, para qué los usa y cómo pedir que se borren.",
};

/** Dónde escribir para preguntar por los datos o pedir que se borren. */
const CONTACT_EMAIL = "rumbocapitales@gmail.com";

/**
 * Política de privacidad. Google la exige para publicar el login. Si cambia lo
 * que se guarda (migraciones, auth/, progress/), hay que actualizarla.
 */
export default function PrivacyPage() {
  return (
    <SheetPage
      title="Política de privacidad"
      lead="Última actualización: 23 de diciembre de 2026"
    >
      <article className={styles.text}>
        <p>
          Rumbo es un juego web gratuito para aprender las capitales y las banderas del mundo. Puedes jugar sin
          cuenta. Si entras con Google, guardamos lo necesario para recordar tu avance.
        </p>

        <h2>Si juegas sin cuenta</h2>
        <p>No guardamos tu nombre, tu correo ni tus respuestas.</p>

        <h2>Si entras con Google</h2>
        <p>Guardamos:</p>
        <ul>
          <li>
            <strong>Tu cuenta:</strong> nombre, correo, la dirección de tu foto de perfil y el
            identificador que Google le da a tu cuenta. Sirven para reconocerte y mostrar tu nombre y
            tu foto.
          </li>
          <li>
            <strong>Tu sesión:</strong> un código que la identifica, guardado de forma que nadie pueda leerlo, y su fecha de vencimiento, para que no
            tengas que entrar cada vez. Dura 30 días.
          </li>
          <li>
            <strong>Tu avance:</strong> qué países respondiste, si acertaste, cuándo, y tu nivel en
            la capital y en la bandera de cada uno. Sirve para elegir qué repasar.
          </li>
        </ul>
        <p>
          No recibimos tu contraseña de Google ni accedemos a tu correo, tus contactos o tus archivos.
        </p>

        <h2>Cookies</h2>
        <p>
          Usamos solo dos, y ninguna es de publicidad ni de seguimiento: una mantiene tu sesión
          abierta y la otra protege el inicio de sesión durante 10 minutos.
        </p>

        <h2>Con quién se comparten</h2>
        <p>
          No vendemos tus datos ni los usamos para publicidad, y otros jugadores no los ven. Para
          funcionar, Rumbo usa estos servicios:
        </p>
        <ul>
          <li>
            <strong>Google</strong>, para iniciar sesión. Tu foto de perfil se carga desde sus
            servidores. (<a href="https://policies.google.com/privacy?hl=es">Privacidad de Google</a>)
          </li>
          <li>
            <strong>Neon</strong>, donde está la base de datos, en Estados Unidos. (
            <a href="https://www.databricks.com/legal/privacynotice">Privacidad de Neon y Databricks</a>)
          </li>
          <li>
            <strong>Vercel</strong>, donde está alojada la web. Como todo alojamiento, puede registrar
            datos técnicos de cada visita, como la dirección IP. (
            <a href="https://vercel.com/legal/privacy-policy">Privacidad de Vercel</a>)
          </li>
        </ul>

        <h2>Cuánto tiempo se guardan y cómo borrarlos</h2>
        <p>
          Guardamos tu cuenta y tu avance hasta que pidas borrarlos. Para pedirlo, o para preguntar
          qué tenemos sobre ti, escribe a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Al borrar tu
          cuenta se eliminan también tus sesiones y todo tu avance.
        </p>
        <p>
          También puedes quitarle el acceso a Rumbo desde{" "}
          <a href="https://myaccount.google.com/connections">tu cuenta de Google</a>. Eso impide usar
          ese permiso, pero no borra lo que ya está guardado aquí.
        </p>

        <h2>Cambios</h2>
        <p>Si cambiamos qué datos guardamos o para qué, actualizaremos esta página y su fecha.</p>
      </article>
    </SheetPage>
  );
}
