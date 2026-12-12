import { Link } from 'react-router-dom';
import { CalendarClock, Calculator, Unlock } from 'lucide-react';
import MarcaEska from '../ui/MarcaEska';
import ProgresoRadial from '../ui/ProgresoRadial';
import EstadoBadge from '../ui/EstadoBadge';
import { NOMBRE_SITIO } from '../../constants/sitio';
import { usePageMeta } from '../../hooks/usePageMeta';
import './AuthLayout.css';

// Ilustración del panel con datos de ejemplo
const MATERIAS = [
    { nombre: 'Base de Datos', estado: 'APROBADA' },
    { nombre: 'Sistemas Operativos', estado: 'CURSANDO' },
    { nombre: 'Ingeniería de Software', estado: 'BLOQUEADA' },
];

const FUNCIONES = [
    { icono: Unlock, texto: 'Correlativas', tono: 'menta' },
    { icono: Calculator, texto: 'Promedio', tono: 'lavanda' },
    { icono: CalendarClock, texto: 'Horarios', tono: 'celeste' },
];

const AuthLayout = ({ title, children, footer }) => {
    usePageMeta(title);

    return (
        <main className="auth-page">
            <div className="auth-shell">
                <aside className="auth-arte" aria-hidden="true">
                    <Link to="/" className="brand auth-arte__marca" tabIndex={-1}>
                        <MarcaEska />
                        {NOMBRE_SITIO}
                    </Link>
                    <div className="auth-arte__tarjeta">
                        <div className="auth-arte__avance">
                            <ProgresoRadial valor={62} tamano={88} grosor={8} />
                            <div className="auth-arte__resumen">
                                <strong>Mi carrera</strong>
                                <span className="num">32/51</span>
                            </div>
                        </div>
                        <ul className="auth-arte__materias">
                            {MATERIAS.map((m) => (
                                <li key={m.nombre}>
                                    <span>{m.nombre}</span>
                                    <EstadoBadge estado={m.estado} />
                                </li>
                            ))}
                        </ul>
                    </div>
                    <ul className="auth-arte__funciones">
                        {FUNCIONES.map(({ icono, texto, tono }) => {
                            const Icono = icono;
                            return (
                                <li key={texto} className={`auth-arte__funcion auth-arte__funcion--${tono}`}>
                                    <Icono size={16} />
                                    {texto}
                                </li>
                            );
                        })}
                    </ul>
                </aside>

                <div className="auth-panel">
                    <Link to="/" className="brand site-header__brand auth-panel__marca">
                        <MarcaEska />
                        {NOMBRE_SITIO}
                    </Link>
                    <h1 className="auth-panel__titulo">{title}</h1>
                    <div className="auth-card">{children}</div>
                    {footer && <p className="auth-footer">{footer}</p>}
                </div>
            </div>
        </main>
    );
};

export default AuthLayout;
