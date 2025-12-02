import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase } from '../supabase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [role, setRole] = useState(null);
    const [loading, setLoading] = useState(true);
    const [roleLoading, setRoleLoading] = useState(true);
    const [authError, setAuthError] = useState(null); // New error state

    const loadingRef = useRef(true);
    const roleFetchPromiseRef = useRef(null);

    useEffect(() => {
        let mounted = true;
        loadingRef.current = true;

        const updateLoading = (isLoading) => {
            if (mounted) {
                setLoading(isLoading);
                loadingRef.current = isLoading;
            }
        };

        // Check active session immediately
        const checkSession = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (mounted) {
                    if (session?.user) {
                        console.log("Session found on init:", session.user.email);
                        setUser(session.user);

                        // OPTIMIZATION: Check metadata first for instant load
                        const metadataRole = session.user.user_metadata?.role;
                        if (metadataRole) {
                            console.log("Role found in metadata (Instant Load):", metadataRole);
                            setRole(metadataRole);
                            setRoleLoading(false); // Stop loading immediately
                            updateLoading(false);

                            // Optional: Verify with DB in background (silent)
                            fetchRole(session.user.id, true);
                        } else {
                            // Fallback to DB fetch if no metadata
                            await fetchRole(session.user.id);
                        }
                    } else {
                        console.log("No session found on init.");
                        updateLoading(false);
                        setRoleLoading(false);
                    }
                }
            } catch (error) {
                console.error("Error checking session:", error);
                if (mounted) updateLoading(false);
            }
        };

        checkSession();

        // Safety timeout: If loading takes > 30 seconds, force stop loading
        const safetyTimer = setTimeout(() => {
            if (mounted && loadingRef.current) {
                console.warn("Safety timeout triggered. Network might be slow.");
                updateLoading(false);
                setRoleLoading(false);
                if (!role && !authError) {
                    setAuthError("Connection timed out. Please check your internet.");
                }
            }
        }, 30000);

        // Listen for changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
            if (!mounted) return;
            console.log("Auth state change:", _event);

            if (session?.user) {
                setUser(session.user);
                setAuthError(null);

                // OPTIMIZATION: Check metadata first
                const metadataRole = session.user.user_metadata?.role;
                if (metadataRole) {
                    console.log("Role found in metadata (Instant Load):", metadataRole);
                    setRole(metadataRole);
                    setRoleLoading(false);
                    updateLoading(false);
                    fetchRole(session.user.id, true); // Background verify
                } else {
                    await fetchRole(session.user.id);
                }
            } else {
                setUser(null);
                setRole(null);
                setRoleLoading(false);
                setAuthError(null);
                updateLoading(false);
            }
        });

        return () => {
            mounted = false;
            clearTimeout(safetyTimer);
            subscription.unsubscribe();
        };
    }, []);

    const fetchRole = async (userId, background = false) => {
        // Deduplication: If a fetch is already in progress, return that promise
        if (roleFetchPromiseRef.current) {
            console.log("Role fetch already in progress, joining...");
            return roleFetchPromiseRef.current;
        }

        const fetchLogic = async () => {
            console.log("Fetching role for:", userId, background ? "(Background)" : "(Foreground)");
            if (!background) {
                setRoleLoading(true);
                setAuthError(null);
            }

            let retries = 2;

            for (let i = 0; i <= retries; i++) {
                try {
                    // Create a timeout promise (15s)
                    const timeoutPromise = new Promise((_, reject) =>
                        setTimeout(() => reject(new Error('Request timed out')), 15000)
                    );

                    // Race the supabase query against the timeout
                    const { data, error } = await Promise.race([
                        supabase
                            .from('profiles')
                            .select('role')
                            .eq('id', userId)
                            .single(),
                        timeoutPromise
                    ]);

                    if (data) {
                        console.log("Role found (DB):", data.role);
                        setRole(data.role);
                        if (!background) setRoleLoading(false);
                        return;
                    }

                    if (error) {
                        if (error.code === 'PGRST116') {
                            console.warn("No profile found. Defaulting to 'user'.");
                            setRole('user');
                            if (!background) setRoleLoading(false);
                            return;
                        }
                        console.warn(`Role fetch attempt ${i + 1} failed:`, error.message);
                    }

                    if (i < retries) {
                        await new Promise(r => setTimeout(r, 1000));
                    }

                } catch (err) {
                    console.error(`Role fetch error attempt ${i + 1}:`, err);
                }
            }

            console.error("Failed to fetch role after retries.");
            if (!background) {
                setAuthError("Failed to retrieve user role. Please check your connection.");
                setRoleLoading(false);
            }
        };

        // Store the promise
        roleFetchPromiseRef.current = fetchLogic().finally(() => {
            roleFetchPromiseRef.current = null;
        });

        return roleFetchPromiseRef.current;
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
            options: {
                data: {
                    plain_password: password
                }
            }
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
        <AuthContext.Provider value={{ user, role, login, signup, logout, loading, roleLoading, authError }}>
            {loading ? (
                <div className="min-h-screen flex flex-col items-center justify-center dark:bg-gray-900 dark:text-white gap-3">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-500"></div>
                    <p className="text-sm text-gray-500 animate-pulse">Initializing App...</p>
                </div>
            ) : (
                children
            )}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
