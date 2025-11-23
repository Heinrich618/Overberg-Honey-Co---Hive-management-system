import React from 'react';

export const BeeLoader = () => {
    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            minHeight: '200px',
            width: '100%'
        }}>
            <div className="bee-animation">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#F59E0B' }}>
                    {/* Body */}
                    <path d="M12 18c-3.3 0-6-2.7-6-6s2.7-6 6-6 6 2.7 6 6-2.7 6-6 6z" fill="#FEF3C7" />
                    <path d="M12 18c-3.3 0-6-2.7-6-6s2.7-6 6-6 6 2.7 6 6-2.7 6-6 6z" />
                    {/* Stripes */}
                    <path d="M7 10h10" />
                    <path d="M7 14h10" />
                    {/* Wings */}
                    <path d="M17 7c2.5-2.5 5-1 5 2s-2.5 4.5-5 2" fill="white" fillOpacity="0.5" />
                    <path d="M7 7C4.5 4.5 2 6 2 9s2.5 4.5 5 2" fill="white" fillOpacity="0.5" />
                    {/* Stinger */}
                    <path d="M12 18v3" />
                    {/* Antennae */}
                    <path d="M10 6L8 3" />
                    <path d="M14 6l2-3" />
                </svg>
            </div>
            <p style={{ marginTop: '1rem', color: '#B45309', fontWeight: '500', fontSize: '1.1rem' }}>Buzzing...</p>
            <style>{`
                .bee-animation {
                    animation: bounce 2s ease-in-out infinite;
                }
                @keyframes bounce {
                    0%, 100% { transform: translateY(0) rotate(0deg); }
                    25% { transform: translateY(-10px) rotate(-5deg); }
                    75% { transform: translateY(-5px) rotate(5deg); }
                }
            `}</style>
        </div>
    );
};
