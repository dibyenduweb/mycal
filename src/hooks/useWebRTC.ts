'use client';

import { useEffect, useCallback, useRef } from 'react';
import {
  subscribeToIncomingCalls,
  subscribeToCallUpdates,
  sendCallSignal,
  updateCallStatus,
  updateCallWithOffer,
  updateCallWithAnswer,
  initiateCall,
} from '@/lib/firestore';
import { useCallStore, useAuthStore, useChatStore } from '@/store';
import type { CallType, CallSignal } from '@/types';

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

export function useWebRTC() {
  const {
    isInCall,
    callId,
    callType,
    callStatus,
    isMuted,
    isCameraOff,
    localStream,
    remoteStream,
    incomingCall,
    setInCall,
    setCallId,
    setCallType,
    setCallStatus,
    setIsMuted,
    setIsCameraOff,
    setIncomingCall,
    setLocalStream,
    setRemoteStream,
    resetCall,
  } = useCallStore();

  const { user } = useAuthStore();
  const { getActiveChat, setActiveChatId, openChat } = useChatStore();
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const endCallRef = useRef<() => Promise<void>>(async () => {});

  // Clean up streams
  const cleanupStreams = useCallback(() => {
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    if (remoteStream) {
      remoteStream.getTracks().forEach((track) => track.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    setLocalStream(null);
    setRemoteStream(null);
    localVideoRef.current = null;
    remoteVideoRef.current = null;
  }, [localStream, remoteStream, setLocalStream, setRemoteStream]);

  // Subscribe to incoming calls
  useEffect(() => {
    if (!user) return;

    const unsub = subscribeToIncomingCalls(user.uid, (call) => {
      if (!isInCall) {
        setIncomingCall(call);
      }
    });

    return () => unsub();
  }, [user, isInCall, setIncomingCall]);

  // Create peer connection
  const createPeerConnection = useCallback(async (): Promise<RTCPeerConnection> => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnectionRef.current = pc;

    // Add local tracks
    if (localStream) {
      localStream.getTracks().forEach((track) => {
        pc.addTrack(track, localStream);
      });
    }

    // Handle remote stream
    const remoteStream = new MediaStream();
    setRemoteStream(remoteStream);

    pc.ontrack = (event) => {
      event.streams[0].getTracks().forEach((track) => {
        remoteStream.addTrack(track);
      });
      setRemoteStream(new MediaStream(remoteStream.getTracks()));
    };

    // Handle ICE candidates
    pc.onicecandidate = async (event) => {
      if (event.candidate && callId && user) {
        await sendCallSignal({
          type: 'ice-candidate',
          callId,
          callerId: user.uid,
          receiverId: '', // Will be filled by Firestore
          signal: event.candidate.toJSON(),
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setCallStatus('connected');
      } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        endCallRef.current();
      }
    };

    return pc;
  }, [localStream, callId, user, setRemoteStream, setCallStatus]);

  // Subscribe to call signals when in a call
  useEffect(() => {
    if (!callId || !user) return;

    const unsub = subscribeToCallSignals(user.uid, callId, async (signal: CallSignal) => {
      const pc = peerConnectionRef.current;
      if (!pc) return;

      if (signal.type === 'ice-candidate' && signal.signal) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(signal.signal as RTCIceCandidateInit));
        } catch (e) {
          console.error('Error adding ICE candidate:', e);
        }
      }
    });

    return () => unsub();
  }, [callId, user]);

  // Make a call
  const makeCall = useCallback(
    async (receiverId: string, type: CallType) => {
      if (!user || isInCall) return;

      try {
        // Get media stream
        const constraints: MediaStreamConstraints = {
          audio: true,
          video: type === 'video',
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        setLocalStream(stream);
        setCallType(type);
        setInCall(true);
        setCallStatus('calling');

        // Create call document in Firestore
        const newCallId = await initiateCall({
          callerId: user.uid,
          callerName: user.name,
          callerPhotoURL: user.photoURL,
          receiverId,
          receiverName: '',
          receiverPhotoURL: null,
          type,
          status: 'ringing',
          startTime: Date.now(),
        });

        setCallId(newCallId);

        // Create peer connection and offer
        const pc = await createPeerConnection();
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await updateCallWithOffer(newCallId, offer);
      } catch (error) {
        console.error('Error making call:', error);
        cleanupStreams();
        resetCall();
      }
    },
    [user, isInCall, setCallType, setInCall, setCallStatus, setCallId, setLocalStream, createPeerConnection, cleanupStreams, resetCall]
  );

  // Answer a call
  const answerCall = useCallback(async () => {
    if (!incomingCall || !user) return;

    try {
      const callType = incomingCall.type;
      const constraints: MediaStreamConstraints = {
        audio: true,
        video: callType === 'video',
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setLocalStream(stream);
      setCallType(callType);
      setCallId(incomingCall.id);
      setInCall(true);
      setCallStatus('connected');
      setIncomingCall(null);

      // Create peer connection
      const pc = await createPeerConnection();

      // Set remote description (offer)
      if (incomingCall.offer) {
        await pc.setRemoteDescription(new RTCSessionDescription(incomingCall.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await updateCallWithAnswer(incomingCall.id, answer);
      }

      await updateCallStatus(incomingCall.id, 'connected');
    } catch (error) {
      console.error('Error answering call:', error);
      cleanupStreams();
      resetCall();
    }
  }, [incomingCall, user, setCallType, setCallId, setInCall, setCallStatus, setIncomingCall, setLocalStream, createPeerConnection, cleanupStreams, resetCall]);

  // Reject a call
  const rejectCall = useCallback(async () => {
    if (!incomingCall) return;
    await updateCallStatus(incomingCall.id, 'rejected');
    setIncomingCall(null);
  }, [incomingCall, setIncomingCall]);

  // End a call
  const endCall = useCallback(async () => {
    if (callId) {
      try {
        await updateCallStatus(callId, 'ended');
        await sendCallSignal({
          type: 'call-ended',
          callId,
          callerId: user?.uid || '',
          receiverId: '',
        });
      } catch (e) {
        console.error('Error ending call:', e);
      }
    }
    cleanupStreams();
    resetCall();
  }, [callId, user, cleanupStreams, resetCall]);

  // Keep ref in sync for use in createPeerConnection
  useEffect(() => {
    endCallRef.current = endCall;
  }, [endCall]);

  // Toggle mute
  const toggleMute = useCallback(() => {
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
    }
  }, [localStream, isMuted, setIsMuted]);

  // Toggle camera
  const toggleCamera = useCallback(() => {
    if (localStream) {
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsCameraOff(!isCameraOff);
    }
  }, [localStream, isCameraOff, setIsCameraOff]);

  // Listen for remote offer (when callee)
  useEffect(() => {
    if (!callId || !user || !isInCall) return;

    const unsub = subscribeToCallUpdates(callId, async (call) => {
      const pc = peerConnectionRef.current;
      if (!pc) return;

      if (call.offer && !pc.currentRemoteDescription) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(call.offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await updateCallWithAnswer(callId, answer);
        } catch (e) {
          console.error('Error handling offer:', e);
        }
      }

      if (call.status === 'ended' || call.status === 'rejected') {
        cleanupStreams();
        resetCall();
      }
    });

    return () => unsub();
  }, [callId, user, isInCall, cleanupStreams, resetCall]);

  return {
    isInCall,
    callId,
    callType,
    callStatus,
    isMuted,
    isCameraOff,
    incomingCall,
    localStream,
    remoteStream,
    localVideoRef,
    remoteVideoRef,
    makeCall,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleCamera,
  };
}
