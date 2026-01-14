import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// --- CONFIGURACIÓN FIREBASE ---
const firebaseConfig = {
    apiKey: "AIzaSyBUk2KA1ZQpZMxP1wykQ-TchtI2vMihi-g",
    authDomain: "stock-eb3e8.firebaseapp.com",
    projectId: "stock-eb3e8",
    storageBucket: "stock-eb3e8.firebasestorage.app",
    messagingSenderId: "732360841518",
    appId: "1:732360841518:web:bd8bb5e9c3ea47530182bf",
    measurementId: "G-Y0WFLF12M9"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);

if (typeof window !== "undefined") {
    isSupported().then(yes => yes ? getAnalytics(firebaseApp) : null).catch(() => { });
}

export { firebaseApp, auth, db };
