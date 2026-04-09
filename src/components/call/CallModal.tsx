'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCallStore } from '@/store';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Mic,
  MicOff,
  Camera,
  CameraOff,
  PhoneOff,
  Volume2,
  VolumeX,
  Phone,
} from 'lucide-react';

export default function CallModal() {
  const {
    isInCall,
    callType,
    callStatus,
    isMuted,
    isCameraOff,
    isSpeakerOn,
    localStream,
    remoteStream,
    setIsMuted,
    setIsCameraOff,
    setIsSpeakerOn,
    resetCall,
  } = useCallStore();

  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState(0);
  const [connectedTime, setConnectedTime] = useState<number | null>(null);

  // Attach streams to video elements
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  // Track connected time and start timer
  useEffect(() => {
    if (callStatus === 'connected' && !connectedTime) {
      setConnectedTime(Date.now());
    }
    if (callStatus !== 'connected') {
      setConnectedTime(null);
      setDuration(0);
    }
  }, [callStatus, connectedTime]);

  // Duration timer
  useEffect(() => {
    if (!connectedTime) return;

    const interval = setInterval(() => {
      setDuration(Math.floor((Date.now() - connectedTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [connectedTime]);

  const formatDuration = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleMute = useCallback(() => {
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = isMuted;
      });
    }
    setIsMuted(!isMuted);
  }, [localStream, isMuted, setIsMuted]);

  const toggleCamera = useCallback(() => {
    if (localStream) {
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = isCameraOff;
      });
    }
    setIsCameraOff(!isCameraOff);
  }, [localStream, isCameraOff, setIsCameraOff]);

  const toggleSpeaker = useCallback(() => {
    setIsSpeakerOn(!isSpeakerOn);
  }, [isSpeakerOn, setIsSpeakerOn]);

  const handleEndCall = useCallback(() => {
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    resetCall();
  }, [localStream, resetCall]);

  const getStatusText = () => {
    switch (callStatus) {
      case 'calling':
        return 'Calling...';
      case 'ringing':
        return 'Ringing...';
      case 'connected':
        return formatDuration(duration);
      case 'ended':
        return 'Call ended';
      case 'rejected':
        return 'Call rejected';
      case 'missed':
        return 'Missed call';
      default:
        return '';
    }
  };

  if (!isInCall) return null;

  const isVideoCall = callType === 'video';
  const isCallActive = callStatus === 'connected' || callStatus === 'calling' || callStatus === 'ringing';

  return (
    <AnimatePresence>
      {isInCall && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950"
        >
          {/* Main call area */}
          <div className="relative h-full w-full">
            {/* Remote video / Audio visual */}
            {isVideoCall ? (
              <div className="absolute inset-0 bg-gray-900">
                {remoteStream ? (
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-gray-900 to-gray-950">
                    <div className="text-center">
                      <div className="mx-auto mb-6 h-24 w-24 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center">
                        <User className="h-12 w-12 text-white" />
                      </div>
                      <p className="text-white/70 text-lg">Waiting for remote video...</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-gray-900 via-gray-950 to-gray-900">
                <div className="text-center">
                  {/* Large avatar */}
                  <motion.div
                    className="mx-auto mb-8 h-32 w-32 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-2xl shadow-emerald-500/20"
                    animate={
                      callStatus === 'connected'
                        ? { scale: [1, 1.02, 1] }
                        : callStatus === 'ringing' || callStatus === 'calling'
                        ? { scale: [1, 1.05, 1], opacity: [1, 0.8, 1] }
                        : {}
                    }
                    transition={
                      callStatus === 'connected'
                        ? { duration: 3, repeat: Infinity, ease: 'easeInOut' }
                        : { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
                    }
                  >
                    <User className="h-16 w-16 text-white" />
                  </motion.div>

                  {/* Sound wave animation for connected audio */}
                  {callStatus === 'connected' && (
                    <div className="flex items-center justify-center gap-1 mb-6">
                      {[...Array(5)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="w-1 rounded-full bg-emerald-500"
                          animate={{
                            height: [8, 24 + Math.random() * 16, 8],
                          }}
                          transition={{
                            duration: 0.8 + Math.random() * 0.4,
                            repeat: Infinity,
                            ease: 'easeInOut',
                            delay: i * 0.1,
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Local video (picture-in-picture) - only for video calls */}
            {isVideoCall && localStream && (
              <div className="absolute bottom-24 right-4 sm:right-6 z-10 h-36 w-48 sm:h-44 sm:w-60 overflow-hidden rounded-2xl border-2 border-white/20 shadow-xl bg-gray-900">
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            {/* Top status bar */}
            <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/60 to-transparent p-4 sm:p-6">
              <div className="text-center">
                <h2 className="text-xl sm:text-2xl font-semibold text-white">
                  {isVideoCall ? 'Video Call' : 'Voice Call'}
                </h2>
                <p className="text-sm text-white/70 mt-1">
                  {callStatus === 'connected' ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                      {getStatusText()}
                    </span>
                  ) : (
                    getStatusText()
                  )}
                </p>
              </div>
            </div>

            {/* Bottom controls */}
            <div className="absolute bottom-0 left-0 right-0 z-10 bg-gradient-to-t from-black/60 to-transparent">
              <div className="flex items-center justify-center gap-4 sm:gap-6 p-6 pb-8 sm:pb-10">
                {/* Mute / Unmute */}
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={toggleMute}
                  className={`flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full transition-all duration-200 ${
                    isMuted
                      ? 'bg-red-500 text-white shadow-lg shadow-red-500/30'
                      : 'bg-white/20 text-white backdrop-blur-sm hover:bg-white/30'
                  }`}
                >
                  {isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                </motion.button>

                {/* Camera On/Off - only for video calls */}
                {isVideoCall && (
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={toggleCamera}
                    className={`flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full transition-all duration-200 ${
                      isCameraOff
                        ? 'bg-red-500 text-white shadow-lg shadow-red-500/30'
                        : 'bg-white/20 text-white backdrop-blur-sm hover:bg-white/30'
                    }`}
                  >
                    {isCameraOff ? <CameraOff className="h-6 w-6" /> : <Camera className="h-6 w-6" />}
                  </motion.button>
                )}

                {/* Speaker toggle */}
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={toggleSpeaker}
                  className={`flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full transition-all duration-200 ${
                    !isSpeakerOn
                      ? 'bg-red-500 text-white shadow-lg shadow-red-500/30'
                      : 'bg-white/20 text-white backdrop-blur-sm hover:bg-white/30'
                  }`}
                >
                  {isSpeakerOn ? <Volume2 className="h-6 w-6" /> : <VolumeX className="h-6 w-6" />}
                </motion.button>

                {/* End Call */}
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={handleEndCall}
                  className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-lg shadow-red-600/30 hover:bg-red-700 transition-colors duration-200"
                >
                  <PhoneOff className="h-6 w-6" />
                </motion.button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Import User icon separately
function User({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
