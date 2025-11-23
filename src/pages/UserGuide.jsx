import React from 'react';

export const UserGuide = () => {
    return (
        <div style={{
            maxWidth: '900px',
            margin: '0 auto',
            padding: '2rem',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            lineHeight: '1.6'
        }}>
            <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: '#1F2937' }}>
                Overberg Honey Co - User Guide
            </h1>

            <div style={{
                backgroundColor: '#EEF2FF',
                padding: '1.5rem',
                borderRadius: '8px',
                marginBottom: '2rem',
                borderLeft: '4px solid #6366F1'
            }}>
                <h2 style={{ marginTop: 0, color: '#4F46E5' }}>Quick Start</h2>
                <p>This system helps you manage your beekeeping operation by tracking hive locations, recording inspections, monitoring honey production, and viewing reports.</p>
            </div>

            <h2 style={{ color: '#1F2937', borderBottom: '2px solid #E5E7EB', paddingBottom: '0.5rem' }}>
                Admin Features
            </h2>

            <h3 style={{ color: '#4F46E5' }}>📊 Dashboard</h3>
            <p>View key metrics, charts, and recent activity. Use filters to focus on specific areas, farms, or years.</p>

            <h3 style={{ color: '#4F46E5' }}>🗺️ Areas & Farms</h3>
            <p>Set up your territory structure:</p>
            <ul>
                <li><strong>Areas:</strong> Large regions (e.g., "Western Cape")</li>
                <li><strong>Farms:</strong> Specific properties within an area</li>
                <li><strong>Sites:</strong> Actual hive locations on a farm</li>
            </ul>

            <h3 style={{ color: '#4F46E5' }}>👥 Employees</h3>
            <p>Add users and assign roles:</p>
            <ul>
                <li><strong>Employee:</strong> Can record inspections in the field</li>
                <li><strong>Admin:</strong> Full access to all features and reports</li>
            </ul>

            <h3 style={{ color: '#4F46E5' }}>📥 Export Data</h3>
            <p>Download all inspection records as a spreadsheet for analysis or backup.</p>

            <h2 style={{ color: '#1F2937', borderBottom: '2px solid #E5E7EB', paddingBottom: '0.5rem', marginTop: '2rem' }}>
                Employee Features
            </h2>

            <h3 style={{ color: '#4F46E5' }}>📝 Record Inspections</h3>
            <p>Simple form to capture:</p>
            <ul>
                <li>Location (Area → Farm → Site)</li>
                <li>Hive counts and status</li>
                <li>Harvest data (supers collected)</li>
                <li>Equipment inventory</li>
                <li>Photos and notes</li>
            </ul>

            <div style={{
                backgroundColor: '#FEF3C7',
                padding: '1.5rem',
                borderRadius: '8px',
                marginTop: '2rem',
                borderLeft: '4px solid #F59E0B'
            }}>
                <h3 style={{ marginTop: 0, color: '#92400E' }}>⚠️ Important Notes</h3>
                <ul style={{ marginBottom: 0 }}>
                    <li><strong>Offline Mode:</strong> Works without internet - data syncs automatically when connection returns</li>
                    <li><strong>Alerts:</strong> Red warnings mean sites are over capacity - action needed!</li>
                    <li><strong>Backups:</strong> Export your data regularly as a safety measure</li>
                </ul>
            </div>

            <h2 style={{ color: '#1F2937', borderBottom: '2px solid #E5E7EB', paddingBottom: '0.5rem', marginTop: '2rem' }}>
                Need Help?
            </h2>

            <p>Use the <strong style={{ color: '#F59E0B' }}>Report Bug</strong> button in the sidebar to send us details about any issues you encounter.</p>

            <p style={{ color: '#6B7280', fontSize: '0.875rem', marginTop: '3rem', paddingTop: '2rem', borderTop: '1px solid #E5E7EB' }}>
                <strong>Contact:</strong> info@letbee.co.za<br />
                <strong>Version:</strong> 1.0 | November 2025
            </p>
        </div>
    );
};
