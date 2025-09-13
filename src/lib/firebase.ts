// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDPG3o1wB1rY1Q4z0u4Z_5H0F6s9g2j1c",
  authDomain: "next-app-de8e8.firebaseapp.com",
  projectId: "next-app-de8e8",
  storageBucket: "next-app-de8e8.appspot.com",
  messagingSenderId: "491483322199",
  appId: "1:491483322199:web:96e2a969966b09a6503f1b"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
