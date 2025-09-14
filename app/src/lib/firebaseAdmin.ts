
import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  // Check if the environment variable is set.
  // In a Firebase/Google Cloud environment, this is handled automatically.
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON) {
      const serviceAccount = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
  } else {
    // Fallback for local development or environments where the variable isn't set.
    // This relies on the GOOGLE_APPLICATION_CREDENTIALS file path environment variable.
    admin.initializeApp();
  }
}

const db = admin.firestore();
const auth = admin.auth();

export { admin, db, auth };
