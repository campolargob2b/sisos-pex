import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut 
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'usuarios', user.uid));
          if (userDoc.exists()) {
            const profile = userDoc.data();
            // Verifica se o usuário está ativo
            if (profile.ativo) {
              setCurrentUser(user);
              setUserProfile(profile);
            } else {
              // Desloga se não estiver ativo
              await signOut(auth);
              setCurrentUser(null);
              setUserProfile(null);
            }
          } else {
             // Se não houver perfil, cria um básico (ou desloga)
            const basicProfile = {
              nome: user.email,
              email: user.email,
              nivelAcesso: 1, // Padrão
              ativo: true,
              criadoEm: new Date(),
              atualizadoEm: new Date()
            };
            await setDoc(doc(db, 'usuarios', user.uid), basicProfile);
            setCurrentUser(user);
            setUserProfile(basicProfile);
          }
        } catch (error) {
          console.error('Erro ao buscar perfil do usuário:', error);
          setCurrentUser(null);
          setUserProfile(null);
        }
      } else {
        setCurrentUser(null);
        setUserProfile(null);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const login = (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  const register = (email, password) => {
    return createUserWithEmailAndPassword(auth, email, password);
  };

  const logout = () => {
    return signOut(auth);
  };

  const value = {
    currentUser,
    userProfile,
    login,
    register,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

