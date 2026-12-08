import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updatePassword,
  onAuthStateChanged,
  signInWithPopup,
  sendPasswordResetEmail,
  sendEmailVerification,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, googleProvider, db, getSecondaryAuth } from '../firebase';
import { firestoreService } from '../services/firestoreService';
import { storageService } from '../services/storageService';
import { AppUser, UserRole } from '../types';

export const MASTER_ADMIN_EMAIL = 'joelsantanaimoveis@gmail.com';

interface AuthContextType {
  currentUser: AppUser | null;
  firebaseUser: User | null;
  pendingVerificationEmail: string | null;
  isAdmin: boolean;
  loading: boolean;
  usersList: AppUser[];
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string; needsVerification?: boolean }>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  resendVerificationEmail: () => Promise<{ success: boolean; error?: string; message?: string }>;
  refreshVerificationStatus: () => Promise<{ verified: boolean; error?: string }>;
  updateSecuritySettings: (settings: { alternativeEmail?: string; passwordExpiryDays?: number }) => Promise<{ success: boolean; error?: string }>;
  changePassword: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
  adminCreateUser: (userData: {
    email: string;
    alternativeEmail?: string;
    displayName: string;
    role: UserRole;
    brokerId?: string;
    brokerName?: string;
    phone?: string;
    creci?: string;
    initialPassword?: string;
    passwordExpiryDays?: number;
  }) => Promise<{ success: boolean; error?: string; initialPassword?: string }>;
  adminToggleUserStatus: (uid: string, active: boolean) => Promise<{ success: boolean; error?: string }>;
  adminDeleteUser: (uid: string) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function buildVerifiedProfile(user: User, existing?: Partial<AppUser>): AppUser {
  const normalizedEmail = (user.email || '').toLowerCase().trim();
  const isMaster = normalizedEmail === MASTER_ADMIN_EMAIL.toLowerCase();
  const displayName =
    existing?.displayName ||
    user.displayName ||
    (isMaster ? 'Joel Santana' : normalizedEmail.split('@')[0]);

  const profile: AppUser = {
    uid: user.uid,
    email: normalizedEmail,
    displayName,
    role: isMaster ? 'admin' : (existing?.role === 'admin' ? 'admin' : 'broker'),
    brokerName: existing?.brokerName || displayName,
    active: isMaster ? true : (existing?.active ?? true),
    createdAt: existing?.createdAt || new Date().toISOString(),
    mustChangePassword: existing?.mustChangePassword ?? false,
    passwordExpiryDays: existing?.passwordExpiryDays ?? 90,
    lastPasswordChange: existing?.lastPasswordChange || new Date().toISOString(),
  };

  if (existing?.alternativeEmail) profile.alternativeEmail = existing.alternativeEmail;
  if (existing?.brokerId) profile.brokerId = existing.brokerId;
  if (existing?.phone) profile.phone = existing.phone;
  if (existing?.creci) profile.creci = existing.creci;

  return profile;
}

function mapAuthError(err: any): string {
  const code = err?.code || '';
  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
      return 'E-mail ou senha inválidos.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas em sequência. Aguarde alguns minutos ou utilize "Esqueci minha senha".';
    case 'auth/operation-not-allowed':
      return 'Login por E-mail/Senha não está ativado no Firebase Console. Utilize "Entrar com Google" ou ative o provedor E-mail/Senha.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já possui uma conta cadastrada no sistema.';
    case 'auth/weak-password':
      return 'A senha é muito fraca. Utilize pelo menos 6 caracteres combinando letras e números.';
    case 'auth/requires-recent-login':
      return 'Por segurança, faça login novamente antes de alterar sua senha.';
    case 'auth/popup-closed-by-user':
      return 'A janela de login com Google foi fechada antes da conclusão.';
    default:
      return 'Não foi possível concluir a autenticação. Verifique suas credenciais e tente novamente.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [usersList, setUsersList] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);

  const isAdmin = Boolean(
    firebaseUser?.emailVerified &&
      currentUser &&
      (currentUser.role === 'admin' ||
        currentUser.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase())
  );

  // Sync verified user state exclusively from Firebase Authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);

      if (!user || !user.email) {
        setPendingVerificationEmail(null);
        setCurrentUser(null);
        setUsersList([]);
        setLoading(false);
        return;
      }

      if (!user.emailVerified) {
        setPendingVerificationEmail(user.email.toLowerCase().trim());
        setCurrentUser(null);
        setUsersList([]);
        setLoading(false);
        return;
      }

      setPendingVerificationEmail(null);
      const normalizedEmail = user.email.toLowerCase().trim();
      const isMaster = normalizedEmail === MASTER_ADMIN_EMAIL.toLowerCase();

      try {
        const userDocRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userDocRef);

        if (snap.exists()) {
          const data = snap.data() as AppUser;
          if (data.active === false && !isMaster) {
            await signOut(auth);
            storageService.clearSensitiveCache();
            setCurrentUser(null);
            setLoading(false);
            return;
          }

          const profile = buildVerifiedProfile(user, data);
          // Backfill brokerName if missing on legacy profile so scoped Firestore rules match cleanly
          if (!data.brokerName && profile.brokerName) {
            await setDoc(userDocRef, { brokerName: profile.brokerName }, { merge: true });
          }
          setCurrentUser(profile);
        } else {
          const newProfile = buildVerifiedProfile(user);
          await setDoc(userDocRef, newProfile);
          setCurrentUser(newProfile);
        }
      } catch (err) {
        console.error('Erro ao carregar perfil verificado:', err);
        setCurrentUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Admin-only subscription to all users; non-admin listens strictly to own profile document
  useEffect(() => {
    if (!firebaseUser?.emailVerified || !currentUser) {
      setUsersList([]);
      return;
    }

    if (isAdmin) {
      const unsub = firestoreService.subscribeUsers((users) => {
        setUsersList(users);
        const found = users.find((u) => u.uid === firebaseUser.uid);
        if (found) {
          setCurrentUser((prev) => buildVerifiedProfile(firebaseUser, { ...prev, ...found }));
        }
      });
      return () => unsub();
    }

    const unsubSelf = onSnapshot(doc(db, 'users', firebaseUser.uid), (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as AppUser;
      if (data.active === false) {
        signOut(auth).catch(() => {});
        storageService.clearSensitiveCache();
        setCurrentUser(null);
        return;
      }
      setCurrentUser(buildVerifiedProfile(firebaseUser, data));
    });

    return () => unsubSelf();
  }, [firebaseUser, isAdmin, currentUser?.uid]);

  const login = async (
    email: string,
    pass: string
  ): Promise<{ success: boolean; error?: string; needsVerification?: boolean }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !pass) {
      return { success: false, error: 'Informe e-mail e senha.' };
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, pass);
      if (!cred.user.emailVerified) {
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Ignore rate limit when resending verification
        }
        setPendingVerificationEmail(cleanEmail);
        return {
          success: false,
          needsVerification: true,
          error:
            'Seu e-mail ainda não foi verificado. Enviamos um link de confirmação para sua caixa de entrada (ou clique em "Entrar com Google").',
        };
      }

      const isMaster = cleanEmail === MASTER_ADMIN_EMAIL.toLowerCase();
      const userRef = doc(db, 'users', cred.user.uid);
      const snap = await getDoc(userRef);

      if (snap.exists()) {
        const data = snap.data() as AppUser;
        if (data.active === false && !isMaster) {
          await signOut(auth);
          storageService.clearSensitiveCache();
          return { success: false, error: 'Usuário desativado. Contate o administrador.' };
        }
        setCurrentUser(buildVerifiedProfile(cred.user, data));
      } else {
        const newProfile = buildVerifiedProfile(cred.user);
        await setDoc(userRef, newProfile);
        setCurrentUser(newProfile);
      }

      return { success: true };
    } catch (authError: any) {
      return { success: false, error: mapAuthError(authError) };
    }
  };

  const loginWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = (result.user.email || '').toLowerCase().trim();
      const isMaster = email === MASTER_ADMIN_EMAIL.toLowerCase();

      if (!result.user.emailVerified) {
        await signOut(auth);
        return { success: false, error: 'A conta Google selecionada não possui e-mail verificado.' };
      }

      const userRef = doc(db, 'users', result.user.uid);
      const snap = await getDoc(userRef);

      if (snap.exists()) {
        const data = snap.data() as AppUser;
        if (data.active === false && !isMaster) {
          await signOut(auth);
          storageService.clearSensitiveCache();
          return { success: false, error: 'Usuário desativado. Contate o administrador.' };
        }
        const profile = buildVerifiedProfile(result.user, data);
        if (!data.brokerName && profile.brokerName) {
          await setDoc(userRef, { brokerName: profile.brokerName }, { merge: true });
        }
        setCurrentUser(profile);
      } else {
        const newProfile = buildVerifiedProfile(result.user);
        await setDoc(userRef, newProfile);
        setCurrentUser(newProfile);
      }

      setPendingVerificationEmail(null);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: mapAuthError(e) };
    }
  };

  const logout = async () => {
    try {
      storageService.clearSensitiveCache();
      await signOut(auth);
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setPendingVerificationEmail(null);
      setCurrentUser(null);
      setUsersList([]);
    }
  };

  const resetPassword = async (
    email: string
  ): Promise<{ success: boolean; error?: string; message?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, error: 'Por favor, informe seu e-mail cadastrado.' };
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return {
        success: true,
        message: `Se o e-mail ${cleanEmail} estiver cadastrado, enviaremos um link oficial de redefinição. Verifique também a caixa de Spam.`,
      };
    } catch (err: any) {
      if (err?.code === 'auth/invalid-email') {
        return { success: false, error: 'Formato de e-mail inválido.' };
      }
      return {
        success: true,
        message: `Se o e-mail ${cleanEmail} estiver cadastrado, enviaremos um link oficial de redefinição. Caso utilize Gmail, você também pode entrar diretamente pelo botão Google.`,
      };
    }
  };

  const resendVerificationEmail = async (): Promise<{
    success: boolean;
    error?: string;
    message?: string;
  }> => {
    if (!auth.currentUser) {
      return { success: false, error: 'Faça login primeiro para reenviar o link de verificação.' };
    }
    try {
      await sendEmailVerification(auth.currentUser);
      return {
        success: true,
        message: `Novo e-mail de verificação enviado para ${auth.currentUser.email}. Verifique também sua pasta de Spam.`,
      };
    } catch (err: any) {
      return { success: false, error: mapAuthError(err) };
    }
  };

  const refreshVerificationStatus = async (): Promise<{ verified: boolean; error?: string }> => {
    if (!auth.currentUser) {
      return { verified: false, error: 'Nenhuma sessão ativa encontrada.' };
    }
    try {
      await auth.currentUser.reload();
      const refreshed = auth.currentUser;
      if (refreshed.emailVerified) {
        setPendingVerificationEmail(null);
        const snap = await getDoc(doc(db, 'users', refreshed.uid));
        const profile = snap.exists()
          ? buildVerifiedProfile(refreshed, snap.data() as AppUser)
          : buildVerifiedProfile(refreshed);
        if (!snap.exists()) {
          await setDoc(doc(db, 'users', refreshed.uid), profile);
        }
        setCurrentUser(profile);
        return { verified: true };
      }
      return {
        verified: false,
        error: 'O e-mail ainda consta como não verificado. Clique no link recebido ou entre com o Google.',
      };
    } catch (err: any) {
      return { verified: false, error: mapAuthError(err) };
    }
  };

  const updateSecuritySettings = async (settings: {
    alternativeEmail?: string;
    passwordExpiryDays?: number;
  }): Promise<{ success: boolean; error?: string }> => {
    if (!currentUser || !firebaseUser?.emailVerified) {
      return { success: false, error: 'Sessão não autenticada ou e-mail não verificado.' };
    }
    try {
      const updatedFields: Partial<AppUser> = {};
      if (settings.alternativeEmail !== undefined) {
        updatedFields.alternativeEmail = settings.alternativeEmail.trim().toLowerCase();
      }
      if (settings.passwordExpiryDays !== undefined) {
        updatedFields.passwordExpiryDays = Number(settings.passwordExpiryDays);
      }

      await setDoc(doc(db, 'users', currentUser.uid), updatedFields, { merge: true });
      setCurrentUser((prev) => (prev ? { ...prev, ...updatedFields } : prev));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: 'Não foi possível salvar as configurações de segurança.' };
    }
  };

  const changePassword = async (
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (newPassword.length < 6) {
      return { success: false, error: 'A nova senha deve ter no mínimo 6 caracteres.' };
    }
    if (!auth.currentUser || !currentUser) {
      return { success: false, error: 'Nenhum usuário conectado.' };
    }

    try {
      await updatePassword(auth.currentUser, newPassword);
      const nowIso = new Date().toISOString();
      await setDoc(
        doc(db, 'users', currentUser.uid),
        {
          mustChangePassword: false,
          lastPasswordChange: nowIso,
        },
        { merge: true }
      );
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              mustChangePassword: false,
              lastPasswordChange: nowIso,
            }
          : prev
      );
      return { success: true };
    } catch (err: any) {
      return { success: false, error: mapAuthError(err) };
    }
  };

  const adminCreateUser = async (userData: {
    email: string;
    alternativeEmail?: string;
    displayName: string;
    role: UserRole;
    brokerId?: string;
    brokerName?: string;
    phone?: string;
    creci?: string;
    initialPassword?: string;
    passwordExpiryDays?: number;
  }): Promise<{ success: boolean; error?: string; initialPassword?: string }> => {
    if (!isAdmin || !firebaseUser?.emailVerified) {
      return { success: false, error: 'Apenas administradores autenticados podem cadastrar usuários.' };
    }

    const cleanEmail = userData.email.trim().toLowerCase();
    const initialPass = (userData.initialPassword || '').trim();
    if (initialPass.length < 6) {
      return { success: false, error: 'Informe uma senha inicial com pelo menos 6 caracteres.' };
    }

    try {
      const secondaryAuth = getSecondaryAuth();
      const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, initialPass);
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Ignore rate-limit on verification email dispatch
      }
      const uid = cred.user.uid;
      await signOut(secondaryAuth);

      const newUser: AppUser = {
        uid,
        email: cleanEmail,
        displayName: userData.displayName.trim(),
        role: userData.role,
        brokerName: (userData.brokerName || userData.displayName).trim(),
        active: true,
        createdAt: new Date().toISOString(),
        mustChangePassword: true,
        passwordExpiryDays: userData.passwordExpiryDays ?? 90,
        lastPasswordChange: new Date().toISOString(),
      };

      if (userData.alternativeEmail?.trim()) {
        newUser.alternativeEmail = userData.alternativeEmail.trim().toLowerCase();
      }
      if (userData.brokerId) newUser.brokerId = userData.brokerId;
      if (userData.phone?.trim()) newUser.phone = userData.phone.trim();
      if (userData.creci?.trim()) newUser.creci = userData.creci.trim();

      await firestoreService.saveUser(newUser);
      return { success: true, initialPassword: initialPass };
    } catch (err: any) {
      return { success: false, error: mapAuthError(err) };
    }
  };

  const adminToggleUserStatus = async (
    uid: string,
    active: boolean
  ): Promise<{ success: boolean; error?: string }> => {
    if (!isAdmin) {
      return { success: false, error: 'Permissão negada.' };
    }
    try {
      const user = usersList.find((u) => u.uid === uid);
      if (!user) {
        return { success: false, error: 'Usuário não encontrado.' };
      }
      if (user.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()) {
        return { success: false, error: 'Não é possível desativar o Administrador Master.' };
      }
      await setDoc(doc(db, 'users', uid), { active }, { merge: true });
      return { success: true };
    } catch (err: any) {
      return { success: false, error: 'Erro ao atualizar status do usuário.' };
    }
  };

  const adminDeleteUser = async (uid: string): Promise<{ success: boolean; error?: string }> => {
    if (!isAdmin) {
      return { success: false, error: 'Permissão negada.' };
    }
    try {
      await firestoreService.deleteUser(uid);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: 'Erro ao remover usuário.' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        firebaseUser,
        pendingVerificationEmail,
        isAdmin,
        loading,
        usersList,
        login,
        loginWithGoogle,
        logout,
        resetPassword,
        resendVerificationEmail,
        refreshVerificationStatus,
        updateSecuritySettings,
        changePassword,
        adminCreateUser,
        adminToggleUserStatus,
        adminDeleteUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return context;
};
