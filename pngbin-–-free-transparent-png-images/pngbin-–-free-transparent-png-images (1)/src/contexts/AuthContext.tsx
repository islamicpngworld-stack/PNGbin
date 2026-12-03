import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  OperationType,
  SUPER_ADMIN_EMAIL,
  auth,
  db,
  googleAuthProvider,
  handleFirestoreError,
} from '../lib/firebase.ts';
import { AdminRole, AdminUser } from '../types.ts';

interface AuthContextValue {
  user: User | null;
  adminProfile: AdminUser | null;
  role: AdminRole | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isEditor: boolean;
  loading: boolean;
  needsEmailVerification: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerAdminWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setAdminProfile(null);
        setLoading(false);
        return;
      }

      if (!firebaseUser.emailVerified) {
        setAdminProfile(null);
        setLoading(false);
        return;
      }

      try {
        const isOwnerEmail =
          firebaseUser.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
        const adminRef = doc(db, 'admins', firebaseUser.uid);
        const snap = await getDoc(adminRef);

        if (snap.exists()) {
          const data = snap.data();
          if (data.isActive) {
            setAdminProfile({
              id: snap.id,
              uid: String(data.uid),
              name: String(data.name || firebaseUser.displayName || 'Admin'),
              email: String(data.email || firebaseUser.email || ''),
              role: (data.role === 'super_admin' ? 'super_admin' : 'editor') as AdminRole,
              isActive: Boolean(data.isActive),
              createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
            });
          } else {
            setAdminProfile(null);
          }
        } else if (isOwnerEmail) {
          const ownerPayload = {
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || 'PNGbin Owner',
            email: firebaseUser.email || SUPER_ADMIN_EMAIL,
            role: 'super_admin' as AdminRole,
            isActive: true,
            createdAt: serverTimestamp(),
          };
          await setDoc(adminRef, ownerPayload);
          setAdminProfile({
            id: firebaseUser.uid,
            uid: firebaseUser.uid,
            name: ownerPayload.name,
            email: ownerPayload.email,
            role: 'super_admin',
            isActive: true,
            createdAt: new Date(),
          });
        } else {
          setAdminProfile(null);
        }
      } catch (err) {
        console.error('Error resolving admin profile:', err);
        if (firebaseUser.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
          setAdminProfile({
            id: firebaseUser.uid,
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || 'PNGbin Owner',
            email: firebaseUser.email || SUPER_ADMIN_EMAIL,
            role: 'super_admin',
            isActive: true,
            createdAt: new Date(),
          });
        } else {
          setAdminProfile(null);
        }
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleAuthProvider);
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerAdminWithEmail = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    if (!cred.user.emailVerified) {
      await sendEmailVerification(cred.user);
    }
  };

  const resendVerificationEmail = async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setAdminProfile(null);
  };

  const getIdToken = async () => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  };

  const role = adminProfile?.role || null;
  const isAdmin = Boolean(adminProfile && adminProfile.isActive);
  const isSuperAdmin = Boolean(isAdmin && role === 'super_admin');
  const isEditor = Boolean(isAdmin && role === 'editor');
  const needsEmailVerification = Boolean(user && !user.emailVerified);

  return (
    <AuthContext.Provider
      value={{
        user,
        adminProfile,
        role,
        isAdmin,
        isSuperAdmin,
        isEditor,
        loading,
        needsEmailVerification,
        signInWithGoogle,
        signInWithEmail,
        registerAdminWithEmail,
        resendVerificationEmail,
        signOut,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

export async function logAdminAction(
  action: string,
  targetType: string,
  targetId?: string,
  details?: string
) {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `adminActivityLogs/${logId}`;
  try {
    await setDoc(doc(db, 'adminActivityLogs', logId), {
      adminUid: currentUser.uid,
      adminEmail: currentUser.email || '',
      action,
      targetType,
      ...(targetId ? { targetId } : {}),
      ...(details ? { details: details.slice(0, 500) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
