import { Outlet } from 'react-router-dom';
import { useState, useEffect } from 'react';
import useAuthStore from '../store/useAuthStore';
import { socket } from '../lib/socket.js';
import { LogOut, Settings, Video, Phone, Mic, Plus, Hash, Compass } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import Profile from '../components/Profile';
import Call from '../components/Call';
import CreateServerModal from '../components/CreateServerModal';
import JoinServerModal from '../components/JoinServerModal';
import CreateChannelModal from '../components/CreateChannelModal';
import axios from 'axios';

export default function AppLayout() {
  const { user, token, logout } = useAuthStore();
  const [showProfile, setShowProfile] = useState(false);
  const [activeCall, setActiveCall] = useState(null);
  const [showServerModal, setShowServerModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showChannelModal, setShowChannelModal] = useState(false);
  
  const [servers, setServers] = useState([]);
  const [activeServer, setActiveServer] = useState(null);
  const [activeChannel, setActiveChannel] = useState(null);

  useEffect(() => {
    fetchServers();
    
    socket.connect();
    
    if (activeServer) {
       socket.emit('join_server', { serverId: activeServer.id, user });
    }
    
    socket.on('member_joined', (data) => {
      if (activeServer?.id === data.serverId) {
        setActiveServer(prev => {
          if (!prev.members.find(m => m.id === data.user.id)) {
            return { ...prev, members: [...prev.members, data.user] };
          }
          return prev;
        });
      }
    });

    const channelDeletedHandler = (channelId) => {
      if (activeChannel?.id === channelId) {
        setActiveChannel(null);
      }
      setActiveServer(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          channels: prev.channels.filter(c => c.id !== channelId)
        };
      });
      setServers(prev => prev.map(s => ({
        ...s,
        channels: s.channels?.filter(c => c.id !== channelId) || []
      })));
    };

    socket.on('channel_deleted', channelDeletedHandler);

    return () => {
      socket.off('member_joined');
      socket.off('channel_deleted', channelDeletedHandler);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, activeServer?.id, user]);

  const fetchServers = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/servers', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setServers(res.data);
      if (res.data.length > 0 && !activeServer) {
         handleServerClick(res.data[0]);
      }
    } catch (err) {
      console.error('Failed fetching servers', err);
    }
  };

  const handleServerClick = async (server) => {
    try {
      const res = await axios.get(`http://localhost:5000/api/servers/${server.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const fullServer = res.data;
      setActiveServer(fullServer);
      if (fullServer.channels?.length > 0) setActiveChannel(fullServer.channels[0]);
    } catch (err) {
      console.error('Failed to fetch server details', err);
    }
  };

  const onServerCreated = (newServer) => {
    setServers([...servers, newServer]);
    handleServerClick(newServer);
  };

  const onServerJoined = (newServer) => {
    setServers([...servers, newServer]);
    handleServerClick(newServer);
  };

  const onChannelCreated = (newChannel) => {
    if (activeServer) {
      const updatedServer = { ...activeServer, channels: [...activeServer.channels, newChannel] };
      setActiveServer(updatedServer);
      setServers(servers.map(s => s.id === updatedServer.id ? updatedServer : s));
      setActiveChannel(newChannel);
    }
  };

  return (
    <div className="flex h-screen bg-bg-base overflow-hidden text-text-normal selection:bg-primary/30">
      <AnimatePresence>
        {showProfile && <Profile onClose={() => setShowProfile(false)} />}
        {showServerModal && <CreateServerModal onClose={() => setShowServerModal(false)} onServerCreated={onServerCreated} />}
        {showJoinModal && <JoinServerModal onClose={() => setShowJoinModal(false)} onServerJoined={onServerJoined} />}
        {showChannelModal && <CreateChannelModal serverId={activeServer?.id} onClose={() => setShowChannelModal(false)} onChannelCreated={onChannelCreated} />}
      </AnimatePresence>
      
      {activeCall && (
        <Call 
           targetUserId={activeChannel?.id || 'global'} 
           isVideo={activeCall === 'video'} 
           onClose={() => setActiveCall(null)} 
        />
      )}

      {/* Servers Sidebar */}
      <div className="w-[72px] bg-bg-base flex flex-col items-center py-3 space-y-3 border-r border-black/10 shrink-0 z-20">
        <div className="w-12 h-12 bg-primary rounded-[24px] hover:rounded-[16px] transition-all duration-300 flex items-center justify-center cursor-pointer shadow-md shadow-primary/20 shrink-0">
          <img src="/vite.svg" alt="App Logo" className="w-7 h-7 filter drop-shadow-md" />
        </div>
        <div className="w-8 h-[2px] bg-bg-secondary rounded-full shrink-0" />
        
        {/* Mapped Servers */}
        <div className="flex-1 w-full overflow-y-auto overflow-x-hidden flex flex-col items-center space-y-2 no-scrollbar py-2">
          {servers.map((server) => (
             <div 
               key={server.id} 
               onClick={() => handleServerClick(server)}
               className={`w-12 h-12 transition-all duration-300 cursor-pointer flex items-center justify-center relative group shadow-sm shrink-0 ${activeServer?.id === server.id ? 'bg-primary rounded-[16px]' : 'bg-bg-secondary hover:bg-primary hover:rounded-[16px] rounded-[24px]'}`}
               title={server.name}
             >
               <span className="text-white font-medium filter drop-shadow-md">{server.name.charAt(0).toUpperCase()}</span>
               
               {/* Selection Indicator */}
               <div className={`absolute left-[-12px] w-2 bg-white rounded-r-lg transition-all duration-300 shadow-sm ${activeServer?.id === server.id ? 'h-10' : 'h-0 group-hover:h-5'}`} />
            </div>
          ))}

          {/* Add Server Button */}
          <div 
            onClick={() => setShowServerModal(true)} 
            className="w-12 h-12 bg-bg-secondary rounded-[24px] hover:rounded-[16px] hover:bg-[#23A559] transition-all duration-300 cursor-pointer flex items-center justify-center relative group text-[#23A559] hover:text-white shadow-sm shrink-0"
            title="Add a Server"
          >
             <Plus size={24} className="drop-shadow-sm" />
          </div>

          <div 
            onClick={() => setShowJoinModal(true)} 
            className="w-12 h-12 bg-bg-secondary rounded-[24px] hover:rounded-[16px] hover:bg-[#23A559] transition-all duration-300 cursor-pointer flex items-center justify-center relative group text-[#23A559] hover:text-white shadow-sm shrink-0"
            title="Explore Servers"
          >
             <Compass size={24} className="drop-shadow-sm" />
          </div>
        </div>
      </div>

      {/* Main Channels Column */}
      <div className="w-60 bg-bg-secondary flex flex-col border-r border-black/20 shrink-0 z-10 transition-transform">
         <div className="px-4 h-12 flex items-center justify-between border-b border-black/20 shadow-sm shrink-0 hover:bg-white/5 cursor-pointer">
           <h2 className="font-bold text-white tracking-wide truncate transition-all drop-shadow-sm">{activeServer ? activeServer.name : 'No Server'}</h2>
           {activeServer && activeServer.ownerId === user?.id && (
             <button onClick={() => setShowChannelModal(true)} className="text-text-muted hover:text-white p-1 rounded-sm hover:bg-white/10 transition-colors" title="Create Channel">
               <Plus size={16} />
             </button>
           )}
         </div>

         <div className="flex-1 overflow-y-auto pt-4 px-2 space-y-[2px]">
           {activeServer?.channels?.map(channel => (
             <div 
               key={channel.id}
               onClick={() => setActiveChannel(channel)}
               className={`flex items-center text-text-heading px-2 py-1.5 rounded-md cursor-pointer transition-colors shadow-none group ${activeChannel?.id === channel.id ? 'bg-white/10 text-white' : 'hover:bg-white/5 text-text-muted hover:text-text-normal'}`}
             >
               <Hash size={18} className="mr-1.5 opacity-60" /> 
               <span className="truncate">{channel.name}</span>
             </div>
           ))}
         </div>

         {/* Current User Bottom Bar */}
         <div className="h-[52px] bg-[#232428] mt-auto px-2 flex items-center gap-1 shadow-inner shrink-0 relative">
           <div 
             className="flex-1 flex items-center hover:bg-white/10 p-1 rounded-md cursor-pointer transition-colors relative"
             onClick={() => setShowProfile(true)}
           >
             <div className="w-8 h-8 rounded-full bg-primary/20 mr-2 flex items-center justify-center overflow-hidden border border-transparent shadow-sm relative">
               {user?.imageUrl ? <img src={user.imageUrl} alt="" className="w-full h-full object-cover" /> : <div className="text-primary font-bold text-sm">{user?.username?.charAt(0).toUpperCase() || 'U'}</div>}
               {/* Online Indicator Status */}
               <div className="absolute bottom-0 right-[-1px] w-[11px] h-[11px] bg-[#23A559] border-2 border-[#232428] rounded-full z-10 box-content" />
             </div>
             <div className="flex flex-col flex-1 overflow-hidden pr-2">
               <span className="text-[13px] font-semibold text-white truncate leading-tight drop-shadow-sm">{user?.username || 'Guest'}</span>
               <span className="text-[11px] text-text-muted truncate">Online</span>
             </div>
           </div>
           
           <div className="flex gap-0.5 shrink-0">
             <button className="p-1.5 hover:bg-white/10 rounded-md text-text-muted hover:text-text-normal transition-colors">
               <Mic size={18} />
             </button>
             <button onClick={() => setShowProfile(true)} className="p-1.5 hover:bg-white/10 rounded-md text-text-muted hover:text-text-normal transition-colors">
               <Settings size={18} />
             </button>
           </div>
         </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col bg-[#313338] overflow-hidden relative shadow-inner min-w-0">
        <div className="h-12 border-b border-black/20 flex items-center px-4 justify-between bg-[#313338] shadow-sm z-10 shrink-0">
          <h1 className="font-semibold text-text-heading flex items-center gap-2">
             <Hash size={20} className="text-text-muted" /> {activeChannel ? activeChannel.name : 'general'}
          </h1>
          <div className="flex items-center gap-3">
            <button onClick={() => setActiveCall('voice')} className="text-text-muted hover:text-white transition-colors p-1" title="Start Voice Call"><Phone size={20} /></button>
            <button onClick={() => setActiveCall('video')} className="text-text-muted hover:text-white transition-colors p-1" title="Start Video Call"><Video size={20} /></button>
            <div className="w-px h-6 bg-white/10 mx-2" />
            <button onClick={logout} className="text-text-muted hover:text-red-400 transition-colors p-1" title="Log Out"><LogOut size={18} /></button>
          </div>
        </div>
        
        <div className="flex flex-1 overflow-hidden relative">
          <div className="flex-1 p-0 overflow-y-auto w-full relative z-0">
            {activeChannel ? <Outlet context={{ activeChannel, setActiveChannel }} /> : (
               <div className="h-full flex items-center justify-center flex-col text-text-muted">
                  <Hash size={48} className="mb-4 opacity-20" />
                  <p>Select a channel or create a server to get started</p>
               </div>
            )}
          </div>

          {/* Members Sidebar (Fixed to Right) */}
          {activeServer && (
            <div className="w-60 bg-bg-secondary hidden xl:flex flex-col border-l border-black/20 shrink-0 select-none">
              <div className="px-4 py-4">
                <h3 className="text-xs font-bold text-text-muted uppercase tracking-wider mb-2">Members — {activeServer.members?.length || 0}</h3>
                <div className="space-y-1">
                  {activeServer.members?.map(member => (
                    <div key={member.id} className="flex items-center gap-3 px-2 py-1.5 rounded-md hover:bg-white/5 cursor-pointer group transition-colors">
                      <div className="relative">
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden border border-transparent group-hover:shadow-sm">
                           {member.imageUrl ? <img src={member.imageUrl} alt="" className="w-full h-full object-cover" /> : <div className="text-primary font-bold text-xs">{member.username.charAt(0).toUpperCase()}</div>}
                        </div>
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#23A559] border-2 border-[#2B2D31] rounded-full" />
                      </div>
                      <span className="text-[14px] font-medium text-text-muted group-hover:text-text-normal truncate">{member.username}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
