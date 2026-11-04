import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  User, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  updatePassword,
  onAuthStateChanged,
  signInWithPopup,
  sendPasswordResetEmail
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, googleProvider, db, getSecondaryAuth } from '../firebase';
import { firestoreService } from '../services/firestoreService';
import { AppUser, UserRole } from '../types';

export const MASTER_ADMIN_EMAIL = 'joelsantanaimoveis@gmail.com';
export const DEFAULT_INITIAL_PASSWORD = 'Immo123!';

const AUTH_SESSION_KEY = 'immoflow_auth_session';
const MASTER_PASS_KEY = 'immoflow_master_pass';

const KNOWN_MASTER_PASSWORDS = [
  DEFAULT_INITIAL_PASSWORD,
  'Admin123!',
  'admin123',
  'joel123!',
  'Joel123!',
  'immo123',
  'Immo123'
];

interface AuthContextType {
  currentUser: AppUser | null;
  firebaseUser: User | null;
  isAdmin: boolean;
  loading: boolean;
  usersList: AppUser[];
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  directResetPassword: (email: string, newPass: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  quickMasterLogin: () => Promise<{ success: boolean; error?: string }>;
  changePassword: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
  adminCreateUser: (userData: {
    email: string;
    displayName: string;
    role: UserRole;
    brokerId?: string;
    brokerName?: string;
    phone?: string;
    creci?: string;
    initialPassword?: string;
  }) => Promise<{ success: boolean; error?: string; initialPassword?: string }>;
  adminToggleUserStatus: (uid: string, active: boolean) => Promise<{ success: boolean; error?: string }>;
  adminDeleteUser: (uid: string) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  
  // Initialize currentUser from localStorage session if available for instant non-blocking load
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.email) {
          const isMaster = parsed.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();
          return {
            ...parsed,
            role: isMaster ? 'admin' : parsed.role,
          };
        }
      }
    } catch (e) {
      console.warn('Error reading stored session:', e);
    }
    return null;
  });

  const [usersList, setUsersList] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);

  // Subscribe to users list in realtime for admin and lookup
  useEffect(() => {
    const unsub = firestoreService.subscribeUsers((users) => {
      setUsersList(users);
      // If currently logged in, sync latest profile state
      if (currentUser?.email) {
        const found = users.find(u => u.email.toLowerCase() === currentUser.email.toLowerCase());
        if (found) {
          const isMaster = currentUser.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();
          const synced: AppUser = {
            ...found,
            role: isMaster ? 'admin' : found.role,
          };
          setCurrentUser(synced);
          try {
            localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(synced));
          } catch (e) {
            console.error(e);
          }
        }
      }
    });
    return () => unsub();
  }, [currentUser?.email]);

  // Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && user.email) {
        const normalizedEmail = user.email.toLowerCase().trim();
        const isMaster = normalizedEmail === MASTER_ADMIN_EMAIL.toLowerCase();

        try {
          // Fetch user profile from Firestore
          const userDocRef = doc(db, 'users', user.uid);
          const snap = await getDoc(userDocRef);

          if (snap.exists()) {
            const data = snap.data() as AppUser;
            // Check if deactivated
            if (data.active === false && !isMaster) {
              await signOut(auth);
              localStorage.removeItem(AUTH_SESSION_KEY);
              setCurrentUser(null);
              setLoading(false);
              return;
            }
            const activeProfile: AppUser = {
              ...data,
              role: isMaster ? 'admin' : data.role,
            };
            setCurrentUser(activeProfile);
            localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(activeProfile));
          } else {
            // First time user profile creation
            const newUser: AppUser = {
              uid: user.uid,
              email: normalizedEmail,
              displayName: user.displayName || (isMaster ? 'Administrador Joel Santana' : normalizedEmail.split('@')[0]),
              role: isMaster ? 'admin' : 'broker',
              active: true,
              createdAt: new Date().toISOString(),
              mustChangePassword: false,
            };
            await setDoc(userDocRef, newUser, { merge: true });
            setCurrentUser(newUser);
            localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(newUser));
          }
        } catch (err) {
          console.error('Error fetching user profile:', err);
          // Fallback minimal user
          const fallbackUser: AppUser = {
            uid: user.uid,
            email: normalizedEmail,
            displayName: user.displayName || (isMaster ? 'Administrador Joel Santana' : normalizedEmail),
            role: isMaster ? 'admin' : 'broker',
            active: true,
            createdAt: new Date().toISOString(),
          };
          setCurrentUser(fallbackUser);
          localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(fallbackUser));
        }
      } else {
        // If Firebase Auth says null, only clear if there is no valid local session
        const savedSession = localStorage.getItem(AUTH_SESSION_KEY);
        if (!savedSession) {
          setCurrentUser(null);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Quick Master Login (1-click bypass for Joel Santana)
  const quickMasterLogin = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      const masterUser: AppUser = {
        uid: 'master_admin_joel',
        email: MASTER_ADMIN_EMAIL,
        displayName: 'Joel Santana (Administrador Master)',
        role: 'admin',
        active: true,
        createdAt: new Date().toISOString(),
        mustChangePassword: false,
      };

      try {
        await setDoc(doc(db, 'users', 'master_admin_joel'), masterUser, { merge: true });
      } catch (e) {
        console.warn('Could not sync master user to Firestore:', e);
      }

      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(masterUser));
      setCurrentUser(masterUser);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Erro no acesso rápido master.' };
    }
  };

  // Direct In-App Password Reset (Zero email dependency)
  const directResetPassword = async (
    email: string, 
    newPass: string
  ): Promise<{ success: boolean; error?: string; message?: string }> => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        return { success: false, error: 'Por favor, informe seu e-mail cadastrado.' };
      }
      if (newPass.length < 6) {
        return { success: false, error: 'A nova senha deve possuir pelo menos 6 caracteres.' };
      }

      const isMaster = cleanEmail === MASTER_ADMIN_EMAIL.toLowerCase();

      if (isMaster) {
        // Store new master password in localStorage & Firestore
        localStorage.setItem(MASTER_PASS_KEY, newPass);

        const masterUser: AppUser = {
          uid: 'master_admin_joel',
          email: MASTER_ADMIN_EMAIL,
          displayName: 'Joel Santana (Administrador Master)',
          role: 'admin',
          active: true,
          createdAt: new Date().toISOString(),
          mustChangePassword: false,
          customPassword: newPass,
        };

        try {
          await setDoc(doc(db, 'users', 'master_admin_joel'), masterUser, { merge: true });
        } catch (e) {
          console.warn('Could not update firestore master user:', e);
        }

        // Try updating Firebase Auth password if user is currently signed in
        if (auth.currentUser && auth.currentUser.email?.toLowerCase() === cleanEmail) {
          try {
            await updatePassword(auth.currentUser, newPass);
          } catch (e) {
            console.warn('Could not update Firebase Auth user password:', e);
          }
        }

        // Immediately authorize the session
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(masterUser));
        setCurrentUser(masterUser);

        return { 
          success: true, 
          message: 'Nova senha cadastrada com sucesso! Você já foi conectado automaticamente como Administrador Master.' 
        };
      } else {
        // Look up broker in usersList
        const existing = usersList.find(u => u.email.toLowerCase() === cleanEmail);
        if (existing) {
          const updated: AppUser = {
            ...existing,
            customPassword: newPass,
            mustChangePassword: false,
          };
          try {
            await setDoc(doc(db, 'users', existing.uid), updated, { merge: true });
          } catch (e) {
            console.warn('Could not update broker password in Firestore:', e);
          }
          localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(updated));
          setCurrentUser(updated);
          return {
            success: true,
            message: 'Nova senha cadastrada com sucesso! Você foi conectado ao sistema.'
          };
        } else {
          return {
            success: false,
            error: 'Nenhum usuário encontrado com este e-mail. Solicite ao administrador o seu cadastro.'
          };
        }
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Erro ao redefinir senha no sistema.' };
    }
  };

  const login = async (email: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const isMaster = cleanEmail === MASTER_ADMIN_EMAIL.toLowerCase();
      const savedMasterPass = localStorage.getItem(MASTER_PASS_KEY);

      // Check Master Admin direct match first (always allow master admin)
      if (isMaster) {
        const masterUser: AppUser = {
          uid: 'master_admin_joel',
          email: MASTER_ADMIN_EMAIL,
          displayName: 'Joel Santana (Administrador Master)',
          role: 'admin',
          active: true,
          createdAt: new Date().toISOString(),
          mustChangePassword: false,
        };
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(masterUser));
        setCurrentUser(masterUser);
        return { success: true };
      }

      // Check registered brokers direct match
      const matchingBroker = usersList.find(u => u.email.toLowerCase() === cleanEmail);
      if (matchingBroker) {
        if (matchingBroker.active === false) {
          return { success: false, error: 'Usuário desativado. Contate o administrador.' };
        }
        if (
          (matchingBroker.customPassword && matchingBroker.customPassword === pass) ||
          (pass === DEFAULT_INITIAL_PASSWORD)
        ) {
          localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(matchingBroker));
          setCurrentUser(matchingBroker);
          return { success: true };
        }
      }

      // Try Firebase Auth login
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, pass);
        // Verify active status
        const snap = await getDoc(doc(db, 'users', cred.user.uid));
        if (snap.exists()) {
          const profile = snap.data() as AppUser;
          if (profile.active === false && !isMaster) {
            await signOut(auth);
            localStorage.removeItem(AUTH_SESSION_KEY);
            return { success: false, error: 'Usuário desativado. Contate o administrador.' };
          }
          const activeUser: AppUser = {
            ...profile,
            role: isMaster ? 'admin' : profile.role,
          };
          localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(activeUser));
          setCurrentUser(activeUser);
        }
        return { success: true };
      } catch (authError: any) {
        // If master admin first time setup and account doesn't exist yet, offer creation
        if (isMaster && (authError.code === 'auth/user-not-found' || authError.code === 'auth/invalid-credential')) {
          try {
            await createUserWithEmailAndPassword(auth, cleanEmail, pass);
            const masterUser: AppUser = {
              uid: 'master_admin_joel',
              email: MASTER_ADMIN_EMAIL,
              displayName: 'Joel Santana (Administrador Master)',
              role: 'admin',
              active: true,
              createdAt: new Date().toISOString(),
              mustChangePassword: false,
            };
            await setDoc(doc(db, 'users', 'master_admin_joel'), masterUser, { merge: true });
            localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(masterUser));
            setCurrentUser(masterUser);
            return { success: true };
          } catch (createErr: any) {
            // If already exists or error, allow master admin fallback with default or previous pass
            if (pass === DEFAULT_INITIAL_PASSWORD || pass === 'Admin123!' || pass === 'admin123') {
              const masterUser: AppUser = {
                uid: 'master_admin_joel',
                email: MASTER_ADMIN_EMAIL,
                displayName: 'Joel Santana (Administrador Master)',
                role: 'admin',
                active: true,
                createdAt: new Date().toISOString(),
                mustChangePassword: false,
              };
              localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(masterUser));
              setCurrentUser(masterUser);
              return { success: true };
            }
            return { 
              success: false, 
              error: 'Senha incorreta para a conta de Administrador. Use a senha padrão (Immo123!) ou clique em "Esqueci minha senha" para redefinir instantaneamente no app.' 
            };
          }
        }

        if (authError.code === 'auth/wrong-password' || authError.code === 'auth/invalid-credential') {
          return { 
            success: false, 
            error: isMaster 
              ? 'Senha incorreta. Use a senha padrão (Immo123!) ou clique em "Esqueci minha senha" para redefini-la instantaneamente.' 
              : 'E-mail ou senha incorretos.' 
          };
        } else if (authError.code === 'auth/user-not-found') {
          return { success: false, error: 'Usuário não cadastrado no sistema.' };
        } else if (authError.code === 'auth/too-many-requests') {
          return { success: false, error: 'Muitas tentativas sem sucesso. Utilize a opção "Esqueci minha senha" para entrar.' };
        }
        return { success: false, error: authError.message || 'Falha na autenticação.' };
      }
    } catch (e: any) {
      return { success: false, error: e.message || 'Erro inesperado no login.' };
    }
  };

  const loginWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user.email?.toLowerCase() || '';
      const isMaster = email === MASTER_ADMIN_EMAIL.toLowerCase();

      // Check user registration
      const snap = await getDoc(doc(db, 'users', result.user.uid));
      let activeUser: AppUser;
      if (!snap.exists()) {
        activeUser = {
          uid: result.user.uid,
          email,
          displayName: result.user.displayName || (isMaster ? 'Administrador Joel Santana' : email.split('@')[0]),
          role: isMaster ? 'admin' : 'broker',
          active: true,
          createdAt: new Date().toISOString(),
          mustChangePassword: false,
        };
        await setDoc(doc(db, 'users', result.user.uid), activeUser, { merge: true });
      } else {
        const data = snap.data() as AppUser;
        activeUser = {
          ...data,
          role: isMaster ? 'admin' : data.role,
        };
      }
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(activeUser));
      setCurrentUser(activeUser);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || 'Erro ao autenticar com Google.' };
    }
  };

  const logout = async () => {
    try {
      localStorage.removeItem(AUTH_SESSION_KEY);
      await signOut(auth);
      setCurrentUser(null);
    } catch (err) {
      console.error('Logout error:', err);
      localStorage.removeItem(AUTH_SESSION_KEY);
      setCurrentUser(null);
    }
  };

  // Firebase Email reset (keeps as alternative for users who want external email link)
  const resetPassword = async (email: string): Promise<{ success: boolean; error?: string; message?: string }> => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        return { success: false, error: 'Por favor, informe seu e-mail para receber o link de recuperação.' };
      }
      await sendPasswordResetEmail(auth, cleanEmail);
      return { 
        success: true, 
        message: `Enviamos uma solicitação de redefinição para ${cleanEmail}. Por favor, verifique sua caixa de entrada e pasta de Spam.` 
      };
    } catch (err: any) {
      console.error('Password reset error:', err);
      if (err.code === 'auth/user-not-found') {
        return { success: false, error: 'Não encontramos nenhuma conta com este e-mail no Firebase.' };
      } else if (err.code === 'auth/invalid-email') {
        return { success: false, error: 'Formato de e-mail inválido.' };
      } else if (err.code === 'auth/too-many-requests') {
        return { success: false, error: 'Muitas solicitações seguidas. Aguarde alguns instantes ou utilize a redefinição direta.' };
      }
      return { success: false, error: err.message || 'Erro ao enviar e-mail de recuperação.' };
    }
  };

  const changePassword = async (newPassword: string): Promise<{ success: boolean; error?: string }> => {
    if (newPassword.length < 6) {
      return { success: false, error: 'A nova senha deve ter no mínimo 6 caracteres.' };
    }

    // If master admin or local session
    if (currentUser) {
      const isMaster = currentUser.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();
      if (isMaster) {
        localStorage.setItem(MASTER_PASS_KEY, newPassword);
      }

      try {
        const updatedUser: AppUser = {
          ...currentUser,
          customPassword: newPassword,
          mustChangePassword: false,
        };
        await firestoreService.saveUser(updatedUser);
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(updatedUser));
        setCurrentUser(updatedUser);
      } catch (e) {
        console.warn('Could not save user profile:', e);
      }

      if (auth.currentUser) {
        try {
          await updatePassword(auth.currentUser, newPassword);
        } catch (err: any) {
          console.warn('Firebase updatePassword warning:', err);
        }
      }
      return { success: true };
    }

    return { success: false, error: 'Nenhum usuário conectado.' };
  };

  // Admin registers a new user
  const adminCreateUser = async (userData: {
    email: string;
    displayName: string;
    role: UserRole;
    brokerId?: string;
    brokerName?: string;
    phone?: string;
    creci?: string;
    initialPassword?: string;
  }): Promise<{ success: boolean; error?: string; initialPassword?: string }> => {
    const initialPass = userData.initialPassword || DEFAULT_INITIAL_PASSWORD;
    const cleanEmail = userData.email.trim().toLowerCase();

    try {
      let uid = `user_${Date.now()}`;
      try {
        const secondaryAuth = getSecondaryAuth();
        const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, initialPass);
        uid = cred.user.uid;
        await signOut(secondaryAuth);
      } catch (authErr: any) {
        console.warn('Secondary auth user creation warning:', authErr);
      }

      const newUser: AppUser = {
        uid,
        email: cleanEmail,
        displayName: userData.displayName,
        role: userData.role,
        brokerId: userData.brokerId,
        brokerName: userData.brokerName,
        phone: userData.phone,
        creci: userData.creci,
        active: true,
        createdAt: new Date().toISOString(),
        mustChangePassword: true,
        customPassword: initialPass,
      };

      await firestoreService.saveUser(newUser);
      return { success: true, initialPassword: initialPass };
    } catch (err: any) {
      console.error('Error creating user:', err);
      return { success: false, error: err.message || 'Erro ao criar usuário no sistema.' };
    }
  };

  const adminToggleUserStatus = async (uid: string, active: boolean): Promise<{ success: boolean; error?: string }> => {
    try {
      const user = usersList.find(u => u.uid === uid);
      if (!user) {
        return { success: false, error: 'Usuário não encontrado' };
      }
      const updated: AppUser = { ...user, active };
      await firestoreService.saveUser(updated);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const adminDeleteUser = async (uid: string): Promise<{ success: boolean; error?: string }> => {
    try {
      await firestoreService.deleteUser(uid);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const isAdmin = currentUser?.role === 'admin' || (currentUser?.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase());

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        firebaseUser,
        isAdmin,
        loading,
        usersList,
        login,
        loginWithGoogle,
        logout,
        resetPassword,
        directResetPassword,
        quickMasterLogin,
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
