import { useId } from 'react';

const Input = ({ label, hint, id, className = '', ...rest }) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;

    return (
        <div className={`field ${className}`.trim()}>
            {label && <label className="field__label" htmlFor={inputId}>{label}</label>}
            <input id={inputId} className="control" aria-describedby={hintId} {...rest} />
            {hint && <span id={hintId} className="field__hint">{hint}</span>}
        </div>
    );
};

export default Input;
