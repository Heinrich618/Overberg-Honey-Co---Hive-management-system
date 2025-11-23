import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { getOnlineStatus, getPendingCount, manualSync } from '../db/services';
import { Button } from './Button';

export const OfflineIndicator = () => {
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [pendingCount, setPendingCount] = useState(0);
    const [syncing, setSyncing] = useState(false);

    useEffect(() => {
        const updateStatus = () => {
            setIsOnline(getOnlineStatus());
            updatePendingCount();
        };

        const updatePendingCount = async () => {
            const count = await getPendingCount();
            setPendingCount(count);
        };

        // Initial check
        updateStatus();

        // Listen for online/offline events
        window.addEventListener('online', updateStatus);
        window.addEventListener('offline', updateStatus);

        // Poll for pending count updates
        const interval = setInterval(updatePendingCount, 5000);

        return () => {
            window.removeEventListener('online', updateStatus);
            window.removeEventListener('offline', updateStatus);
            clearInterval(interval);
        };
    }, []);

    const handleManualSync = async () => {
        setSyncing(true);
        try {
            await manualSync();
            const count = await getPendingCount();
            setPendingCount(count);
        } finally {
            setSyncing(false);
        }
    };

    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* Online/Offline Status Dot */}
            <div
                style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: isOnline ? '#22c55e' : '#ef4444',
                    boxShadow: `0 0 0 2px ${isOnline ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`,
                    cursor: 'help'
                }}
                title={isOnline ? 'Online' : 'Offline'}
            />

            {/* Pending Sync Count */}
            {pendingCount > 0 && (
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.25rem 0.5rem',
                    borderRadius: '0.375rem',
                    backgroundColor: 'rgba(251, 191, 36, 0.1)',
                    color: '#d97706',
                    fontSize: '0.75rem',
                    fontWeight: '600'
                }}>
                    <span>{pendingCount} pending</span>
                    {isOnline && (
                        <button
                            onClick={handleManualSync}
                            disabled={syncing}
                            style={{
                                background: 'none',
                                border: 'none',
                                cursor: syncing ? 'not-allowed' : 'pointer',
                                padding: 0,
                                display: 'flex',
                                alignItems: 'center',
                                color: 'inherit'
                            }}
                            title="Sync now"
                        >
                            <RefreshCw size={12} className={syncing ? 'spinning' : ''} />
                        </button>
                    )}
                </div>
            )}

            <style>{`
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .spinning {
                    animation: spin 1s linear infinite;
                }
            `}</style>
        </div>
    );
};
