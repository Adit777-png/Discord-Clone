import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, X, Check, Copy, Settings, User } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';

export default function Profile({ onClose }) {
  const { user, login, token } = useAuthStore();
  const [activeTab, setActiveTab] = useState('My Account');
  const [avatarPreview, setAvatarPreview] = useState(user?.imageUrl);
  
  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarPreview(URL.createObjectURL(file));
      
      const formData = new FormData();
      formData.append('image', file);
      
      try {
        const res = await fetch('http://localhost:5000/api/upload/avatar', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        const data = await res.json();
        if (data.imageUrl && data.user) {
           console.log("Uploaded successfully:", data.imageUrl);
           login(data.user, token); // Update global UI
        }
      } catch (err) {
        console.error("Upload failed", err);
      }
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
    >
      <motion.div 
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="bg-bg-base w-full max-w-4xl h-[80vh] flex rounded-2xl overflow-hidden shadow-2xl relative"
      >
        {/* Settings Sidebar */}
        <div className="w-1/3 bg-bg-secondary p-8 flex flex-col border-r border-white/5">
          <div className="text-xs font-bold text-text-muted uppercase tracking-wider mb-2 px-3">User Settings</div>
          <button 
            onClick={() => setActiveTab('My Account')}
            className={`w-full text-left px-3 py-2 rounded-md font-medium transition-colors ${activeTab === 'My Account' ? 'bg-bg-tertiary text-white' : 'text-text-normal hover:bg-bg-tertiary/50 hover:text-text-heading'}`}
          >
            My Account
          </button>
          <button 
            onClick={() => setActiveTab('Profiles')}
            className={`w-full text-left px-3 py-2 rounded-md font-medium transition-colors mt-1 ${activeTab === 'Profiles' ? 'bg-bg-tertiary text-white' : 'text-text-normal hover:bg-bg-tertiary/50 hover:text-text-heading'}`}
          >
            Profiles
          </button>
          <div className="flex-1" />
          <button onClick={onClose} className="flex items-center gap-2 text-text-muted hover:text-white px-3 py-2 transition-colors">
            <X size={16} /> Close Settings
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-10 overflow-y-auto relative bg-[#1E1F22]">
          {/* Custom Header BG */}
          <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-r from-primary/50 to-indigo-600/50" />
          
          <div className="relative z-10 pt-16">
            <h2 className="text-2xl font-bold text-white mb-6">{activeTab}</h2>
            
            <div className="bg-bg-secondary rounded-xl p-6 shadow-sm border border-white/5 relative mt-8">
              <div className="absolute -top-12 left-6">
                <div className="relative group cursor-pointer">
                  <div className="w-24 h-24 rounded-full border-4 border-bg-secondary bg-bg-base overflow-hidden relative shadow-lg shadow-black/20">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-primary flex items-center justify-center text-3xl font-bold text-white">
                        {user?.username?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Camera className="text-white" />
                    </div>
                  </div>
                  <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={handleFileChange} />
                </div>
              </div>
              
              <div className="pt-12 flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-bold text-white">{user?.username || 'Guest'}</h3>
                  <p className="text-sm text-text-muted mt-1">{user?.email || 'guest@example.com'}</p>
                </div>
                <button className="bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-md font-medium text-sm transition-colors shadow-md shadow-primary/20">
                  Edit User Profile
                </button>
              </div>

              <div className="mt-8 bg-bg-tertiary rounded-lg p-4 border border-white/5 space-y-4">
                <div className="flex justify-between items-center group">
                   <div>
                     <div className="text-xs uppercase font-bold text-text-muted">Username</div>
                     <div className="text-text-normal font-medium mt-0.5">{user?.username || 'GuestUser'}</div>
                   </div>
                   <button className="bg-bg-secondary hover:bg-white/5 px-4 py-1.5 rounded text-sm text-text-normal font-medium opacity-0 group-hover:opacity-100 transition-all border border-transparent shadow-sm">Edit</button>
                </div>
                <div className="h-px bg-white/5 w-full" />
                <div className="flex justify-between items-center group">
                   <div>
                     <div className="text-xs uppercase font-bold text-text-muted">Email</div>
                     <div className="text-text-normal font-medium mt-0.5 hidden">{user?.email}</div>
                     <div className="text-text-normal font-medium mt-0.5">******@****.com - Reveal</div>
                   </div>
                   <button className="bg-bg-secondary hover:bg-white/5 px-4 py-1.5 rounded text-sm text-text-normal font-medium opacity-0 group-hover:opacity-100 transition-all border border-transparent shadow-sm">Edit</button>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* ESC Hint */}
        <div className="absolute top-8 right-8 text-center hidden xl:block">
           <button onClick={onClose} className="w-9 h-9 rounded-full border-2 border-text-muted flex items-center justify-center text-text-muted hover:bg-white/10 hover:text-white hover:border-white transition-all">
             <X size={18} />
           </button>
           <div className="text-xs font-bold text-text-muted mt-2">ESC</div>
        </div>
      </motion.div>
    </motion.div>
  );
}
