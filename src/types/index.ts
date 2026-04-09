// ===== User Types =====
export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL: string | null;
  online: boolean;
  lastSeen: number;
  createdAt: number;
  about?: string;
}

// ===== Chat Types =====
export interface Chat {
  id: string;
  participants: string[];
  participantDetails: Record<string, ParticipantDetail>;
  type: 'private' | 'group';
  groupName?: string;
  groupPhotoURL?: string;
  createdBy?: string;
  lastMessage?: MessagePreview;
  updatedAt: number;
  createdAt: number;
}

export interface ParticipantDetail {
  name: string;
  photoURL: string | null;
  online: boolean;
  lastSeen: number;
}

export interface MessagePreview {
  text: string;
  senderId: string;
  senderName: string;
  timestamp: number;
  type: MessageType;
}

// ===== Message Types =====
export type MessageType = 'text' | 'image' | 'file' | 'video' | 'audio' | 'system';

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text?: string;
  type: MessageType;
  mediaURL?: string;
  mediaName?: string;
  fileSize?: number;
  timestamp: number;
  readBy: string[];
  replyTo?: string;
}

// ===== Call Types =====
export type CallType = 'audio' | 'video';
export type CallStatus = 'ringing' | 'calling' | 'connected' | 'ended' | 'rejected' | 'missed';

export interface Call {
  id: string;
  callerId: string;
  callerName: string;
  callerPhotoURL: string | null;
  receiverId: string;
  receiverName: string;
  receiverPhotoURL: string | null;
  type: CallType;
  status: CallStatus;
  startTime?: number;
  endTime?: number;
  duration?: number;
  offer?: RTCSessionDescriptionInit;
  answer?: RTCSessionDescriptionInit;
}

export interface CallSignal {
  type: 'offer' | 'answer' | 'ice-candidate' | 'call-ended';
  callId: string;
  callerId: string;
  receiverId: string;
  signal?: RTCSessionDescriptionInit | RTCIceCandidateInit;
  timestamp: number;
}

// ===== Typing Indicator =====
export interface TypingIndicator {
  chatId: string;
  userId: string;
  userName: string;
  isTyping: boolean;
}

// ===== Notification =====
export interface Notification {
  id: string;
  type: 'message' | 'call';
  title: string;
  body: string;
  fromUserId: string;
  fromUserName: string;
  fromUserPhotoURL: string | null;
  chatId?: string;
  callId?: string;
  timestamp: number;
  read: boolean;
}
