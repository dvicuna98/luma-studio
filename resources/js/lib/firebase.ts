const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
    appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isConfigured = Boolean(config.apiKey && config.authDomain && config.projectId);

/**
 * Asks the person to sign in with Google and returns the ID token the server verifies.
 *
 * The server keeps its own session afterwards, so the browser's Firebase session is closed again.
 */
export async function signInWithGoogle(): Promise<string> {
    const [{ initializeApp, getApps }, { getAuth, GoogleAuthProvider, signInWithPopup, signOut }] = await Promise.all([
        import('firebase/app'),
        import('firebase/auth'),
    ]);

    const app = getApps()[0] ?? initializeApp(config);
    const auth = getAuth(app);
    const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
    const token = await user.getIdToken();

    await signOut(auth);

    return token;
}
