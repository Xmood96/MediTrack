// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCAKDtEGNZ7dWkD7n2ySUkShlb-lkLk9aA",
  authDomain: "meditrack-sa.firebaseapp.com",
  projectId: "meditrack-sa",
  storageBucket: "meditrack-sa.firebasestorage.app",
  messagingSenderId: "117548795716",
  appId: "1:117548795716:web:2dfcc4a8717ab283d43911",
  measurementId: "G-R2RLMV8V4C"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);