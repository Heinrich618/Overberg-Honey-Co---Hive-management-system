import React, { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, LayoutDashboard, Map, Users, ClipboardList, Hexagon, Bug, BookOpen, X } from 'lucide-react';
import { ROLES } from '../db/schema';
import { OfflineIndicator } from './OfflineIndicator';

export const Layout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [showBugModal, setShowBugModal] = useState(false);
    const [bugReport, setBugReport] = useState({
        whatTrying: '',
        whatHappened: '',
        step1: '',
        step2: '',
        step3: '',
        additionalNotes: '',
        expectedBehavior: ''
    });

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleBugSubmit = () => {
        const report = {
            timestamp: new Date().toISOString(),
            user: {
                name: user.name || user.username,
                username: user.username,
                role: user.role
            },
            browser: {
                userAgent: navigator.userAgent,
                platform: navigator.platform,
                language: navigator.language,
                screenResolution: `${window.screen.width}x${window.screen.height}`,
                viewport: `${window.innerWidth}x${window.innerHeight}`
            },
            page: {
                url: window.location.href,
                path: location.pathname
            },
            report: {
                whatUserWasTrying: bugReport.whatTrying,
                whatHappenedInstead: bugReport.whatHappened,
                expectedBehavior: bugReport.expectedBehavior,
                stepsToReproduce: [
                    bugReport.step1,
                    bugReport.step2,
                    bugReport.step3
                ].filter(s => s.trim()),
                additionalNotes: bugReport.additionalNotes
            },
            systemInfo: {
                online: navigator.onLine,
                cookiesEnabled: navigator.cookieEnabled,
                localStorage: typeof (Storage) !== "undefined"
            }
        };

        console.log('═══════════════════════════════════════════════════════');
        console.log('🐛 BUG REPORT SUBMITTED');
        console.log('═══════════════════════════════════════════════════════');
        console.log(JSON.stringify(report, null, 2));
        console.log('═══════════════════════════════════════════════════════');
        console.log('📋 COPY THE ABOVE JSON AND SEND TO DEVELOPER');
        console.log('═══════════════════════════════════════════════════════');

        alert('✅ Bug report logged!\n\nTo view:\n1. Right-click on page → Inspect\n2. Click "Console" tab\n3. Scroll up to see the bug report\n4. Copy the JSON text and send to developer');

        setShowBugModal(false);
        setBugReport({
            whatTrying: '',
            whatHappened: '',
            step1: '',
            step2: '',
            step3: '',
            additionalNotes: '',
            expectedBehavior: ''
        });
    };

    if (!user) return <Outlet />;

    const isActive = (path) => location.pathname === path;

    const NavItem = ({ to, icon: Icon, label }) => (
        <Link
            to={to}
            className={`nav-item ${isActive(to) ? 'active' : ''}`}
        >
            <Icon size={20} />
            {label}
        </Link>
    );

    return (
        <div className="app-layout">
            <aside className="sidebar">
                <div className="sidebar-header">
                    <div className="brand-icon">
                        <Hexagon fill="currentColor" />
                    </div>
                    <h1 className="brand-text">Overberg Honey</h1>
                </div>

                <nav className="nav-menu">
                    {user.role === ROLES.ADMIN && (
                        <>
                            <NavItem to="/admin" icon={LayoutDashboard} label="Dashboard" />
                            <NavItem to="/admin/areas" icon={Map} label="Areas & Farms" />
                            <NavItem to="/admin/employees" icon={Users} label="Employees" />
                            <NavItem to="/admin/territory-map" icon={Map} label="Territory Map" />
                        </>
                    )}
                    {user.role === ROLES.EMPLOYEE && (
                        <>
                            <NavItem to="/employee" icon={ClipboardList} label="Capture Data" />
                        </>
                    )}
                </nav>

                <div style={{ marginTop: 'auto', padding: '0 1rem' }}>
                    <button
                        onClick={() => window.open('/user-guide', '_blank')}
                        className="logout-btn"
                        style={{ marginBottom: '0.5rem', backgroundColor: '#3B82F6', borderColor: '#3B82F6' }}
                    >
                        <BookOpen size={20} />
                        User Guide
                    </button>

                    <button
                        onClick={() => setShowBugModal(true)}
                        className="logout-btn"
                        style={{ marginBottom: '0.5rem', backgroundColor: '#F59E0B', borderColor: '#F59E0B' }}
                    >
                        <Bug size={20} />
                        Report Bug
                    </button>

                    <button onClick={handleLogout} className="logout-btn">
                        <LogOut size={20} />
                        Logout
                    </button>
                </div>
            </aside>

            <main className="main-content">
                <div className="top-bar">
                    <OfflineIndicator />
                </div>

                <div className="page-content">
                    <Outlet />
                </div>
            </main>

            {showBugModal && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999
                }}>
                    <div style={{
                        backgroundColor: 'white',
                        borderRadius: '12px',
                        padding: '2rem',
                        maxWidth: '600px',
                        width: '90%',
                        maxHeight: '90vh',
                        overflow: 'auto',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1F2937', margin: 0 }}>
                                🐛 Report a Bug
                            </h2>
                            <button
                                onClick={() => setShowBugModal(false)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280' }}
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div style={{ display: 'grid', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                                    What were you trying to do? *
                                </label>
                                <input
                                    type="text"
                                    value={bugReport.whatTrying}
                                    onChange={(e) => setBugReport({ ...bugReport, whatTrying: e.target.value })}
                                    placeholder="e.g., Filter dashboard by farm"
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        border: '1px solid #D1D5DB',
                                        borderRadius: '6px',
                                        fontSize: '0.875rem'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                                    What happened instead? *
                                </label>
                                <textarea
                                    value={bugReport.whatHappened}
                                    onChange={(e) => setBugReport({ ...bugReport, whatHappened: e.target.value })}
                                    placeholder="e.g., Page went blank, button didn't work, data didn't save"
                                    rows={3}
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        border: '1px solid #D1D5DB',
                                        borderRadius: '6px',
                                        fontSize: '0.875rem',
                                        resize: 'vertical'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                                    What did you expect to happen?
                                </label>
                                <input
                                    type="text"
                                    value={bugReport.expectedBehavior}
                                    onChange={(e) => setBugReport({ ...bugReport, expectedBehavior: e.target.value })}
                                    placeholder="e.g., Dashboard should show only selected farm's data"
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        border: '1px solid #D1D5DB',
                                        borderRadius: '6px',
                                        fontSize: '0.875rem'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                                    Steps to reproduce (in order):
                                </label>
                                <input
                                    type="text"
                                    value={bugReport.step1}
                                    onChange={(e) => setBugReport({ ...bugReport, step1: e.target.value })}
                                    placeholder="Step 1: e.g., Clicked on Dashboard"
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        border: '1px solid #D1D5DB',
                                        borderRadius: '6px',
                                        fontSize: '0.875rem',
                                        marginBottom: '0.5rem'
                                    }}
                                />
                                <input
                                    type="text"
                                    value={bugReport.step2}
                                    onChange={(e) => setBugReport({ ...bugReport, step2: e.target.value })}
                                    placeholder="Step 2: e.g., Selected 'Western Cape' from area filter"
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        border: '1px solid #D1D5DB',
                                        borderRadius: '6px',
                                        fontSize: '0.875rem',
                                        marginBottom: '0.5rem'
                                    }}
                                />
                                <input
                                    type="text"
                                    value={bugReport.step3}
                                    onChange={(e) => setBugReport({ ...bugReport, step3: e.target.value })}
                                    placeholder="Step 3: e.g., Clicked on a specific farm"
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        border: '1px solid #D1D5DB',
                                        borderRadius: '6px',
                                        fontSize: '0.875rem'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                                    Additional notes (error messages, screenshots description, etc.):
                                </label>
                                <textarea
                                    value={bugReport.additionalNotes}
                                    onChange={(e) => setBugReport({ ...bugReport, additionalNotes: e.target.value })}
                                    placeholder="Any other details that might help..."
                                    rows={3}
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        border: '1px solid #D1D5DB',
                                        borderRadius: '6px',
                                        fontSize: '0.875rem',
                                        resize: 'vertical'
                                    }}
                                />
                            </div>

                            <div style={{
                                backgroundColor: '#EEF2FF',
                                padding: '1rem',
                                borderRadius: '6px',
                                fontSize: '0.875rem',
                                color: '#4F46E5'
                            }}>
                                <strong>Note:</strong> This will log detailed technical information to the browser console including your browser details, page URL, and system info to help with debugging.
                            </div>

                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button
                                    onClick={handleBugSubmit}
                                    disabled={!bugReport.whatTrying || !bugReport.whatHappened}
                                    style={{
                                        flex: 1,
                                        padding: '0.75rem',
                                        backgroundColor: bugReport.whatTrying && bugReport.whatHappened ? '#F59E0B' : '#D1D5DB',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '6px',
                                        fontWeight: '600',
                                        cursor: bugReport.whatTrying && bugReport.whatHappened ? 'pointer' : 'not-allowed',
                                        fontSize: '0.875rem'
                                    }}
                                >
                                    Submit Bug Report
                                </button>
                                <button
                                    onClick={() => setShowBugModal(false)}
                                    style={{
                                        flex: 1,
                                        padding: '0.75rem',
                                        backgroundColor: 'white',
                                        color: '#6B7280',
                                        border: '1px solid #D1D5DB',
                                        borderRadius: '6px',
                                        fontWeight: '600',
                                        cursor: 'pointer',
                                        fontSize: '0.875rem'
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
