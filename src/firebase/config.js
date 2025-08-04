import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDs9nj_U49HHQ-P6LCVbwXWhWXk0vPUOJU",
  authDomain: "sisos-pex.firebaseapp.com",
  projectId: "sisos-pex",
  storageBucket: "sisos-pex.firebasestorage.app",
  messagingSenderId: "104564297960",
  appId: "1:104564297960:web:b6dfbaadf2dfbd5e05f95d"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Inicializar serviços
export const db = getFirestore(app);
export const auth = getAuth(app);

