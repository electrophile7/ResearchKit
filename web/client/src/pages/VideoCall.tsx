import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { io, Socket } from 'socket.io-client';
import {
  Mic, MicOff, Video, VideoOff, PhoneOff, MessageCircle, X, Send, Maximize2
} from 'lucide-react';

let socket: Socket | null = null;

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export default function VideoCall() {
  const { roomId } = useParams<{ roomId: string }>();
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const [connected, setConnected] = useState(false);
  const [peerJoined, setPeerJoined] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<{ from: string; text: string; time: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [callDuration, setCallDuration] = useState(0);
  const [status, setStatus] = useState<'connecting' | 'waiting' | 'active' | 'ended'>('connecting');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const createPeer = useCallback(() => {
    const pc = new RTCPeerConnection(ICE_SERVERS);

    localStreamRef.current?.getTracks().forEach(track => {
      pc.addTrack(track, localStreamRef.current!);
    });

    pc.ontrack = (e) => {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = e.streams[0];
    };

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        socket?.emit('webrtc:ice', { roomId, candidate: e.candidate });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setStatus('active');
        timerRef.current = setInterval(() => setCallDuration(d => d + 1), 1000);
      }
      if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
        setStatus('ended');
      }
    };

    peerRef.current = pc;
    return pc;
  }, [roomId]);

  useEffect(() => {
    let isMounted = true;

    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        if (!token || !isMounted) return;
        socket = io('/', { auth: { token }, transports: ['websocket'] });

        socket.on('connect', () => {
          setConnected(true);
          socket?.emit('join:room', roomId);
          setStatus('waiting');
        });

        socket.on('peer:joined', async () => {
          if (!isMounted) return;
          setPeerJoined(true);
          const pc = createPeer();
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket?.emit('webrtc:offer', { roomId, offer });
        });

        socket.on('webrtc:offer', async ({ offer }: any) => {
          if (!isMounted) return;
          setPeerJoined(true);
          const pc = createPeer();
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket?.emit('webrtc:answer', { roomId, answer });
        });

        socket.on('webrtc:answer', async ({ answer }: any) => {
          await peerRef.current?.setRemoteDescription(new RTCSessionDescription(answer));
        });

        socket.on('webrtc:ice', async ({ candidate }: any) => {
          try {
            await peerRef.current?.addIceCandidate(new RTCIceCandidate(candidate));
          } catch {}
        });

        socket.on('peer:left', () => {
          setStatus('ended');
          if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
        });

        socket.on('chat:message', ({ from, message, timestamp }: any) => {
          setMessages(m => [...m, {
            from: from.userId === user?.id ? 'You' : from.role,
            text: message,
            time: new Date(timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
          }]);
        });
      } catch (err) {
        console.error('Media error:', err);
        setStatus('ended');
      }
    };

    start();

    return () => {
      isMounted = false;
      if (timerRef.current) clearInterval(timerRef.current);
      localStreamRef.current?.getTracks().forEach(t => t.stop());
      peerRef.current?.close();
      socket?.emit('leave:room', roomId);
      socket?.disconnect();
      socket = null;
    };
  }, [roomId, token]);

  const toggleAudio = () => {
    localStreamRef.current?.getAudioTracks().forEach(t => { t.enabled = !audioEnabled; });
    setAudioEnabled(!audioEnabled);
  };

  const toggleVideo = () => {
    localStreamRef.current?.getVideoTracks().forEach(t => { t.enabled = !videoEnabled; });
    setVideoEnabled(!videoEnabled);
  };

  const endCall = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    peerRef.current?.close();
    socket?.emit('leave:room', roomId);
    navigate('/app/telemedicine');
  };

  const sendChat = () => {
    if (!chatInput.trim()) return;
    socket?.emit('chat:message', { roomId, message: chatInput });
    setChatInput('');
  };

  const formatDuration = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 bg-gray-900 z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 bg-gray-800 text-white">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${status === 'active' ? 'bg-green-500' : status === 'waiting' ? 'bg-yellow-500 animate-pulse' : 'bg-gray-500'}`} />
          <span className="font-medium">
            {status === 'connecting' && 'Connecting...'}
            {status === 'waiting' && 'Waiting for other participant...'}
            {status === 'active' && `In Call · ${formatDuration(callDuration)}`}
            {status === 'ended' && 'Call ended'}
          </span>
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-400">
          <span>Room: {roomId?.slice(0, 8)}...</span>
        </div>
      </div>

      {/* Video area */}
      <div className="flex-1 relative bg-gray-900">
        {/* Remote video */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />

        {/* Waiting overlay */}
        {status === 'waiting' && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-white">
              <div className="w-20 h-20 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-lg font-medium">Waiting for provider to join...</p>
              <p className="text-gray-400 text-sm mt-1">Share the room ID: {roomId?.slice(0, 8)}...</p>
            </div>
          </div>
        )}

        {/* Ended overlay */}
        {status === 'ended' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-70">
            <div className="text-center text-white">
              <PhoneOff size={48} className="mx-auto mb-4 text-red-400" />
              <p className="text-xl font-medium">Call ended</p>
              <p className="text-gray-400 mt-1">Duration: {formatDuration(callDuration)}</p>
              <button className="btn-primary mt-6" onClick={() => navigate('/app/telemedicine')}>
                Return to Telemedicine
              </button>
            </div>
          </div>
        )}

        {/* Local video (PiP) */}
        <div className="absolute bottom-24 right-4 w-40 h-28 bg-gray-800 rounded-xl overflow-hidden border-2 border-gray-700 shadow-xl">
          <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          {!videoEnabled && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
              <VideoOff size={20} className="text-gray-400" />
            </div>
          )}
        </div>

        {/* Chat panel */}
        {chatOpen && (
          <div className="absolute top-0 right-0 bottom-20 w-72 bg-white flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <span className="font-semibold text-sm">Chat</span>
              <button onClick={() => setChatOpen(false)}><X size={16} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {messages.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-4">No messages yet</p>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`text-sm ${m.from === 'You' ? 'text-right' : ''}`}>
                  <span className="text-xs text-gray-400">{m.from} · {m.time}</span>
                  <p className={`inline-block px-3 py-1.5 rounded-xl mt-0.5 ${
                    m.from === 'You' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'
                  }`}>{m.text}</p>
                </div>
              ))}
            </div>
            <div className="p-3 border-t border-gray-100 flex gap-2">
              <input className="input text-sm flex-1" placeholder="Type a message..."
                value={chatInput} onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendChat()} />
              <button className="btn-primary px-3" onClick={sendChat}><Send size={14} /></button>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-gray-800 px-6 py-4 flex items-center justify-center gap-4">
        <ControlBtn onClick={toggleAudio} active={audioEnabled} activeIcon={<Mic size={20} />} inactiveIcon={<MicOff size={20} />} label="Mic" />
        <ControlBtn onClick={toggleVideo} active={videoEnabled} activeIcon={<Video size={20} />} inactiveIcon={<VideoOff size={20} />} label="Camera" />
        <button onClick={endCall}
          className="w-16 h-16 bg-red-600 hover:bg-red-700 rounded-full flex items-center justify-center text-white transition-colors shadow-lg">
          <PhoneOff size={24} />
        </button>
        <ControlBtn onClick={() => setChatOpen(!chatOpen)} active={chatOpen}
          activeIcon={<MessageCircle size={20} />} inactiveIcon={<MessageCircle size={20} />} label="Chat"
          badge={chatOpen ? undefined : messages.length} />
      </div>
    </div>
  );
}

function ControlBtn({ onClick, active, activeIcon, inactiveIcon, label, badge }: {
  onClick: () => void; active: boolean;
  activeIcon: React.ReactNode; inactiveIcon: React.ReactNode;
  label: string; badge?: number;
}) {
  return (
    <div className="flex flex-col items-center gap-1 relative">
      <button onClick={onClick}
        className={`w-12 h-12 rounded-full flex items-center justify-center text-white transition-colors ${
          active ? 'bg-gray-600 hover:bg-gray-500' : 'bg-gray-700 hover:bg-gray-600'
        }`}>
        {active ? activeIcon : inactiveIcon}
      </button>
      {badge !== undefined && badge > 0 && (
        <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
          {badge}
        </span>
      )}
      <span className="text-xs text-gray-400">{label}</span>
    </div>
  );
}
