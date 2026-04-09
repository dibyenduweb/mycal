import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  addDoc,
  DocumentSnapshot,
  QuerySnapshot,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage } from './firebase';
import type { UserProfile, Chat, Message, Call, CallSignal, TypingIndicator } from '@/types';

// ===== User Operations =====

export async function createUserProfile(user: {
  uid: string;
  name: string;
  email: string;
  photoURL?: string | null;
}): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  const { uid, name, email, photoURL } = user;
  await setDoc(userRef, {
    uid,
    name,
    email,
    photoURL: photoURL || null,
    online: true,
    lastSeen: Date.now(),
    createdAt: Date.now(),
    about: 'Hey there! I am using ConnectX',
  });
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const userRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) return null;
  return userSnap.data() as UserProfile;
}

export async function updateUserProfile(uid: string, data: Partial<UserProfile>): Promise<void> {
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, { ...data, lastSeen: Date.now() });
}

export async function updateUserOnlineStatus(uid: string, online: boolean): Promise<void> {
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    online,
    lastSeen: online ? Date.now() : Date.now(),
  });
}

export async function searchUsers(searchTerm: string, currentUserId: string): Promise<UserProfile[]> {
  const q = query(collection(db, 'users'));
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map((doc) => doc.data() as UserProfile)
    .filter(
      (u) =>
        u.uid !== currentUserId &&
        (u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          u.email.toLowerCase().includes(searchTerm.toLowerCase()))
    );
}

export function subscribeToAllUsers(callback: (users: UserProfile[]) => void): () => void {
  const q = query(collection(db, 'users'), orderBy('name'));
  return onSnapshot(q, (snapshot: QuerySnapshot) => {
    const users = snapshot.docs.map((doc) => doc.data() as UserProfile);
    callback(users);
  });
}

export function subscribeToUserPresence(uid: string, callback: (online: boolean, lastSeen: number) => void): () => void {
  const userRef = doc(db, 'users', uid);
  return onSnapshot(userRef, (snapshot: DocumentSnapshot) => {
    if (snapshot.exists()) {
      const data = snapshot.data() as UserProfile;
      callback(data.online, data.lastSeen);
    }
  });
}

// ===== Chat Operations =====

export async function getOrCreatePrivateChat(
  currentUserId: string,
  otherUserId: string,
  currentUserProfile: UserProfile,
  otherUserProfile: UserProfile
): Promise<string> {
  // Check if chat already exists
  const chatsRef = collection(db, 'chats');
  const q = query(
    chatsRef,
    where('participants', 'array-contains', currentUserId),
    where('type', '==', 'private')
  );
  const snapshot = await getDocs(q);

  for (const chatDoc of snapshot.docs) {
    const chatData = chatDoc.data() as Chat;
    if (chatData.participants.includes(otherUserId)) {
      return chatDoc.id;
    }
  }

  // Create new chat
  const newChatRef = doc(chatsRef);
  const chatData: Chat = {
    id: newChatRef.id,
    participants: [currentUserId, otherUserId],
    participantDetails: {
      [currentUserId]: {
        name: currentUserProfile.name,
        photoURL: currentUserProfile.photoURL,
        online: currentUserProfile.online,
        lastSeen: currentUserProfile.lastSeen,
      },
      [otherUserId]: {
        name: otherUserProfile.name,
        photoURL: otherUserProfile.photoURL,
        online: otherUserProfile.online,
        lastSeen: otherUserProfile.lastSeen,
      },
    },
    type: 'private',
    updatedAt: Date.now(),
    createdAt: Date.now(),
  };

  await setDoc(newChatRef, chatData);
  return newChatRef.id;
}

export function subscribeToUserChats(uid: string, callback: (chats: Chat[]) => void): () => void {
  const q = query(
    collection(db, 'chats'),
    where('participants', 'array-contains', uid),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(q, (snapshot: QuerySnapshot) => {
    const chats = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Chat));
    callback(chats);
  });
}

// ===== Message Operations =====

export async function sendMessage(
  chatId: string,
  message: Omit<Message, 'id' | 'readBy'>
): Promise<string> {
  const messagesRef = collection(db, 'chats', chatId, 'messages');
  const messageRef = await addDoc(messagesRef, {
    ...message,
    readBy: [message.senderId],
  });

  // Update chat's last message
  const chatRef = doc(db, 'chats', chatId);
  await updateDoc(chatRef, {
    lastMessage: {
      text: message.text || `[${message.type}]`,
      senderId: message.senderId,
      senderName: '',
      timestamp: message.timestamp,
      type: message.type,
    },
    updatedAt: message.timestamp,
  });

  return messageRef.id;
}

export function subscribeToMessages(
  chatId: string,
  callback: (messages: Message[]) => void
): () => void {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('timestamp', 'asc')
  );
  return onSnapshot(q, (snapshot: QuerySnapshot) => {
    const messages = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Message));
    callback(messages);
  });
}

export async function markMessagesAsRead(chatId: string, userId: string): Promise<void> {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('timestamp', 'desc'),
    limit(50)
  );
  const snapshot = await getDocs(q);
  const batch = writeBatch(db);

  snapshot.docs.forEach((doc) => {
    const message = doc.data() as Message;
    if (!message.readBy.includes(userId)) {
      batch.update(doc.ref, { readBy: [...message.readBy, userId] });
    }
  });

  await batch.commit();
}

// ===== Typing Indicator =====

export async function setTypingStatus(chatId: string, userId: string, userName: string, isTyping: boolean): Promise<void> {
  const typingRef = doc(db, 'chats', chatId, 'typing', userId);
  if (isTyping) {
    await setDoc(typingRef, { chatId, userId, userName, isTyping: true, timestamp: Date.now() });
    // Auto-clear after 3 seconds
    setTimeout(async () => {
      await setDoc(typingRef, { isTyping: false, timestamp: Date.now() }, { merge: true });
    }, 3000);
  } else {
    await setDoc(typingRef, { isTyping: false, timestamp: Date.now() }, { merge: true });
  }
}

export function subscribeToTypingStatus(
  chatId: string,
  currentUserId: string,
  callback: (typingUsers: TypingIndicator[]) => void
): () => void {
  const q = query(collection(db, 'chats', chatId, 'typing'));
  return onSnapshot(q, (snapshot: QuerySnapshot) => {
    const typingUsers: TypingIndicator[] = [];
    snapshot.docs.forEach((doc) => {
      const data = doc.data() as TypingIndicator;
      if (data.isTyping && data.userId !== currentUserId) {
        typingUsers.push(data);
      }
    });
    callback(typingUsers);
  });
}

// ===== Call Operations =====

export async function initiateCall(call: Omit<Call, 'id'>): Promise<string> {
  const callRef = doc(collection(db, 'calls'));
  await setDoc(callRef, { ...call, id: callRef.id });
  return callRef.id;
}

export function subscribeToIncomingCalls(
  userId: string,
  callback: (call: Call) => void
): () => void {
  const q = query(
    collection(db, 'calls'),
    where('receiverId', '==', userId),
    where('status', '==', 'ringing'),
    orderBy('startTime', 'desc'),
    limit(1)
  );
  return onSnapshot(q, (snapshot: QuerySnapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'added') {
        callback({ id: change.doc.id, ...change.doc.data() } as Call);
      }
    });
  });
}

export async function updateCallStatus(callId: string, status: Call['status']): Promise<void> {
  const callRef = doc(db, 'calls', callId);
  await updateDoc(callRef, { status, endTime: status === 'ended' ? Date.now() : undefined });
}

export async function updateCallWithAnswer(callId: string, answer: RTCSessionDescriptionInit): Promise<void> {
  const callRef = doc(db, 'calls', callId);
  await updateDoc(callRef, { answer });
}

export async function updateCallWithOffer(callId: string, offer: RTCSessionDescriptionInit): Promise<void> {
  const callRef = doc(db, 'calls', callId);
  await updateDoc(callRef, { offer });
}

export function subscribeToCallUpdates(
  callId: string,
  callback: (call: Call) => void
): () => void {
  const callRef = doc(db, 'calls', callId);
  return onSnapshot(callRef, (snapshot: DocumentSnapshot) => {
    if (snapshot.exists()) {
      callback({ id: snapshot.id, ...snapshot.data() } as Call);
    }
  });
}

// ===== Call Signaling =====

export function sendCallSignal(signal: Omit<CallSignal, 'id' | 'timestamp'>): Promise<void> {
  return new Promise(async (resolve, reject) => {
    try {
      await setDoc(doc(collection(db, 'signals')), {
        ...signal,
        timestamp: Date.now(),
      });
      resolve();
    } catch (e) {
      reject(e);
    }
  });
}

export function subscribeToCallSignals(
  userId: string,
  callId: string,
  callback: (signal: CallSignal) => void
): () => void {
  const q = query(
    collection(db, 'signals'),
    where('callId', '==', callId)
  );
  return onSnapshot(q, (snapshot: QuerySnapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'added') {
        const signal = { id: change.doc.id, ...change.doc.data() } as CallSignal;
        // Only process signals meant for this user
        if (signal.receiverId === userId || signal.callerId === userId) {
          callback(signal);
          // Clean up the signal after processing
          deleteDoc(change.doc.ref).catch(() => {});
        }
      }
    });
  });
}

// ===== File Upload =====

export async function uploadFile(file: File, path: string): Promise<string> {
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

// ===== Unread Count =====

export function subscribeToUnreadCounts(
  userId: string,
  callback: (counts: Record<string, number>) => void
): () => void {
  const q = query(
    collection(db, 'chats'),
    where('participants', 'array-contains', userId)
  );
  return onSnapshot(q, (snapshot: QuerySnapshot) => {
    const counts: Record<string, number> = {};
    const promises = snapshot.docs.map(async (chatDoc) => {
      const chatId = chatDoc.id;
      const msgsQ = query(
        collection(db, 'chats', chatId, 'messages'),
        orderBy('timestamp', 'desc'),
        limit(50)
      );
      const msgsSnap = await getDocs(msgsQ);
      let count = 0;
      msgsSnap.docs.forEach((msgDoc) => {
        const msg = msgDoc.data() as Message;
        if (!msg.readBy.includes(userId) && msg.senderId !== userId) {
          count++;
        }
      });
      counts[chatId] = count;
    });
    Promise.all(promises).then(() => callback(counts));
  });
}
