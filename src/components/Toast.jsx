import React, { useEffect } from 'react';
import { X, CheckCircle, AlertTriangle, Info, AlertCircle } from 'lucide-react';

export const Toast = ({ id, message, type = 'info', duration = 3000, onClose }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose(id);
        }, duration);

        return () => clearTimeout(timer);
    }, [id, duration, onClose]);

    const getIcon = () => {
        switch (type) {
            case 'success': return <CheckCircle size={20} />;
            case 'error': return <AlertCircle size={20} />;
            case 'warning': return <AlertTriangle size={20} />;
            default: return <Info size={20} />;
        }
    };

    const getStyles = () => {
        const base = {
            display: 'flex',
            alignItems: 'center',
            padding: '1rem',
            borderRadius: '0.5rem',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            marginBottom: '0.5rem',
            minWidth: '300px',
            maxWidth: '400px',
            animation: 'slideIn 0.3s ease-out',
            color: 'white',
            position: 'relative',
            overflow: 'hidden'
        };

        switch (type) {
            case 'success': return { ...base, backgroundColor: 'var(--color-success, #10B981)' };
            case 'error': return { ...base, backgroundColor: 'var(--color-danger, #EF4444)' };
            case 'warning': return { ...base, backgroundColor: '#F59E0B' };
            default: return { ...base, backgroundColor: 'var(--color-primary, #3B82F6)' };
        }
    };

    return (
        <div style={getStyles()}>
            <div style={{ marginRight: '0.75rem', display: 'flex', alignItems: 'center' }}>
                {getIcon()}
            </div>
            <div style={{ flex: 1, fontSize: '0.875rem', fontWeight: '500' }}>
                {message}
            </div>
            <button
                onClick={() => onClose(id)}
                style={{
                    background: 'none',
                    border: 'none',
                    color: 'white',
                    cursor: 'pointer',
                    padding: '0.25rem',
                    marginLeft: '0.5rem',
                    opacity: 0.8
                }}
            >
                <X size={16} />
            </button>
            <style>{`
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `}</style>
        </div>
    );
};
