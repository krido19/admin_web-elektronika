import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [role, setRole] = useState(null);
    const [loading, setLoading] = useState(true);
    const [roleLoading, setRoleLoading] = useState(true); // New state for role specific loading

    useEffect(() => {
        let mounted = true;

        // Safety timeout: If loading takes > 8 seconds, force stop loading
        const safetyTimer = setTimeout(() => {
            if (mounted && (loading || roleLoading)) {
                console.warn("Safety timeout triggered.");
                setLoading(false);
                setRoleLoading(false);
            }
        }, 8000);

        // Listen for changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
            if (!mounted) return;

            if (session?.user) {
                setUser(session.user);
                // Only set loading false AFTER role is fetched
                await fetchRole(session.user.id);
            } else {
                setUser(null);
                setRole(null);
                setRoleLoading(false);
            }
            setLoading(false);
        });

        return () => {
            mounted = false;
            clearTimeout(safetyTimer);
            subscription.unsubscribe();
        };
    }, []);

    const fetchRole = async (userId) => {
        setRoleLoading(true);
        let retries = 3;

        for (let i = 0; i < retries; i++) {
            try {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', userId)
                    .single();

                if (data) {
                    setRole(data.role);
                    setRoleLoading(false);
                    return;
                }

                if (error) {
                    console.warn(`Role fetch attempt ${i + 1} failed:`, error.message);
                }

                // Wait before retry (500ms, 1000ms, 1500ms)
                await new Promise(r => setTimeout(r, 500 * (i + 1)));

            } catch (err) {
                console.error(`Role fetch error attempt ${i + 1}:`, err);
            }
        }

        // If all retries fail
        console.error("Failed to fetch role after retries. Defaulting to 'user'.");
        setRole('user');
        setRoleLoading(false);
    };

    const login = async (email, password) => {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });
        if (error) throw error;
        return data;
    };

    const signup = async (email, password, accessCode) => {
        // 1. Validate Access Code
        const { data: codeData, error: codeError } = await supabase
            .from('access_codes')
            .select('*')
            .eq('code', accessCode)
            .eq('is_used', false)
            .single();

        if (codeError || !codeData) {
            throw new Error('Invalid or used access code');
        }

        // 2. Sign up user
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email,
            password,
        });

        if (authError) throw authError;

        if (authData.user) {
            // 3. Mark code as used
            await supabase
                .from('access_codes')
                .update({ is_used: true, used_by: authData.user.id })
                .eq('code', accessCode);
        }

        return authData;
    };

    const logout = async () => {
        await supabase.auth.signOut();
    };

    return (
        <AuthContext.Provider value={{ user, role, login, signup, logout, loading, roleLoading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
