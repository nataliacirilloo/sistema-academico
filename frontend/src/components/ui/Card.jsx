const Card = ({ as = 'section', title, subtitle, actions, children, className = '', ...rest }) => {
    const Tag = as;
    return (
        <Tag className={`card ${className}`.trim()} {...rest}>
            {(title || actions) && (
                <header className="card__header">
                    <div>
                        {title && <h2>{title}</h2>}
                        {subtitle && <p className="card__subtitle">{subtitle}</p>}
                    </div>
                    {actions}
                </header>
            )}
            {children}
        </Tag>
    );
};

export default Card;
