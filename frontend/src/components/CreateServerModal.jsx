import { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import axios from 'axios';

export default function CreateServerModal({ onClose, onServerCreated }) {
  const [name, setName] = useState('');
  const { token } = useAuthStore();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const res = await axios.post('http://localhost:5000/api/servers', { name }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onServerCreated(res.data);
      onClose();
    } catch (err) {
      console.error('Failed to create server', err);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-bg-base w-[400px] rounded-xl overflow-hidden shadow-2xl relative">
        <div className="p-6 text-center border-b border-bg-tertiary relative">
          <h2 className="text-2xl font-bold text-text-heading">Create a server</h2>
          <p className="text-sm text-text-muted mt-2">Your server is where you and your friends hang out. Make yours and start talking.</p>
          <button onClick={onClose} className="absolute top-4 right-4 text-text-muted hover:text-white"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6">
           <div className="space-y-1 mb-6">
              <label className="text-xs font-bold text-text-muted uppercase">Server Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-[#111214] border border-transparent focus:ring-1 focus:ring-primary rounded-md p-2 text-text-normal outline-none transition-all" autoFocus required placeholder="My Awesome Server" />
           </div>
           <button type="submit" className="w-full bg-primary hover:bg-primary-hover text-white py-2 rounded-md font-medium transition-colors shadow-lg shadow-primary/20">Create</button>
        </form>
      </motion.div>
    </motion.div>
  );
}
