import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

interface UserData {
  uid: string;
  email: string;
  role: 'admin' | 'teacher' | 'student';
  name: string;
  verified: boolean;
  createdAt: any;
  lastLogin?: any;
  profilePicture?: string;
  bio?: string;
  subjects?: string[];
  batchId?: string;
  batchName?: string;
}

interface AuthContextType {
  currentUser: User | null;
  userData: UserData | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string, batchId?: string, batchName?: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (data: Partial<UserData>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  const login = async (email: string, password: string) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    
    // Update last login
    if (result.user) {
      await updateDoc(doc(db, 'users', result.user.uid), {
        lastLogin: new Date()
      });
    }
  };

  const register = async (email: string, password: string, name: string, batchId?: string, batchName?: string) => {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    // Store additional user data in Firestore with default student role
    const userData = {
      uid: user.uid,
      email: user.email,
      name,
      role: 'student' as const,
      verified: false,
      createdAt: new Date(),
      lastLogin: new Date(),
      subjects: [],
      batchId: batchId || '',
      batchName: batchName || '',
    };
    await setDoc(doc(db, 'users', user.uid), userData);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const updateProfile = async (data: Partial<UserData>) => {
    if (!currentUser) throw new Error('No user logged in');
    
    await updateDoc(doc(db, 'users', currentUser.uid), data);
    
    // Update local state
    if (userData) {
      setUserData({ ...userData, ...data });
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            setUserData(userDoc.data() as UserData);
          } else {
            // If user document doesn't exist, create one with default values
            const defaultUserData = {
              uid: user.uid,
              email: user.email || '',
              name: user.displayName || 'User',
              role: 'student' as const,
              verified: false,
              createdAt: new Date(),
              lastLogin: new Date(),
              subjects: []
            };
            await setDoc(doc(db, 'users', user.uid), defaultUserData);
            setUserData(defaultUserData);
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
          setUserData(null);
        }
      } else {
        setUserData(null);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    userData,
    loading,
    login,
    register,
    logout,
    resetPassword,
    updateProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};