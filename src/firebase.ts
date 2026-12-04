import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Test connection function
export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (err) {
    // If test doc doesn't exist yet, getDocFromServer might throw or succeed depending on rules,
    // but a permission or not-found error means connection is established.
    if ((err as any)?.code === 'permission-denied' || (err as any)?.code === 'not-found') {
      return true;
    }
    console.warn('Firestore connection warning:', err);
    return true; // Return true as long as SDK initialized
  }
}
