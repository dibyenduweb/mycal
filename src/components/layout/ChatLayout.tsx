'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { useWebRTC } from '@/hooks/useWebRTC';
import { useChat } from '@/hooks/useChat';
import { useChatStore } from '@/store';
import { useIsMobile } from '@/hooks/use-mobile';
import Sidebar from '@/components/chat/Sidebar';
import ChatWindow from '@/components/chat/ChatWindow';
import CallModal from '@/components/call/CallModal';
import IncomingCallModal from '@/components/call/IncomingCallModal';
import LoginForm from '@/components/auth/LoginForm';
import RegisterForm from '@/components/auth/RegisterForm';
import { Skeleton } from '@/components/ui/skeleton';

export default function ChatLayout() {
  const { user, loading, signOut } = useAuth();
  const { answerCall, rejectCall } = useWebRTC();
  const { openChat } = useChat();
  const { activeChatId } = useChatStore();
  const isMobile = useIsMobile();

  const [showRegister, setShowRegister] = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const handleOpenChat = useCallback(
    (userId: string) => {
      openChat(userId);
      if (isMobile) setMobileShowChat(true);
    },
    [openChat, isMobile]
  );

  const handleBack = useCallback(() => {
    setMobileShowChat(false);
  }, []);

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/30 animate-pulse">
            <svg className="h-7 w-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-32 mx-auto" />
            <Skeleton className="h-3 w-24 mx-auto" />
          </div>
        </div>
      </div>
    );
  }

  // Not authenticated - show auth forms
  if (!user) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key={showRegister ? 'register' : 'login'}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25 }}
        >
          {showRegister ? (
            <RegisterForm onSwitchToLogin={() => setShowRegister(false)} />
          ) : (
            <LoginForm onSwitchToRegister={() => setShowRegister(true)} />
          )}
        </motion.div>
      </AnimatePresence>
    );
  }

  // Authenticated - show chat layout
  const showChatOnMobile = isMobile && mobileShowChat && activeChatId;

  return (
    <div className="flex h-dvh overflow-hidden bg-gray-100">
      {/* Sidebar - always visible on desktop, hidden on mobile when chat is open */}
      <div
        className={`shrink-0 ${
          showChatOnMobile ? 'hidden' : 'flex'
        } ${
          isMobile ? 'w-full' : 'w-[350px] min-w-[300px] max-w-[400px]'
        } flex-col border-r border-gray-200 bg-zinc-950`}
      >
        <Sidebar onOpenChat={handleOpenChat} onSignOut={signOut} />
      </div>

      {/* Chat Window - always visible on desktop, shown on mobile when chat is selected */}
      <div
        className={`flex-1 min-w-0 ${
          showChatOnMobile ? 'flex' : 'hidden md:flex'
        } flex-col`}
      >
        <ChatWindow onBack={handleBack} />
      </div>

      {/* Call Modal overlay */}
      <CallModal />

      {/* Incoming Call Modal overlay */}
      <IncomingCallModal answerCall={answerCall} rejectCall={rejectCall} />
    </div>
  );
}
