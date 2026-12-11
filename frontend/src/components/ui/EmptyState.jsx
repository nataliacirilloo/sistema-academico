const EmptyState = ({ icon: Icon, title, children, action }) => (
    <div className="empty-state">
        {Icon && (
            <span className="empty-state__icon">
                <Icon size={20} aria-hidden="true" />
            </span>
        )}
        <p className="empty-state__title">{title}</p>
        {children && <p>{children}</p>}
        {action}
    </div>
);

export default EmptyState;
