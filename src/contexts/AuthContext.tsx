import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import type { BillingCycle, PlanId } from '../config/plans';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  plan: PlanId;
  billingCycle: BillingCycle;
  subscriptionStatus: 'active' | 'trial' | 'canceled';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function mapAuthError(err: unknown): string {
  console.error('[WTP Auth]', err);
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta registrada con ese correo electrónico.';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos. Verificá tus datos e intentá nuevamente.';
    case 'auth/popup-closed-by-user':
      return 'Se cerró la ventana de Google antes de completar el ingreso.';
    case 'auth/popup-blocked':
      return 'Tu navegador bloqueó la ventana emergente de Google. Permití popups para continuar.';
    case 'auth/cancelled-popup-request':
      return 'Ya hay una ventana de acceso abierta. Completala o cerrala e intentá de nuevo.';
    case 'auth/unauthorized-domain':
      return 'Este dominio no está autorizado en Firebase Auth (agregá "localhost" en Authentication → Settings → Authorized domains).';
    case 'auth/operation-not-allowed':
      return 'El proveedor de Google no está habilitado en Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'Error de conexión con Firebase. Revisá tu internet o bloqueadores de anuncios.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos seguidos. Esperá unos minutos antes de reintentar.';
    default:
      return code
        ? `No pudimos completar la operación (${code}).`
        : 'No pudimos completar la operación. Intentá nuevamente en unos segundos.';
  }
}

async function ensureUserProfile(firebaseUser: User, explicitName?: string): Promise<UserProfile> {
  const userRef = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    return snap.data() as UserProfile;
  }

  const displayName = (
    explicitName?.trim() ||
    firebaseUser.displayName?.trim() ||
    firebaseUser.email?.split('@')[0] ||
    'Profesional'
  ).slice(0, 120);

  const newProfile: UserProfile = {
    uid: firebaseUser.uid,
    email: (firebaseUser.email ?? '').slice(0, 254),
    displayName,
    photoURL: firebaseUser.photoURL ?? null,
    plan: 'free',
    billingCycle: 'monthly',
    subscriptionStatus: 'active',
  };

  await setDoc(userRef, {
    ...newProfile,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const createdSnap = await getDoc(userRef);
  return (createdSnap.data() as UserProfile) ?? newProfile;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUserProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setProfile(null);
      return;
    }
    const loaded = await ensureUserProfile(auth.currentUser);
    setProfile(loaded);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const loaded = await ensureUserProfile(firebaseUser);
          setProfile(loaded);
        } catch {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const loaded = await ensureUserProfile(cred.user);
    setProfile(loaded);
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const loaded = await ensureUserProfile(cred.user);
    setProfile(loaded);
  }, []);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    const cleanName = name.trim();
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (cleanName) {
      await updateProfile(cred.user, { displayName: cleanName });
    }
    const loaded = await ensureUserProfile(cred.user, cleanName);
    setProfile(loaded);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        logout,
        refreshUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
