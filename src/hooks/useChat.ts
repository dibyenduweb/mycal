'use client';

import { useEffect, useCallback, useRef } from 'react';
import {
  subscribeToUserChats,
  subscribeToMessages,
  subscribeToTypingStatus,
  subscribeToUnreadCounts,
  getOrCreatePrivateChat,
  sendMessage,
  markMessagesAsRead,
  setTypingStatus,
} from '@/lib/firestore';
import { useChatStore, useAuthStore } from '@/store';
import type { MessageType } from '@/types';

export function useChat() {
  const {
    chats,
    activeChatId,
    messages,
    allUsers,
    typingUsers,
    unreadCounts,
    setActiveChatId,
    setChats,
    setMessages,
    setAllUsers,
    setTypingUsers,
    setUnreadCounts,
    getActiveChat,
  } = useChatStore();

  const { user } = useAuthStore();
  const unsubscribersRef = useRef<(() => void)[]>([]);

  // Subscribe to user's chats
  useEffect(() => {
    if (!user) return;

    const unsub = subscribeToUserChats(user.uid, (chats) => {
      setChats(chats);
    });
    unsubscribersRef.current.push(unsub);

    // Subscribe to unread counts
    const unsub2 = subscribeToUnreadCounts(user.uid, (counts) => {
      setUnreadCounts(counts);
    });
    unsubscribersRef.current.push(unsub2);

    return () => {
      unsubscribersRef.current.forEach((unsub) => unsub());
      unsubscribersRef.current = [];
    };
  }, [user, setChats, setUnreadCounts]);

  // Subscribe to messages when active chat changes
  useEffect(() => {
    if (!activeChatId) return;

    const unsub = subscribeToMessages(activeChatId, (msgs) => {
      setMessages(msgs);
    });
    unsubscribersRef.current.push(unsub);

    // Subscribe to typing status
    const unsub2 = subscribeToTypingStatus(activeChatId, user?.uid || '', (typing) => {
      setTypingUsers(typing);
    });
    unsubscribersRef.current.push(unsub2);

    // Mark messages as read
    if (user) {
      markMessagesAsRead(activeChatId, user.uid).catch(() => {});
    }

    return () => {
      unsub();
      unsub2();
    };
  }, [activeChatId, user, setMessages, setTypingUsers]);

  const openChat = useCallback(
    async (otherUserId: string) => {
      if (!user) return;
      try {
        const chatId = await getOrCreatePrivateChat(user.uid, otherUserId, user, allUsers.find((u) => u.uid === otherUserId)!);
        setActiveChatId(chatId);
      } catch (error) {
        console.error('Error opening chat:', error);
      }
    },
    [user, allUsers, setActiveChatId]
  );

  const sendTextMessage = useCallback(
    async (text: string) => {
      if (!activeChatId || !user || !text.trim()) return;
      try {
        await sendMessage(activeChatId, {
          chatId: activeChatId,
          senderId: user.uid,
          text: text.trim(),
          type: 'text',
          timestamp: Date.now(),
        });
      } catch (error) {
        console.error('Error sending message:', error);
      }
    },
    [activeChatId, user]
  );

  const sendMediaMessage = useCallback(
    async (mediaURL: string, type: MessageType, mediaName?: string, fileSize?: number) => {
      if (!activeChatId || !user) return;
      try {
        await sendMessage(activeChatId, {
          chatId: activeChatId,
          senderId: user.uid,
          mediaURL,
          type,
          mediaName,
          fileSize,
          timestamp: Date.now(),
        });
      } catch (error) {
        console.error('Error sending media:', error);
      }
    },
    [activeChatId, user]
  );

  const setTyping = useCallback(
    (isTyping: boolean) => {
      if (!activeChatId || !user) return;
      setTypingStatus(activeChatId, user.uid, user.name, isTyping);
    },
    [activeChatId, user]
  );

  const getOtherUser = useCallback(() => {
    if (!user || !activeChatId) return null;
    const chat = getActiveChat();
    if (!chat) return null;
    const otherUserId = chat.participants.find((p) => p !== user.uid);
    return chat.participantDetails[otherUserId] || null;
  }, [user, activeChatId, getActiveChat]);

  return {
    chats,
    activeChatId,
    messages,
    typingUsers,
    unreadCounts,
    setActiveChatId,
    openChat,
    sendTextMessage,
    sendMediaMessage,
    setTyping,
    getOtherUser,
    getActiveChat,
  };
}
