
import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';

// Ensure the environment variable is read
if (!process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON) {
  throw new Error(
    'The GOOGLE_APPLICATION_CREDENTIALS_JSON environment variable is not set.'
  );
}

// Parse the service account key from the environment variable
const serviceAccount = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);

// Initialize the app if it's not already initialized
if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: serviceAccount.project_id,
    });
  } catch (e: any) {
    console.error('Firebase Admin SDK Initialization Error:', e.stack);
    throw new Error(
      'Could not initialize Firebase Admin SDK. Please check server logs for details.'
    );
  }
}

// Export the Firestore database instance
const db = getFirestore();

export { admin, db };
