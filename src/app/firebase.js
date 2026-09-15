// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
export const firebaseConfig = {
  apiKey: "AIzaSyBIGt9MeSwd9tvWN-WnVw74bovMggq-jHY",
  authDomain: "an-nhien-cbt.firebaseapp.com",
  projectId: "an-nhien-cbt",
  storageBucket: "an-nhien-cbt.firebasestorage.app",
  messagingSenderId: "619000763287",
  appId: "1:619000763287:web:b9842e9ef586df0356ead2",
  measurementId: "G-BX3G6ZVV8J"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
