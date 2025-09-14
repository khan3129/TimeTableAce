
import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON) {
    throw new Error('The GOOGLE_APPLICATION_CREDENTIALS_JSON environment variable is not set.');
  }
  const serviceAccount = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
  
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: serviceAccount.project_id,
  });

  // This is an advanced override to manually inject a pre-generated access token.
  // This can be useful in environments where the standard ADC flow is problematic.
  if (process.env.FIREBASE_ACCESS_TOKEN) {
    // This is a workaround and relies on casting to 'any' because the SDK doesn't
    // officially expose a public method for this.
    (admin.credential as any).getAccessToken = async () => ({
      access_token: process.env.FIREBASE_ACCESS_TOKEN!,
      // Tokens are typically valid for 1 hour (3600 seconds).
      expires_in: 3600, 
    });
  }
}

const db = admin.firestore();
const auth = admin.auth();

export { admin, db, auth };
