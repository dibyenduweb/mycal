import { create } from 'zustand';
import type { UserProfile, Chat, Message, Call, TypingIndicator, CallType, CallStatus } from '@/types';

// ===== Auth Store =====
interface AuthState {
  user: UserProfile | null;
  firebaseUser: { uid: string; email: string | null; displayName: string | null; photoURL: string | null } | null;
  loading: boolean;
  setUser: (user: UserProfile | null) => void;
  setFirebaseUser: (user: { uid: string; email: string | null; displayName: string | null; photoURL: string | null } | null) => void;
  setLoading: (loading: boolean) => void;
  reset: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  firebaseUser: null,
  loading: true,
  setUser: (user) => set({ user }),
  setFirebaseUser: (firebaseUser) => set({ firebaseUser }),
  setLoading: (loading) => set({ loading }),
  reset: () => set({ user: null, firebaseUser: null, loading: false }),
}));

// ===== Chat Store =====
interface ChatState {
  chats: Chat[];
  activeChatId: string | null;
  messages: Message[];
  allUsers: UserProfile[];
  typingUsers: TypingIndicator[];
  unreadCounts: Record<string, number>;
  searchQuery: string;
  setActiveChatId: (chatId: string | null) => void;
  setChats: (chats: Chat[]) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  setAllUsers: (users: UserProfile[]) => void;
  setTypingUsers: (typingUsers: TypingIndicator[]) => void;
  setUnreadCounts: (counts: Record<string, number>) => void;
  setSearchQuery: (query: string) => void;
  getActiveChat: () => Chat | null;
  reset: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  chats: [],
  activeChatId: null,
  messages: [],
  allUsers: [],
  typingUsers: [],
  unreadCounts: {},
  searchQuery: '',
  setActiveChatId: (chatId) => set({ activeChatId: chatId, messages: [] }),
  setChats: (chats) => set({ chats }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  setAllUsers: (users) => set({ allUsers: users }),
  setTypingUsers: (typingUsers) => set({ typingUsers }),
  setUnreadCounts: (counts) => set({ unreadCounts: counts }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  getActiveChat: () => {
    const { chats, activeChatId } = get();
    return chats.find((c) => c.id === activeChatId) || null;
  },
  reset: () =>
    set({
      chats: [],
      activeChatId: null,
      messages: [],
      allUsers: [],
      typingUsers: [],
      unreadCounts: {},
      searchQuery: '',
    }),
}));

// ===== Call Store =====
interface CallState {
  isInCall: boolean;
  callId: string | null;
  callType: CallType | null;
  callStatus: CallStatus;
  isMuted: boolean;
  isCameraOff: boolean;
  isSpeakerOn: boolean;
  incomingCall: Call | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  setInCall: (isInCall: boolean) => void;
  setCallId: (callId: string | null) => void;
  setCallType: (callType: CallType | null) => void;
  setCallStatus: (callStatus: CallStatus) => void;
  setIsMuted: (isMuted: boolean) => void;
  setIsCameraOff: (isCameraOff: boolean) => void;
  setIsSpeakerOn: (isSpeakerOn: boolean) => void;
  setIncomingCall: (call: Call | null) => void;
  setLocalStream: (stream: MediaStream | null) => void;
  setRemoteStream: (stream: MediaStream | null) => void;
  resetCall: () => void;
}

export const useCallStore = create<CallState>((set) => ({
  isInCall: false,
  callId: null,
  callType: null,
  callStatus: 'calling',
  isMuted: false,
  isCameraOff: false,
  isSpeakerOn: true,
  incomingCall: null,
  localStream: null,
  remoteStream: null,
  setInCall: (isInCall) => set({ isInCall }),
  setCallId: (callId) => set({ callId }),
  setCallType: (callType) => set({ callType }),
  setCallStatus: (callStatus) => set({ callStatus }),
  setIsMuted: (isMuted) => set({ isMuted }),
  setIsCameraOff: (isCameraOff) => set({ isCameraOff }),
  setIsSpeakerOn: (isSpeakerOn) => set({ isSpeakerOn }),
  setIncomingCall: (call) => set({ incomingCall: call }),
  setLocalStream: (stream) => set({ localStream: stream }),
  setRemoteStream: (stream) => set({ remoteStream: stream }),
  resetCall: () =>
    set({
      isInCall: false,
      callId: null,
      callType: null,
      callStatus: 'calling',
      isMuted: false,
      isCameraOff: false,
      isSpeakerOn: true,
      localStream: null,
      remoteStream: null,
    }),
}));
