import { Link } from 'react-router-dom';
import { NOMBRE_SITIO } from '../../constants/sitio';
import './Site.css';

const SiteFooter = () => (
    <footer className="site-footer">
        <div className="site-footer__inner">
            <span className="num">{NOMBRE_SITIO} · {new Date().getFullYear()}</span>
            <nav className="site-footer__links" aria-label="Legales">
                <Link to="/privacidad">Privacidad</Link>
                <Link to="/terminos">Términos</Link>
            </nav>
        </div>
    </footer>
);

export default SiteFooter;
