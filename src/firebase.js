import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";


// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD2jTntJMvsmGINxd_Z1S1udAzcHb2cYOM",
  authDomain: "virtual-qr-doorbell.firebaseapp.com",
  projectId: "virtual-qr-doorbell",
  storageBucket: "virtual-qr-doorbell.firebasestorage.app",
  messagingSenderId: "1022473186329",
  appId: "1:1022473186329:web:a673b1c6ff13edb5f7ce88"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);


// Initialize services
export const auth = getAuth(app);
export const db = getFirestore(app);