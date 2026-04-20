import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Search } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import { socket } from '../lib/socket.js';
import axios from 'axios';

export default function JoinServerModal({ onClose, onServerJoined }) {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { token } = useAuthStore();

  useEffect(() => {
    fetchPublicServers();
  }, []);

  const fetchPublicServers = async () => {
    try {
      // In a real app, this would be a specific discovery endpoint
      // For now, we'll just fetch all servers (or a subset)
      const res = await axios.get('http://localhost:5000/api/servers/explore', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setServers(res.data);
    } catch (err) {
      console.error('Failed to fetch public servers', err);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (serverId) => {
    try {
      const res = await axios.post(`http://localhost:5000/api/servers/${serverId}/join`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onServerJoined(res.data);
      // Notify other users in the server via socket
      socket.emit('join_server', { serverId, user });
      onClose();
    } catch (err) {
      console.error('Failed to join server', err);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-bg-base w-[500px] h-[600px] rounded-xl overflow-hidden shadow-2xl flex flex-col relative border border-white/5">
        <div className="p-6 border-b border-bg-tertiary">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-text-heading">Explore Servers</h2>
            <button onClick={onClose} className="text-text-muted hover:text-white transition-colors"><X size={24} /></button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
            <input 
              type="text" 
              placeholder="Search for servers..." 
              className="w-full bg-[#111214] rounded-md py-2 pl-10 pr-4 text-text-normal outline-none focus:ring-1 focus:ring-primary transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
          {loading ? (
            <div className="flex justify-center py-10 text-text-muted italic">Loading servers...</div>
          ) : servers.length === 0 ? (
            <div className="flex justify-center py-10 text-text-muted">No public servers found.</div>
          ) : (
            servers.map(server => (
              <div key={server.id} className="bg-bg-secondary p-4 rounded-lg flex items-center justify-between group hover:bg-bg-secondary/80 transition-all border border-transparent hover:border-white/5">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center text-primary font-bold text-xl overflow-hidden">
                    {server.imageUrl ? <img src={server.imageUrl} className="w-full h-full object-cover" /> : server.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-text-heading">{server.name}</h3>
                    <p className="text-xs text-text-muted">{server._count?.members || 0} Members</p>
                  </div>
                </div>
                <button 
                  onClick={() => handleJoin(server.id)}
                  className="bg-[#23A559] hover:bg-[#1a7a42] text-white px-4 py-2 rounded-md font-medium text-sm transition-colors shadow-sm"
                >
                  Join Server
                </button>
              </div>
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
