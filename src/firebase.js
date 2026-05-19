import { initializeApp } from 'firebase/app';
import {
  getFirestore, collection, addDoc, query, orderBy, limit,
  onSnapshot, doc, updateDoc, increment, serverTimestamp
} from 'firebase/firestore';
import generatedFirebaseConfig from './firebase-config.js';

let firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

if (!firebaseConfig.apiKey) {
  firebaseConfig = generatedFirebaseConfig;
  console.info('Loaded firebase-config.js fallback');
}

// Debug: show which env values Vite exposed in the browser console.
// Remove or comment out these logs before making the site public.
try {
  console.info('VITE env (client):', {
    VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
    VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    VITE_FIREBASE_STORAGE_BUCKET: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    VITE_FIREBASE_MESSAGING_SENDER_ID: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID
  });
} catch (e) {
  // no-op in non-Vite environments
}

const requiredKeys = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);

const isFirebaseConfigured = requiredKeys.length === 0;

let db = null;
let whispersCol = null;

if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  whispersCol = collection(db, 'whispers');
}

function createConfigError() {
  return new Error(
    `Firebase is not configured. Missing: ${requiredKeys.join(', ')}.`
  );
}

export async function postWhisper(text, mood, accentColor) {
  if (!isFirebaseConfigured) throw createConfigError();
  return addDoc(whispersCol, {
    text,
    mood,
    accentColor,
    reactions: { heart: 0, fire: 0, laugh: 0, clap: 0, hundred: 0 },
    createdAt: serverTimestamp()
  });
}

export async function addReaction(whisperId, reactionType) {
  if (!isFirebaseConfigured) throw createConfigError();
  const ref = doc(db, 'whispers', whisperId);
  return updateDoc(ref, {
    [`reactions.${reactionType}`]: increment(1)
  });
}

export function subscribeToWhispers(callback, onError) {
  if (!isFirebaseConfigured) {
    onError?.(createConfigError());
    return () => {};
  }

  const q = query(whispersCol, orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(q, (snapshot) => {
    const list = [];
    snapshot.forEach(d => list.push({ id: d.id, ...d.data() }));
    callback(list);
  }, onError);
}

export { isFirebaseConfigured };
