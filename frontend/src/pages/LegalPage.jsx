import { Link } from 'react-router-dom';
import PublicLayout from '../components/layout/PublicLayout';
import { usePageMeta } from '../hooks/usePageMeta';
import { EMAIL_CONTACTO, NOMBRE_SITIO } from '../constants/sitio';
import './PublicPages.css';

const ACTUALIZACION = '11 de diciembre de 2026';

const Contacto = () => (EMAIL_CONTACTO
    ? <>escribiendo a <a href={`mailto:${EMAIL_CONTACTO}`}>{EMAIL_CONTACTO}</a></>
    : 'por los canales de contacto publicados en el sitio');

const LegalLayout = ({ titulo, descripcion, children }) => {
    usePageMeta(titulo, descripcion);
    return (
        <PublicLayout className="legal">
            <article className="card legal__documento">
                <header className="legal__header">
                    <p className="eyebrow">Legal</p>
                    <h1>{titulo}</h1>
                    <p className="text-muted">Última actualización: {ACTUALIZACION}</p>
                </header>
                {children}
            </article>
        </PublicLayout>
    );
};

export const PrivacidadPage = () => (
    <LegalLayout
        titulo="Política de privacidad"
        descripcion={`Qué datos guarda ${NOMBRE_SITIO}, para qué se usan y cómo ejercer tus derechos.`}
    >
        <section>
            <h2>Qué datos guardamos</h2>
            <ul>
                <li>Al crear una cuenta: nombre, apellido, email y contraseña. La contraseña se guarda cifrada con un algoritmo de hash y nadie puede leerla.</li>
                <li>Si ingresás con Google: tu nombre, apellido, email y el identificador de tu cuenta de Google. No recibimos tu contraseña de Google.</li>
                <li>Tu información académica: las carreras y planes que cargás, el estado de cada materia y tus notas.</li>
            </ul>
        </section>
        <section>
            <h2>Para qué los usamos</h2>
            <p>
                Usamos tus datos únicamente para que puedas iniciar sesión y seguir tu avance académico: calcular
                correlativas, porcentajes y promedios. No vendemos ni cedemos tu información personal a terceros.
            </p>
        </section>
        <section>
            <h2>Almacenamiento local y cookies</h2>
            <p>
                El sitio guarda en tu navegador el token de sesión.
                Podés borrarlos en cualquier momento cerrando sesión o limpiando los datos del sitio en tu navegador.
            </p>
        </section>
        <section>
            <h2>Búsqueda de planes con IA</h2>
            <p>
                Si usás el buscador con IA, el nombre de la universidad y de la carrera, o el PDF del plan que subas, se
                envían a la API de Gemini de Google para encontrar y leer el plan de estudios. No se envían tu nombre, tu
                email ni tus notas. Subí solo el plan público de tu carrera, nunca documentos con datos personales. Google
                trata esa información según{' '}
                <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer">
                    sus términos de la API de Gemini
                </a>
                . El plan que se obtiene queda disponible para otros estudiantes en el catálogo, sin datos de quién lo buscó.
            </p>
        </section>
        <section>
            <h2>Publicidad</h2>
            <p>
                Algunas páginas pueden mostrar anuncios de terceros, como Google AdSense, o de auspiciantes locales.
                Estos proveedores pueden usar cookies para mostrar anuncios según tus visitas a este y otros sitios.
                Podés conocer cómo usa Google esos datos en{' '}
                <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">
                    sus políticas de publicidad
                </a>{' '}
                y desactivar la publicidad personalizada desde la{' '}
                <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">configuración de anuncios</a>.
                Tus notas y tu progreso académico nunca se comparten con anunciantes.
            </p>
        </section>
        <section>
            <h2>Tus derechos</h2>
            <p>
                Según la Ley 25.326 de Protección de Datos Personales podés pedir acceso, rectificación o supresión de
                tus datos <Contacto />. La Agencia de Acceso a la Información Pública, órgano de control de esa ley,
                atiende las denuncias por incumplimientos.
            </p>
        </section>
        <section>
            <h2>Cambios</h2>
            <p>Si modificamos esta política, publicaremos la nueva versión en esta misma página con su fecha de actualización.</p>
        </section>
    </LegalLayout>
);

export const TerminosPage = () => (
    <LegalLayout
        titulo="Términos de uso"
        descripcion={`Condiciones para usar ${NOMBRE_SITIO} y sus planes de estudio precargados.`}
    >
        <section>
            <h2>El servicio</h2>
            <p>
                {NOMBRE_SITIO} es una herramienta gratuita para organizar tu avance universitario. No es un sistema
                oficial de ninguna universidad y no reemplaza la información de tu facultad.
            </p>
        </section>
        <section>
            <h2>Planes de estudio</h2>
            <p>
                Los planes verificados se basan en la información pública de cada universidad e indican su fuente. Los
                generados con IA se obtienen de forma automática, se marcan como tales y pueden tener errores. En todos los
                casos puede haber diferencias con el plan vigente para tu cohorte: ante cualquier duda, vale lo que indique
                tu facultad. Las correlativas, promedios y porcentajes que calcula el sitio son orientativos.
            </p>
        </section>
        <section>
            <h2>Tu cuenta</h2>
            <ul>
                <li>Sos responsable de mantener la confidencialidad de tu contraseña y de la exactitud de los datos que cargás.</li>
                <li>No está permitido usar el sitio para actividades ilegales, para intentar acceder a cuentas ajenas ni para sobrecargar el servicio.</li>
                <li>Podemos suspender cuentas que incumplan estos términos.</li>
            </ul>
        </section>
        <section>
            <h2>Disponibilidad</h2>
            <p>
                Hacemos lo posible para que el servicio funcione sin interrupciones, pero no garantizamos su
                disponibilidad permanente. Te recomendamos conservar tu propio registro de notas oficiales.
            </p>
        </section>
        <section>
            <h2>Privacidad y contacto</h2>
            <p>
                El tratamiento de tus datos se describe en la <Link to="/privacidad">Política de privacidad</Link>.
                Para consultas sobre estos términos podés comunicarte <Contacto />. Estos términos se rigen por las leyes
                de la República Argentina.
            </p>
        </section>
    </LegalLayout>
);
