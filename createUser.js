import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

// Configurações do Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDs9nj_U49HHQ-P6LCVbwXWhWXk0vPUOJU",
  authDomain: "sisos-pex.firebaseapp.com",
  projectId: "sisos-pex",
  storageBucket: "sisos-pex.firebasestorage.app",
  messagingSenderId: "104564297960",
  appId: "1:104564297960:web:b6dfbaadf2dfbd5e05f95d"
};

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const email = 'campolargob2b@gmail.com';
const password = "$Curitiba789654$";

async function createOrUpdateUser() {
  try {
    // Autentica para obter o UID do usuário
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    const uid = user.uid;

    const userRef = doc(db, 'usuarios', uid);
    const userDoc = await getDoc(userRef);

    const userData = {
      nome: 'Administrador',
      email: email,
      nivelAcesso: 2, // 2 para administrador
      ativo: true,
      criadoEm: userDoc.exists() ? userDoc.data().criadoEm : new Date(),
      atualizadoEm: new Date()
    };

    await setDoc(userRef, userData, { merge: true });

    if (userDoc.exists()) {
      console.log(`Usuário com UID ${uid} atualizado com sucesso para nível de acesso 2.`);
    } else {
      console.log(`Novo usuário administrador com UID ${uid} criado com sucesso.`);
    }

  } catch (error) {
    console.error('Erro ao criar ou atualizar usuário:', error.message);
    if (error.code === 'auth/wrong-password') {
      console.error('A senha fornecida está incorreta.');
    } else if (error.code === 'auth/user-not-found') {
      console.error('Nenhum usuário encontrado com este e-mail.');
    }
  }
}

createOrUpdateUser();