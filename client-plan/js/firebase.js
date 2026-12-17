// Firebase-Init mit denselben Flags wie die Fitness-PWA (src/firebase.js):
// lokale Persistenz (Offline-Pläne, mehrere Tabs) + ignoreUndefinedProperties.
// Die Konfiguration kommt aus dem Repo-Root (firebase.config.js, via CI-Secret;
// lokal aus der Vorlage kopiert) — esbuild bündelt sie mit.
// Init bewusst abgesichert: Mit leerer/ungültiger Konfiguration (lokal ohne
// Werte) startet die App trotzdem — der Demo-Modus braucht kein Firebase, und
// Datenaufrufe melden dann über die Screen-Fehlerzustände.
import { initializeApp } from 'firebase/app';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { getAuth, GoogleAuthProvider, browserLocalPersistence, setPersistence } from 'firebase/auth';
import { config } from '../../firebase.config.js';

let app = null;
let db = null;
let auth = null;
let googleProvider = null;
try {
  app = initializeApp(config);
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    ignoreUndefinedProperties: true,
  });
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  setPersistence(auth, browserLocalPersistence).catch(() => {});
} catch (e) {
  console.warn('Firebase-Init übersprungen (Konfiguration):', e?.code ?? e);
}

export { app, db, auth, googleProvider };
