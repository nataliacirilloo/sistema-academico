import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useApiQuery } from '../../hooks/useApiQuery';
import { PLANTILLA_EXCEL_URL } from '../../services/api';
import { NOMBRE_SITIO } from '../../constants/sitio';
import './Site.css';

const SiteFooter = () => {
    const planes = useApiQuery('/planes-base');

    return (
        <footer className="site-footer">
            <div className="site-footer__inner">
                <div className="site-footer__about">
                    <span className="brand">
                        <span className="brand__mark"><GraduationCap size={18} aria-hidden="true" /></span>
                        {NOMBRE_SITIO}
                    </span>
                    <p>Seguimiento de materias, correlativas y promedios para estudiantes universitarios.</p>
                </div>

                <nav className="site-footer__col" aria-label="Planes de estudio">
                    <p className="eyebrow">Planes de estudio</p>
                    <ul>
                        {(planes.data ?? []).map((plan) => (
                            <li key={plan.slug}>
                                <Link to={`/planes/${plan.slug}`}>{plan.nombre} ({plan.sigla})</Link>
                            </li>
                        ))}
                        <li><a href={PLANTILLA_EXCEL_URL}>Plantilla Excel para otra carrera</a></li>
                    </ul>
                </nav>

                <nav className="site-footer__col" aria-label="Sitio">
                    <p className="eyebrow">Sitio</p>
                    <ul>
                        <li><Link to="/demo">Probar sin registrarse</Link></li>
                        <li><Link to="/privacidad">Política de privacidad</Link></li>
                        <li><Link to="/terminos">Términos de uso</Link></li>
                    </ul>
                </nav>
            </div>
            <p className="site-footer__legal">
                © {new Date().getFullYear()} {NOMBRE_SITIO}. Los planes publicados se basan en la información
                oficial de cada universidad; ante cualquier diferencia, vale la de tu facultad.
            </p>
        </footer>
    );
};

export default SiteFooter;
