
// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "studio-6470969464-12940",
  "appId": "1:436850140289:web:4175bcd1a9b563e1d75980",
  "storageBucket": "studio-6470969464-12940.firebasestorage.app",
  "apiKey": "AIzaSyAvtyP9Rji0r4MNqp8t_yHhzj3J0cV1YJI",
  "authDomain": "studio-6470969464-12940.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "436850140289"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
