import { useId } from 'react';

const Select = ({ label, id, className = '', children, ...rest }) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;

    return (
        <div className={`field ${className}`.trim()}>
            {label && <label className="field__label" htmlFor={selectId}>{label}</label>}
            <select id={selectId} className="control" {...rest}>
                {children}
            </select>
        </div>
    );
};

export default Select;
