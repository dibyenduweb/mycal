'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Check, CheckCheck, File, Image as ImageIcon } from 'lucide-react';
import { formatMessageTime, formatFileSize, getInitials } from '@/lib/utils-chat';
import type { Message } from '@/types';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  showAvatar: boolean;
  senderName?: string;
  senderPhoto?: string | null;
  isGroupedWithPrev?: boolean;
  isGroupedWithNext?: boolean;
}

export default function MessageBubble({
  message,
  isOwn,
  showAvatar,
  senderName,
  senderPhoto,
  isGroupedWithPrev = false,
  isGroupedWithNext = false,
}: MessageBubbleProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);

  // System messages are centered and styled differently
  if (message.type === 'system') {
    return (
      <div className="flex justify-center py-2 px-4">
        <span className="bg-white/80 backdrop-blur-sm text-gray-500 text-xs px-3 py-1.5 rounded-full shadow-sm">
          {message.text}
        </span>
      </div>
    );
  }

  const isRead = message.readBy.length >= 2;
  const renderContent = () => {
    switch (message.type) {
      case 'text':
        return (
          <p className="text-sm text-gray-800 whitespace-pre-wrap break-words leading-relaxed">
            {message.text}
          </p>
        );

      case 'image':
        return (
          <div className="space-y-1">
            <div
              className="relative cursor-pointer overflow-hidden rounded-xl min-h-[120px] max-w-[280px]"
              onClick={() => message.mediaURL && setShowFullImage(true)}
            >
              {!imageLoaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-200 rounded-xl">
                  <div className="flex flex-col items-center gap-2">
                    <ImageIcon className="h-8 w-8 text-gray-400" />
                    <span className="text-xs text-gray-400">Loading image...</span>
                  </div>
                </div>
              )}
              {message.mediaURL && (
                <img
                  src={message.mediaURL}
                  alt={message.mediaName || 'Image'}
                  className={`w-full object-cover rounded-xl transition-opacity duration-300 ${
                    imageLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                  onLoad={() => setImageLoaded(true)}
                />
              )}
            </div>
            {message.mediaName && (
              <p className="text-xs text-gray-500 truncate max-w-[280px]">{message.mediaName}</p>
            )}
          </div>
        );

      case 'file':
        return (
          <div className="flex items-center gap-3 p-2 rounded-xl bg-white/50 min-w-[200px]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100">
              <File className="h-5 w-5 text-emerald-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-800 truncate">{message.mediaName || 'File'}</p>
              <p className="text-xs text-gray-500">
                {message.fileSize ? formatFileSize(message.fileSize) : 'Unknown size'}
              </p>
            </div>
          </div>
        );

      case 'video':
        return (
          <div className="flex items-center gap-3 p-2 rounded-xl bg-white/50 min-w-[200px]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100">
              <svg className="h-5 w-5 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-800 truncate">{message.mediaName || 'Video'}</p>
              <p className="text-xs text-gray-500">
                {message.fileSize ? formatFileSize(message.fileSize) : 'Video message'}
              </p>
            </div>
          </div>
        );

      case 'audio':
        return (
          <div className="flex items-center gap-3 p-2 rounded-xl bg-white/50 min-w-[160px]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-100">
              <svg className="h-5 w-5 text-purple-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-800">Audio message</p>
              <p className="text-xs text-gray-500">
                {message.fileSize ? formatFileSize(message.fileSize) : 'Audio'}
              </p>
            </div>
          </div>
        );

      default:
        return (
          <p className="text-sm text-gray-800">{message.text || 'Unsupported message'}</p>
        );
    }
  };

  // Determine bubble corner rounding
  const bubbleRadius = isOwn
    ? `rounded-2xl ${!isGroupedWithPrev ? 'rounded-tr-sm' : ''} ${!isGroupedWithNext ? 'rounded-br-sm' : ''}`
    : `rounded-2xl ${!isGroupedWithPrev ? 'rounded-tl-sm' : ''} ${!isGroupedWithNext ? 'rounded-bl-sm' : ''}`;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 4, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
        className={`flex gap-2 px-3 sm:px-4 ${isOwn ? 'flex-row-reverse' : 'flex-row'} ${
          !isGroupedWithPrev ? 'mt-2' : 'mt-0.5'
        }`}
      >
        {/* Avatar for received messages */}
        {!isOwn && (
          <div className="flex-shrink-0 w-8">
            {showAvatar && !isGroupedWithNext ? (
              <Avatar className="h-8 w-8 ring-1 ring-white shadow-sm">
                <AvatarImage src={senderPhoto || undefined} alt={senderName} className="object-cover" />
                <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white text-xs font-semibold">
                  {getInitials(senderName || '?')}
                </AvatarFallback>
              </Avatar>
            ) : null}
          </div>
        )}

        {/* Message bubble */}
        <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[75%] sm:max-w-[60%]`}>
          {/* Sender name for first message in group */}
          {!isOwn && showAvatar && !isGroupedWithPrev && senderName && (
            <span className="text-xs font-medium text-emerald-600 mb-1 ml-1">{senderName}</span>
          )}

          <div
            className={`relative group ${bubbleRadius} px-3 py-2 shadow-sm transition-shadow duration-150 hover:shadow-md ${
              isOwn
                ? 'bg-emerald-100 hover:bg-emerald-100/90'
                : 'bg-white hover:bg-gray-50'
            }`}
          >
            {renderContent()}

            {/* Timestamp and read receipts */}
            <div className={`flex items-center gap-1 mt-1 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
              <span className="text-[10px] text-gray-400 leading-none">
                {formatMessageTime(message.timestamp)}
              </span>
              {isOwn && (
                <span className="flex items-center">
                  {isRead ? (
                    <CheckCheck className="h-3.5 w-3.5 text-blue-500" />
                  ) : (
                    <Check className="h-3.5 w-3.5 text-gray-400" />
                  )}
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Full image lightbox */}
      {showFullImage && message.mediaURL && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 cursor-pointer"
          onClick={() => setShowFullImage(false)}
        >
          <button
            className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors z-10"
            onClick={() => setShowFullImage(false)}
            aria-label="Close image"
          >
            <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <img
            src={message.mediaURL}
            alt={message.mediaName || 'Image'}
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
