import { db, auth } from './firebaseConfig';
import { collection, doc, setDoc, getDocs, deleteDoc } from 'firebase/firestore';
import { Account } from '../types';

/**
 * Service to handle uploading/downloading 2FA accounts to Firebase Firestore.
 * Automatically ties data to the signed-in user's UID for security.
 */
export const CloudSync = {
  async pushAccount(account: Account) {
    const user = auth.currentUser;
    if (!user) throw new Error("Must be signed in to save accounts"); 

    try {
      // The Firestore path: users/{uid}/accounts/{accountId}
      const accRef = doc(db, `users/${user.uid}/accounts`, account.id);
      await setDoc(accRef, account);
    } catch (e: any) {
      console.warn('Failed to push account to cloud:', e);
      throw new Error(e.message ?? 'Failed to sync with cloud');
    }
  },

  async deleteAccount(accountId: string) {
    const user = auth.currentUser;
    if (!user) return; // Silent return on delete if not signed in is fine

    try {
      const accRef = doc(db, `users/${user.uid}/accounts`, accountId);
      await deleteDoc(accRef);
    } catch (e: any) {
      console.warn('Failed to delete account from cloud:', e);
      throw new Error(e.message ?? 'Failed to sync with cloud');
    }
  },

  async fetchAccounts(): Promise<Account[]> {
    const user = auth.currentUser;
    if (!user) return [];
    
    try {
      const colRef = collection(db, `users/${user.uid}/accounts`);
      const snapshot = await getDocs(colRef);
      const accounts: Account[] = [];
      
      snapshot.forEach((doc) => {
        accounts.push(doc.data() as Account);
      });
      
      return accounts;
    } catch (e: any) {
      console.warn('Failed to fetch accounts from cloud:', e);
      throw new Error(e.message ?? 'Failed to fetch from cloud');
    }
  },

  /** Bulk-upload all local accounts to Firestore (used on first sign-in migration) */
  async pushAllAccounts(accounts: Account[]) {
    const user = auth.currentUser;
    if (!user) return;

    try {
      for (const account of accounts) {
        const accRef = doc(db, `users/${user.uid}/accounts`, account.id);
        await setDoc(accRef, account);
      }
    } catch (e: any) {
      console.warn('Failed to push all accounts to cloud:', e);
      throw new Error(e.message ?? 'Failed to sync all accounts to cloud');
    }
  },
};
