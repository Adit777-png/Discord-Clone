import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Hash, Volume2 } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import axios from 'axios';

export default function CreateChannelModal({ serverId, onClose, onChannelCreated }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('TEXT');
  const { token } = useAuthStore();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const res = await axios.post('http://localhost:5000/api/channels', { name, serverId, type }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onChannelCreated(res.data);
      onClose();
    } catch (err) {
      console.error('Failed to create channel', err);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-bg-base w-[460px] rounded-xl overflow-hidden shadow-2xl relative flex flex-col">
        <div className="p-6 flex justify-between items-center shrink-0">
          <h2 className="text-xl font-bold text-text-heading">Create Channel</h2>
          <button onClick={onClose} className="text-text-muted hover:text-white"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col flex-1">
           <div className="px-6 space-y-6">
             <div className="space-y-2">
               <label className="text-xs font-bold text-text-muted uppercase">Channel Type</label>
               <div onClick={() => setType('TEXT')} className={`flex items-center gap-3 p-3 rounded-md cursor-pointer border ${type === 'TEXT' ? 'border-primary bg-[#111214]' : 'border-transparent bg-bg-tertiary hover:bg-[#111214]'}`}>
                 <Hash className="text-text-muted" size={24} />
                 <div>
                    <div className="font-medium text-text-heading">Text</div>
                    <div className="text-xs text-text-muted">Send messages, images, GIFs, emoji, opinions, and puns</div>
                 </div>
               </div>
               <div onClick={() => setType('AUDIO')} className={`flex items-center gap-3 p-3 rounded-md cursor-pointer border ${type === 'AUDIO' ? 'border-primary bg-[#111214]' : 'border-transparent bg-bg-tertiary hover:bg-[#111214]'}`}>
                 <Volume2 className="text-text-muted" size={24} />
                 <div>
                    <div className="font-medium text-text-heading">Voice</div>
                    <div className="text-xs text-text-muted">Hang out together with voice, video, and etc.</div>
                 </div>
               </div>
             </div>
             
             <div className="space-y-1">
                <label className="text-xs font-bold text-text-muted uppercase">Channel Name</label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
                  <input type="text" value={name} onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s/g, '-'))} placeholder="new-channel" className="w-full bg-[#111214] border border-transparent focus:ring-1 focus:ring-primary rounded-md py-2 pl-9 pr-3 text-text-normal outline-none" autoFocus required />
                </div>
             </div>
           </div>
           
           <div className="mt-6 flex justify-end gap-3 p-4 bg-bg-secondary shrink-0">
              <button type="button" onClick={onClose} className="px-4 py-2 text-text-normal hover:underline text-sm font-medium">Cancel</button>
              <button type="submit" className="bg-primary hover:bg-primary-hover text-white px-6 py-2 rounded-md font-medium transition-colors shadow-md shadow-primary/20">Create Channel</button>
           </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
