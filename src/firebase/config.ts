import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// TODO: Replace with your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCFHl3azaWU6K9QBVMGtY2fxqoNcKXAkGI",
  authDomain: "achievers-4e624.firebaseapp.com",
  projectId: "achievers-4e624",
  storageBucket: "achievers-4e624.firebasestorage.app",
  messagingSenderId: "425752651838",
  appId: "1:425752651838:web:65c61657eb79b29b7b496f"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;