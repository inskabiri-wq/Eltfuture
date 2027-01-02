// npm i firebase@13.5.1 esbuild && npx esbuild entry.js --bundle --minify --format=esm --target=es2020 --legal-comments=none --outfile=../src/assets/js/vendor/firebase.js
export { initializeApp } from "firebase/app";
export { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup, signOut, deleteUser, onAuthStateChanged } from "firebase/auth";
export { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, limit, serverTimestamp, deleteField, writeBatch } from "firebase/firestore/lite";
