import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

/* Configuration de l'application Web Suneth */
const firebaseConfig = {
  apiKey: "AIzaSyBSKMQWqaxpwjGrZkRab_XFiBCxC4ehXrs",
  authDomain: "suneth-7eaf4.firebaseapp.com",
  projectId: "suneth-7eaf4",
  storageBucket: "suneth-7eaf4.firebasestorage.app",
  messagingSenderId: "613784807207",
  appId: "1:613784807207:web:280613a870bc5945ee2b02",
  measurementId: "G-NEBHQFSKL8",
};

/* Initialisation de Firebase */
const app = initializeApp(firebaseConfig);

/* Services utilisés par le site */
export const auth = getAuth(app);
export const db = getFirestore(app);