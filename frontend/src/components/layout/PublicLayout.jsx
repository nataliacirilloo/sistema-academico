import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';

const PublicLayout = ({ children, className = '' }) => (
    <>
        <SiteHeader />
        <main className={`page ${className}`.trim()}>{children}</main>
        <SiteFooter />
    </>
);

export default PublicLayout;
