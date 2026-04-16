import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signInAnonymously } from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, limit, collection, query, where, getDocs, deleteDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'admin' | 'lecturer' | 'student';
  registrationNumber?: string;
  gender?: 'Male' | 'Female' | 'Other';
  contact?: string;
  password?: string; // Stored for admin visibility as requested
  school?: string;
  department?: string;
  createdAt?: any;
  status: 'pending' | 'active';
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAuthReady: boolean;
  signIn: () => Promise<void>;
  signInWithRegNumber: (regNumber: string, password?: string) => Promise<void>;
  register: (data: Omit<UserProfile, 'uid'>) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  registerUserByAdmin: (data: Omit<UserProfile, 'uid'>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        try {
          // 1. Try to find user by 'uid' field first (most reliable for linked accounts)
          const q = query(collection(db, 'users'), where('uid', '==', user.uid), limit(1));
          const querySnapshot = await getDocs(q);
          
          if (!querySnapshot.empty) {
            setProfile(querySnapshot.docs[0].data() as UserProfile);
            setLoading(false);
            setIsAuthReady(true);
            return;
          }

          // 2. Fallback: Try to get by ID (for Google sign-in or direct ID matches)
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          
          if (userDoc.exists()) {
            setProfile(userDoc.data() as UserProfile);
          } else if (!user.isAnonymous) {
            // Only auto-create profiles for non-anonymous users (e.g. Google Sign-in)
            const isAdminEmail = user.email === 'abrahamsande256@gmail.com';
            const newProfile: UserProfile = {
              uid: user.uid,
              email: user.email || '',
              displayName: user.displayName || 'User',
              photoURL: user.photoURL || '',
              role: isAdminEmail ? 'admin' : 'student',
              status: isAdminEmail ? 'active' : 'pending',
            };
            await setDoc(doc(db, 'users', user.uid), newProfile);
            setProfile(newProfile);
          } else {
            // For anonymous users who don't have a profile yet, 
            // we wait for the signInWithRegNumber to link them.
            console.log('Anonymous user detected without profile, waiting for link...');
          }
        } catch (error) {
          console.error('Error in onAuthStateChanged profile fetch:', error);
          handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
      setIsAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const signIn = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      // Check if it's a school email or admin
      const isSchoolEmail = user.email?.endsWith('@studmc.kiu.ac.ug');
      const isAdminEmail = user.email === 'abrahamsande256@gmail.com';
      const defaultRole = isAdminEmail ? 'admin' : 'student'; 

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        const newProfile: UserProfile = {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || 'User',
          photoURL: user.photoURL || '',
          role: defaultRole as any,
          status: isAdminEmail ? 'active' : 'pending', // Google sign-in users also need verification unless admin
        };
        await setDoc(doc(db, 'users', user.uid), newProfile);
        setProfile(newProfile);
      } else {
        setProfile(userDoc.data() as UserProfile);
      }
    } catch (error: any) {
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        console.log('Sign-in cancelled by user.');
      } else {
        console.error('Sign in error:', error);
        throw error;
      }
    }
  };

  const signInWithRegNumber = async (regNumber: string, password?: string) => {
    try {
      setLoading(true);
      console.log('Attempting login for:', regNumber);
      
      // 1. Sign in anonymously first to satisfy "isAuthenticated()" rules
      // This allows us to query the users collection.
      let tempUser;
      try {
        const authResult = await signInAnonymously(auth);
        tempUser = authResult.user;
        console.log('Temporary anonymous sign-in successful');
      } catch (authErr: any) {
        console.error('Anonymous sign-in failed:', authErr);
        throw authErr; // Throw original error to catch specific codes like unauthorized-domain
      }

      // 2. Find user in Firestore by regNumber
      const q = query(
        collection(db, 'users'), 
        where('registrationNumber', '==', regNumber),
        limit(1)
      );
      
      let querySnapshot;
      try {
        querySnapshot = await getDocs(q);
      } catch (err: any) {
        console.error('Firestore query failed:', err);
        if (err.message.includes('index')) {
          throw new Error('Database index required. Please contact the developer.');
        }
        throw err;
      }

      if (querySnapshot.empty) {
        console.warn('No user found with those credentials');
        // Sign out if login failed to clean up the anonymous session
        await auth.signOut();
        throw new Error('Invalid registration number or password.');
      }

      const userData = querySnapshot.docs[0].data() as UserProfile;
      const oldDocRef = querySnapshot.docs[0].ref;
      
      if (userData.password !== password) {
        await auth.signOut();
        throw new Error('Invalid registration number or password.');
      }
      
      if (userData.status === 'pending') {
        await auth.signOut();
        throw new Error('Your account is pending verification by the admin. Please try again later.');
      }

      // 3. Link the anonymous UID to this user document first
      // This allows the subsequent delete/create to be authorized by the 'uid' field
      await updateDoc(oldDocRef, { 
        uid: tempUser.uid,
        password: password 
      });
      console.log('UID linked to profile successfully');

      // 4. Move the document to have the UID as the ID if it's not already
      // This ensures that isAdmin() in security rules works correctly (it looks up by ID)
      if (oldDocRef.id !== tempUser.uid) {
        const newUserRef = doc(db, 'users', tempUser.uid);
        await setDoc(newUserRef, { 
          ...userData,
          uid: tempUser.uid,
          password: password 
        });
        await deleteDoc(oldDocRef);
        console.log('Document moved to UID-based ID');
      }

      // 5. Update the profile state
      setProfile({ ...userData, uid: tempUser.uid });
      setUser(tempUser);
    } catch (error: any) {
      console.error('Sign in with reg number error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (data: Omit<UserProfile, 'uid'>) => {
    try {
      setLoading(true);
      // 1. Sign in anonymously to get a UID
      const authResult = await signInAnonymously(auth);
      const newUser = authResult.user;

      // 2. Create profile in Firestore
      const profileData: UserProfile = {
        ...data,
        uid: newUser.uid,
        photoURL: data.photoURL || '',
        status: data.role === 'student' ? 'active' : 'pending', // Students auto-verified, others pending
      };

      await setDoc(doc(db, 'users', newUser.uid), profileData);
      
      // 3. Notify admins if verification is required
      if (profileData.status === 'pending') {
        await addDoc(collection(db, 'notifications'), {
          targetRole: 'admin',
          title: 'New Verification Request',
          message: `${profileData.displayName} has registered as a ${profileData.role} and requires verification.`,
          type: 'info',
          read: false,
          createdAt: serverTimestamp(),
          link: '/dashboard'
        });
      }

      setProfile(profileData);
      setUser(newUser);
    } catch (error: any) {
      console.error('Registration error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const registerUserByAdmin = async (data: Omit<UserProfile, 'uid'>) => {
    if (profile?.role !== 'admin') throw new Error('Only admins can register users.');
    
    try {
      const { collection, addDoc } = await import('firebase/firestore');
      // Create a dummy UID or use the reg number as ID
      const userRef = doc(db, 'users', data.registrationNumber || Date.now().toString());
      await setDoc(userRef, {
        ...data,
        uid: data.registrationNumber,
        photoURL: '',
        email: `${data.registrationNumber}@kiu.ac.ug`
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'users');
    }
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    try {
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, { ...profile, ...data }, { merge: true });
      setProfile(prev => prev ? { ...prev, ...data } : null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      profile, 
      loading, 
      isAuthReady, 
      signIn, 
      signInWithRegNumber,
      register,
      signOut: () => auth.signOut(),
      updateProfile,
      registerUserByAdmin
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
