import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: 'AIzaSyCAKDtEGNZ7dWkD7n2ySUkShlb-lkLk9aA',
  authDomain: 'meditrack-sa.firebaseapp.com',
  projectId: 'meditrack-sa',
  storageBucket: 'meditrack-sa.firebasestorage.app',
  messagingSenderId: '117548795716',
  appId: '1:117548795716:web:2dfcc4a8717ab283d43911',
  measurementId: 'G-R2RLMV8V4C',
}

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
export const storage = getStorage(app)

// Analytics is optional and only in browsers where supported
// import { getAnalytics, isSupported } from 'firebase/analytics'
// isSupported()
//   .then((ok) => ok && getAnalytics(app))
//   .catch(() => {})
