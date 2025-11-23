import { createContext, useContext, useState, useEffect } from 'react';
import { userService } from '../db/services';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check local storage for persisted session
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            setUser(JSON.parse(storedUser));
        }
        setLoading(false);
    }, []);

    const login = async (username, password) => {
        try {
            // Demo Mode Bypass
            // Demo Mode Bypass - DISABLED
            /*
            if (username === 'demo' && password === 'demo') {
                const demoUser = { id: 999, username: 'demo', name: 'Demo Admin', role: 'admin' };
                setUser(demoUser);
                localStorage.setItem('user', JSON.stringify(demoUser));
                localStorage.setItem('demoMode', 'true'); // Flag for data service
                return demoUser;
            }
            */

            const user = await userService.login(username, password);
            setUser(user);
            localStorage.setItem('user', JSON.stringify(user));
            localStorage.removeItem('demoMode');
            return user;
        } catch (error) {
            throw error;
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('user');
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
