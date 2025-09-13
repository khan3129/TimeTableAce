// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyD3Lnwq5cpOdLbaiNzopKJ4_863liUW6QY",
    authDomain: "time-table-ace.firebaseapp.com",
    projectId: "time-table-ace",
    storageBucket: "time-table-ace.firebasestorage.app",
    messagingSenderId: "703126298144",
    appId: "1:703126298144:web:da0ea4e3f69bf0de8ea645",
    measurementId: "G-2Q58V5KHDS"
  };

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
