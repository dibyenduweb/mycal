'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCallStore } from '@/store';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import {
  PhoneOff,
  Phone,
  Video,
} from 'lucide-react';

interface IncomingCallModalProps {
  answerCall: () => void;
  rejectCall: () => void;
}

export default function IncomingCallModal({ answerCall, rejectCall }: IncomingCallModalProps) {
  const { incomingCall } = useCallStore();

  if (!incomingCall) return null;

  const isVideoCall = incomingCall.type === 'video';

  return (
    <AnimatePresence>
      {incomingCall && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="relative mx-4 w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl"
          >
            {/* Decorative gradient background */}
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-b from-emerald-50 to-white pointer-events-none" />

            <div className="relative z-10 flex flex-col items-center text-center">
              {/* Avatar with pulsing ring */}
              <div className="relative mb-6">
                <motion.div
                  className="absolute -inset-2 rounded-full border-2 border-emerald-500"
                  animate={{
                    scale: [1, 1.15, 1],
                    opacity: [0.8, 0.3, 0.8],
                  }}
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
                <motion.div
                  className="absolute -inset-4 rounded-full border border-emerald-400"
                  animate={{
                    scale: [1, 1.25, 1],
                    opacity: [0.5, 0.1, 0.5],
                  }}
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: 0.3,
                  }}
                />
                <Avatar className="h-24 w-24 ring-4 ring-white shadow-xl">
                  <AvatarImage
                    src={incomingCall.callerPhotoURL || undefined}
                    alt={incomingCall.callerName}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white text-2xl font-bold">
                    {incomingCall.callerName?.charAt(0)?.toUpperCase() || '?'}
                  </AvatarFallback>
                </Avatar>
              </div>

              {/* Caller info */}
              <h2 className="text-xl font-bold text-gray-900 mb-1">
                {incomingCall.callerName}
              </h2>
              <p className="text-sm text-gray-500 mb-1 flex items-center gap-1.5">
                {isVideoCall ? (
                  <>
                    <Video className="h-3.5 w-3.5" />
                    Incoming Video Call
                  </>
                ) : (
                  <>
                    <Phone className="h-3.5 w-3.5" />
                    Incoming Voice Call
                  </>
                )}
              </p>

              {/* Ringing indicator */}
              <motion.div
                className="flex items-center gap-1 mt-2 mb-8"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              >
                <div className="flex gap-1">
                  <motion.div
                    className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                  />
                  <motion.div
                    className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: 0.15 }}
                  />
                  <motion.div
                    className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: 0.3 }}
                  />
                </div>
                <span className="text-xs text-emerald-600 font-medium ml-1">Ringing</span>
              </motion.div>

              {/* Action buttons */}
              <div className="flex items-center gap-8 w-full justify-center">
                {/* Decline button */}
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={rejectCall}
                  className="flex flex-col items-center gap-2 group"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg shadow-red-500/30 group-hover:bg-red-600 transition-colors duration-200">
                    <PhoneOff className="h-7 w-7" />
                  </div>
                  <span className="text-xs font-medium text-gray-500 group-hover:text-gray-700 transition-colors">
                    Decline
                  </span>
                </motion.button>

                {/* Accept button */}
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={answerCall}
                  className="flex flex-col items-center gap-2 group"
                >
                  <motion.div
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 group-hover:bg-emerald-600 transition-colors duration-200"
                    animate={{
                      boxShadow: [
                        '0 8px 24px -4px rgba(16, 185, 129, 0.3)',
                        '0 12px 32px -4px rgba(16, 185, 129, 0.5)',
                        '0 8px 24px -4px rgba(16, 185, 129, 0.3)',
                      ],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  >
                    <Phone className="h-7 w-7 rotate-[135deg]" />
                  </motion.div>
                  <span className="text-xs font-medium text-gray-500 group-hover:text-gray-700 transition-colors">
                    Accept
                  </span>
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
