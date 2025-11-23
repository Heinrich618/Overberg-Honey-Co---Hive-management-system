import React from 'react';

export const Input = ({
    label,
    id,
    className = '',
    error,
    ...props
}) => {
    return (
        <div className={`input-group ${className}`}>
            {label && <label htmlFor={id} className="label">{label}</label>}
            <input
                id={id}
                className="input"
                {...props}
            />
            {error && <span style={{ color: 'var(--color-danger)', fontSize: '0.875rem' }}>{error}</span>}
        </div>
    );
};

export const Select = ({
    label,
    id,
    options = [],
    className = '',
    ...props
}) => {
    return (
        <div className={`input-group ${className}`}>
            {label && <label htmlFor={id} className="label">{label}</label>}
            <select id={id} className="select" {...props}>
                <option value="">Select an option</option>
                {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>
        </div>
    );
};
