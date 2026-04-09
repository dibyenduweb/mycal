import type { Chat } from '@/types';

/**
 * Format timestamp to a readable time string for chat list items.
 * Returns "HH:MM" for today, "Yesterday" for yesterday, or a date string for older.
 */
export function formatTime(timestamp: number): string {
  const now = new Date();
  const date = new Date(timestamp);
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return date.toLocaleDateString([], { weekday: 'short' });
  } else {
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
}

/**
 * Format last seen timestamp to a human-readable string.
 */
export function formatLastSeen(timestamp: number): string {
  const now = Date.now();
  const diffSeconds = Math.floor((now - timestamp) / 1000);

  if (diffSeconds < 60) {
    return 'last seen just now';
  } else if (diffSeconds < 3600) {
    const minutes = Math.floor(diffSeconds / 60);
    return `last seen ${minutes} min ago`;
  } else if (diffSeconds < 86400) {
    return `last seen ${new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}`;
  } else {
    return `last seen ${new Date(timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
  }
}

/**
 * Format message timestamp to "HH:MM AM/PM".
 */
export function formatMessageTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Format file size in bytes to human readable string.
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const size = parseFloat((bytes / Math.pow(k, i)).toFixed(1));

  return `${size} ${units[i]}`;
}

/**
 * Format duration in seconds to "MM:SS" or "HH:MM:SS".
 */
export function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hrs > 0) {
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Get the display name of a chat (other user's name for private chat, group name for group).
 */
export function getChatName(chat: Chat, userId: string): string {
  if (chat.type === 'group') {
    return chat.groupName || 'Group Chat';
  }
  const otherUserId = chat.participants.find((p) => p !== userId);
  if (otherUserId && chat.participantDetails[otherUserId]) {
    return chat.participantDetails[otherUserId].name;
  }
  return 'Unknown User';
}

/**
 * Get the photo URL of the other user in a private chat.
 */
export function getChatPhoto(chat: Chat, userId: string): string | null {
  if (chat.type === 'group') {
    return chat.groupPhotoURL || null;
  }
  const otherUserId = chat.participants.find((p) => p !== userId);
  if (otherUserId && chat.participantDetails[otherUserId]) {
    return chat.participantDetails[otherUserId].photoURL;
  }
  return null;
}

/**
 * Get initials from a name string for avatar fallback.
 */
export function getInitials(name: string): string {
  if (!name || !name.trim()) return '?';

  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}
