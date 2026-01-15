import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";


const firebaseConfig = {
  apiKey: "AIzaSyDFM8eYEBAImlqbSPO4fzgezMyVWJuhNJM",
  authDomain: "luxurybook-572b3.firebaseapp.com",
  projectId: "luxurybook-572b3",
  storageBucket: "luxurybook-572b3.firebasestorage.app",
  messagingSenderId: "468517060068",
  appId: "1:468517060068:web:6812209a01a391a71bdbf1",
  measurementId: "G-D1P0DV4JSQ"
};
// --------------------------------------------------

// 初始化 Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);