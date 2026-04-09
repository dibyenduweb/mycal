'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import MessageList from './MessageList';
import { useChat } from '@/hooks/useChat';
import { useWebRTC } from '@/hooks/useWebRTC';
import { useAuthStore, useChatStore } from '@/store';
import { uploadFile } from '@/lib/firestore';
import { getInitials, formatLastSeen } from '@/lib/utils-chat';
import {
  ArrowLeft,
  Phone,
  Video,
  Smile,
  Paperclip,
  Send,
  MessageCircle,
} from 'lucide-react';
import type { MessageType } from '@/types';

interface ChatWindowProps {
  onBack: () => void;
}

export default function ChatWindow({ onBack }: ChatWindowProps) {
  const { user } = useAuthStore();
  const currentUserId = user?.uid || '';
  const { activeChatId, messages, typingUsers, setActiveChatId } = useChatStore();

  const {
    sendTextMessage,
    sendMediaMessage,
    setTyping,
    getOtherUser,
  } = useChat();

  const { makeCall } = useWebRTC();

  const [messageText, setMessageText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const otherUser = getOtherUser();

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
  }, [messageText]);

  // Handle typing indicator
  const handleTextChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setMessageText(e.target.value);
      setTyping(true);

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        setTyping(false);
      }, 3000);
    },
    [setTyping]
  );

  // Handle send text message
  const handleSend = useCallback(async () => {
    if (!messageText.trim()) return;
    await sendTextMessage(messageText.trim());
    setMessageText('');
    setTyping(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [messageText, sendTextMessage, setTyping]);

  // Handle keyboard send (Enter to send, Shift+Enter for newline)
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  // Handle file upload
  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !activeChatId) return;

      setIsUploading(true);
      try {
        let fileType: MessageType = 'file';
        if (file.type.startsWith('image/')) fileType = 'image';
        else if (file.type.startsWith('video/')) fileType = 'video';
        else if (file.type.startsWith('audio/')) fileType = 'audio';

        const path = `chats/${activeChatId}/${Date.now()}_${file.name}`;
        const mediaURL = await uploadFile(file, path);
        await sendMediaMessage(mediaURL, fileType, file.name, file.size);
      } catch (error) {
        console.error('Error uploading file:', error);
      } finally {
        setIsUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    },
    [activeChatId, sendMediaMessage]
  );

  // No chat selected - empty state
  if (!activeChatId || !otherUser) {
    return (
      <div className="flex flex-col h-full bg-gray-100">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center px-4">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
              <MessageCircle className="h-10 w-10 text-emerald-500" />
            </div>
            <h2 className="text-xl font-semibold text-gray-700 mb-2">ConnectX</h2>
            <p className="text-sm text-gray-500 max-w-sm">
              Select a chat to start messaging
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isOnline = otherUser.online;
  const onlineText = isOnline ? 'online' : formatLastSeen(otherUser.lastSeen);

  const handleBack = () => {
    setActiveChatId(null);
    onBack();
  };

  return (
    <div className="flex flex-col h-full bg-gray-100">
      {/* Header */}
      <div className="flex items-center justify-between px-3 sm:px-4 py-2.5 bg-white border-b border-gray-200 shadow-sm shrink-0">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Back button (mobile) */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
            className="shrink-0 h-9 w-9 rounded-full text-gray-600 hover:bg-gray-100 md:hidden"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <div className="relative shrink-0">
            <Avatar className="h-10 w-10 ring-1 ring-gray-200">
              <AvatarImage src={otherUser.photoURL || undefined} alt={otherUser.name} className="object-cover" />
              <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white text-sm font-semibold">
                {getInitials(otherUser.name)}
              </AvatarFallback>
            </Avatar>
            <span
              className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
                isOnline ? 'bg-emerald-500' : 'bg-gray-400'
              }`}
            />
          </div>

          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-semibold text-gray-900 truncate">{otherUser.name}</h2>
            <p className={`text-xs ${isOnline ? 'text-emerald-600' : 'text-gray-500'}`}>
              {onlineText}
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-0.5 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-700"
            onClick={() => {
              const chat = useChatStore.getState().getActiveChat();
              if (chat) {
                const otherId = chat.participants.find((p) => p !== currentUserId);
                if (otherId) makeCall(otherId, 'audio');
              }
            }}
            title="Voice call"
          >
            <Phone className="h-4.5 w-4.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-700"
            onClick={() => {
              const chat = useChatStore.getState().getActiveChat();
              if (chat) {
                const otherId = chat.participants.find((p) => p !== currentUserId);
                if (otherId) makeCall(otherId, 'video');
              }
            }}
            title="Video call"
          >
            <Video className="h-4.5 w-4.5" />
          </Button>
        </div>
      </div>

      {/* Messages Area */}
      <div
        className="flex-1 min-h-0"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      >
        <MessageList
          messages={messages}
          currentUserId={currentUserId}
          typingUsers={typingUsers}
          getOtherUser={getOtherUser}
        />
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 shrink-0">
        <div className="flex items-end gap-2 px-3 sm:px-4 py-2.5">
          {/* Emoji button */}
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 h-10 w-10 rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          >
            <Smile className="h-5 w-5" />
          </Button>

          {/* File attachment */}
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 h-10 w-10 rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-700"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            <Paperclip className="h-5 w-5" />
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar"
            onChange={handleFileSelect}
          />

          {/* Text input */}
          <div className="flex-1 min-w-0">
            <textarea
              ref={textareaRef}
              value={messageText}
              onChange={handleTextChange}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              rows={1}
              className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-colors max-h-[120px] leading-relaxed"
            />
          </div>

          {/* Send button */}
          <Button
            size="icon"
            className={`shrink-0 h-10 w-10 rounded-full transition-all duration-200 ${
              messageText.trim()
                ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/25'
                : 'bg-gray-100 text-gray-400 hover:bg-gray-100 hover:text-gray-400'
            }`}
            onClick={handleSend}
            disabled={!messageText.trim() || isUploading}
          >
            {isUploading ? (
              <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <Send className="h-4.5 w-4.5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
