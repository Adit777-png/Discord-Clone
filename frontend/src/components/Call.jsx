import React, { useEffect, useRef, useState } from 'react';
import Peer from 'simple-peer';
import { socket } from '../lib/socket';
import { Mic, MicOff, Video, VideoOff, PhoneOff } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import { motion } from 'framer-motion';

export default function Call({ targetUserId, isVideo = true, onClose }) {
  const { user } = useAuthStore();
  const [stream, setStream] = useState(null);
  const [receivingCall, setReceivingCall] = useState(false);
  const [caller, setCaller] = useState('');
  const [callerSignal, setCallerSignal] = useState();
  const [callAccepted, setCallAccepted] = useState(false);
  const [callEnded, setCallEnded] = useState(false);
  const [name, setName] = useState('');

  const myVideo = useRef();
  const userVideo = useRef();
  const connectionRef = useRef();

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: isVideo, audio: true }).then((currentStream) => {
      setStream(currentStream);
      if (myVideo.current) {
        myVideo.current.srcObject = currentStream;
      }
    });

    socket.on('call_user', (data) => {
      setReceivingCall(true);
      setCaller(data.from);
      setName(data.name);
      setCallerSignal(data.signal);
    });

    return () => {
      socket.off('call_user');
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const callUser = (id) => {
    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream: stream,
    });

    peer.on('signal', (data) => {
      socket.emit('call_user', {
        userToCall: id,
        signalData: data,
        from: user?.id || socket.id,
        name: user?.username || 'Unknown',
      });
    });

    peer.on('stream', (currentStream) => {
      if (userVideo.current) {
        userVideo.current.srcObject = currentStream;
      }
    });

    socket.on('call_accepted', (signal) => {
      setCallAccepted(true);
      peer.signal(signal);
    });

    connectionRef.current = peer;
  };

  const answerCall = () => {
    setCallAccepted(true);
    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream: stream,
    });

    peer.on('signal', (data) => {
      socket.emit('answer_call', { signal: data, to: caller });
    });

    peer.on('stream', (currentStream) => {
      if (userVideo.current) {
        userVideo.current.srcObject = currentStream;
      }
    });

    peer.signal(callerSignal);
    connectionRef.current = peer;
  };

  const leaveCall = () => {
    setCallEnded(true);
    if (connectionRef.current) connectionRef.current.destroy();
    if (onClose) onClose();
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="absolute top-4 right-4 w-80 bg-[#111214]/90 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 flex flex-col"
    >
      <div className="p-3 bg-bg-secondary flex items-center justify-between border-b border-bg-tertiary">
        <h3 className="font-semibold text-text-heading flex items-center gap-2">
          {isVideo ? <Video size={16} className="text-primary" /> : <Mic size={16} className="text-primary" />}
          <span className="text-sm">{callAccepted ? 'In Call' : (receivingCall && !callAccepted ? 'Incoming Call' : 'Ready to Call')}</span>
        </h3>
      </div>

      <div className="relative h-48 bg-black flex items-center justify-center">
        {stream && (
          <video playsInline muted ref={myVideo} autoPlay className="absolute w-full h-full object-cover opacity-50" />
        )}
        {callAccepted && !callEnded ? (
          <video playsInline ref={userVideo} autoPlay className="absolute w-full h-full object-cover z-10" />
        ) : null}

        {receivingCall && !callAccepted && (
          <div className="absolute z-20 flex flex-col items-center">
            <span className="text-white font-medium mb-4">{name} is calling...</span>
            <button onClick={answerCall} className="bg-[#23A559] text-white px-5 py-2 rounded-full font-medium hover:bg-[#1E8A4A] transition-colors shadow-lg shadow-green-500/20">
              Answer
            </button>
          </div>
        )}
        
        {!receivingCall && !callAccepted && (
          <div className="absolute z-20 flex flex-col items-center">
             <button onClick={() => callUser(targetUserId)} className="bg-primary text-white px-5 py-2 rounded-full font-medium hover:bg-primary-hover transition-colors shadow-lg shadow-primary/20">
              Call User
             </button>
             <p className="text-xs text-text-muted mt-2 text-center w-48">Note: In a full app, you would select a user specifically. For demo, it broadcasts to specific ID.</p>
          </div>
        )}
      </div>

      <div className="p-3 bg-bg-secondary flex justify-center gap-4">
        <button className="w-10 h-10 rounded-full bg-bg-tertiary flex items-center justify-center text-text-normal hover:bg-white/10 hover:text-white transition-colors">
          <Mic size={18} />
        </button>
        <button className="w-10 h-10 rounded-full bg-bg-tertiary flex items-center justify-center text-text-normal hover:bg-white/10 hover:text-white transition-colors">
          {isVideo ? <Video size={18} /> : <VideoOff size={18} />}
        </button>
        <button onClick={leaveCall} className="w-10 h-10 rounded-full bg-[#DA373C] flex items-center justify-center text-white hover:bg-[#C9292E] transition-colors shadow-lg shadow-red-500/20">
          <PhoneOff size={18} />
        </button>
      </div>
    </motion.div>
  );
}
