'use client';

import React, { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollArea } from '@/components/ui/scroll-area';
import MessageBubble from './MessageBubble';
import type { Message, TypingIndicator, ParticipantDetail } from '@/types';

interface MessageListProps {
  messages: Message[];
  currentUserId: string;
  typingUsers: TypingIndicator[];
  getOtherUser: () => ParticipantDetail | null;
}

function isSameDay(ts1: number, ts2: number): boolean {
  const d1 = new Date(ts1);
  const d2 = new Date(ts2);
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

function formatDateSeparator(timestamp: number): string {
  const now = new Date();
  const date = new Date(timestamp);
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return date.toLocaleDateString([], { weekday: 'long' });

  return date.toLocaleDateString([], {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default function MessageList({
  messages,
  currentUserId,
  typingUsers,
  getOtherUser,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const prevMessageCountRef = useRef(messages.length);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const scrollEl = container.querySelector('[data-radix-scroll-area-viewport]');
    if (!scrollEl) return;

    const isNearBottom =
      scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight < 120;

    // Always scroll if messages count increased (new message)
    if (messages.length > prevMessageCountRef.current || isNearBottom) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }

    prevMessageCountRef.current = messages.length;
  }, [messages.length, messages[messages.length - 1]?.id]);

  // Also scroll to bottom on initial load
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'instant' });
  }, []);

  const otherUser = getOtherUser();
  const activeTypingUsers = typingUsers.filter((t) => t.isTyping);

  // Group messages and compute display props
  const messagesWithMeta = messages.map((msg, idx) => {
    const prevMsg = idx > 0 ? messages[idx - 1] : null;
    const nextMsg = idx < messages.length - 1 ? messages[idx + 1] : null;

    const isOwn = msg.senderId === currentUserId;
    const isFirstInGroup =
      !prevMsg ||
      prevMsg.senderId !== msg.senderId ||
      msg.type === 'system' ||
      (msg.timestamp - prevMsg.timestamp > 60000); // > 1 min gap
    const isLastInGroup =
      !nextMsg ||
      nextMsg.senderId !== msg.senderId ||
      nextMsg.type === 'system' ||
      (nextMsg.timestamp - msg.timestamp > 60000);

    // Show avatar for received messages (first in group)
    const showAvatar = !isOwn && isFirstInGroup;

    return {
      message: msg,
      isOwn,
      showAvatar,
      senderName: otherUser?.name,
      senderPhoto: otherUser?.photoURL,
      isGroupedWithPrev: !isFirstInGroup,
      isGroupedWithNext: !isLastInGroup,
    };
  });

  // Insert date separators
  const elements: React.ReactNode[] = [];
  let lastDateTs = 0;

  for (let i = 0; i < messagesWithMeta.length; i++) {
    const { message, ...meta } = messagesWithMeta[i];

    // Date separator
    if (!isSameDay(message.timestamp, lastDateTs)) {
      lastDateTs = message.timestamp;
      elements.push(
        <div key={`date-${message.id}`} className="flex justify-center py-3 px-4">
          <span className="bg-white/90 backdrop-blur-sm text-gray-500 text-xs font-medium px-3 py-1.5 rounded-full shadow-sm">
            {formatDateSeparator(message.timestamp)}
          </span>
        </div>
      );
    }

    elements.push(
      <MessageBubble
        key={message.id}
        message={message}
        {...meta}
      />
    );
  }

  return (
    <ScrollArea className="flex-1 h-full" ref={scrollRef}>
      <div className="flex flex-col min-h-full py-2">
        {elements.length === 0 && (
          <div className="flex-1 flex items-center justify-center py-16">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
                <svg className="h-8 w-8 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <p className="text-gray-500 text-sm font-medium">No messages yet</p>
              <p className="text-gray-400 text-xs mt-1">Say hi! 👋</p>
            </div>
          </div>
        )}

        {elements}

        {/* Typing indicator */}
        <AnimatePresence>
          {activeTypingUsers.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              className="flex items-end gap-2 px-3 sm:px-4 mt-1"
            >
              {otherUser && (
                <div className="w-8 flex-shrink-0">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center ring-1 ring-white shadow-sm">
                    <span className="text-white text-xs font-semibold">
                      {otherUser.name?.charAt(0)?.toUpperCase() || '?'}
                    </span>
                  </div>
                </div>
              )}
              <div className="bg-white rounded-2xl rounded-bl-sm px-4 py-2.5 shadow-sm">
                <div className="flex items-center gap-1">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="inline-block h-2 w-2 rounded-full bg-gray-400"
                      animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                      transition={{
                        duration: 0.8,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: i * 0.15,
                      }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  );
}
