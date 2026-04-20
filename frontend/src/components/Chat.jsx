import React, { useState, useEffect, useRef } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { socket } from '../lib/socket';
import { Send, Image as ImageIcon, Phone, Trash2, X, Loader2, Plus } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

export default function Chat() {
  const { user, token } = useAuthStore();
  const { activeChannel, setActiveChannel } = useOutletContext();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!activeChannel) return;

    socket.connect();
    
    fetchMessages();
    socket.emit('join_channel', activeChannel.id);

    const messageHandler = (data) => {
      setMessages((prev) => {
        if (data.channelId === activeChannel.id && !prev.find(m => m.id === data.id)) {
           return [...prev, data];
        }
        return prev;
      });
    };

    const deleteHandler = (messageId) => {
      setMessages((prev) => prev.filter(m => m.id !== messageId));
    };

    const channelDeletedHandler = (channelId) => {
      if (activeChannel.id === channelId) {
        setActiveChannel(null);
        navigate('/');
      }
    };

    socket.on('receive_message', messageHandler);
    socket.on('message_deleted', deleteHandler);
    socket.on('channel_deleted', channelDeletedHandler);

    return () => {
      socket.off('receive_message', messageHandler);
      socket.off('message_deleted', deleteHandler);
      socket.off('channel_deleted', channelDeletedHandler);
      socket.emit('leave_channel', activeChannel.id);
    };
  }, [activeChannel, token]);

  const fetchMessages = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/messages/${activeChannel.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data);
    } catch (err) {
      console.error('Failed to fetch messages', err);
    }
  };

  const sendMessage = (e, fileUrl = null) => {
    if (e) e.preventDefault();
    if (!input.trim() && !fileUrl) return;

    const msgData = {
      content: input,
      channelId: activeChannel.id,
      senderId: user.id,
      fileUrl: fileUrl || null
    };

    socket.emit('send_message', msgData);
    setInput('');
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    setUploading(true);
    try {
      const res = await axios.post('http://localhost:5000/api/upload/message', formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      sendMessage(null, res.data.imageUrl);
    } catch (err) {
      console.error('Image upload failed', err);
      alert('Upload failed. Error: ' + (err.response?.data?.error || 'Server error'));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const deleteMessage = async (messageId) => {
    try {
      await axios.delete(`http://localhost:5000/api/messages/${messageId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      socket.emit('delete_message', { messageId, channelId: activeChannel.id });
    } catch (err) {
      console.error('Failed to delete message', err);
    }
  };

  const deleteChat = async () => {
    if (!window.confirm('Are you sure you want to delete this chat?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/channels/${activeChannel.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      socket.emit('delete_channel', { 
        channelId: activeChannel.id, 
        serverId: activeChannel.serverId 
      });
    } catch (err) {
      console.error('Failed to delete channel', err);
    }
  };

  return (
    <div className="flex flex-col h-full bg-bg-base relative rounded-lg overflow-hidden">
       {/* Background Glow */}
       <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none z-0" />

       {/* Header */}
       <div className="h-16 border-b border-white/5 flex items-center justify-between px-6 z-10 backdrop-blur-md bg-bg-base/30">
          <div className="flex items-center gap-2">
            <span className="text-text-muted font-bold text-xl">#</span>
            <h3 className="font-bold text-text-normal">{activeChannel?.name || 'Select a channel'}</h3>
          </div>
          <div className="flex items-center gap-4">
             <button className="text-text-muted hover:text-text-normal transition-colors"><Phone size={20}/></button>
             <button 
               onClick={deleteChat}
               className="text-text-muted hover:text-red-500 transition-colors ml-2" 
               title="Delete Chat"
             >
               <Trash2 size={20}/>
             </button>
          </div>
       </div>

       {/* Chat Messages */}
       <div className="flex-1 overflow-y-auto w-full z-10 px-4 py-4 space-y-6 flex flex-col">
         {messages.length === 0 && (
           <div className="flex-1 flex flex-col items-center justify-center opacity-20 pointer-events-none">
              <div className="w-24 h-24 rounded-full bg-white/10 mb-4" />
              <p>No messages yet. Use the + button below to send an image!</p>
           </div>
         )}
         {messages.map((msg, idx) => (
           <motion.div 
             key={msg.id || idx} 
             initial={{ opacity: 0, scale: 0.95, y: 10 }}
             animate={{ opacity: 1, scale: 1, y: 0 }}
             className={`flex gap-4 group ${msg.sender?.id === user?.id ? 'flex-row-reverse' : ''}`}
           >
             <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center shrink-0 shadow-md">
               {msg.sender?.imageUrl ? (
                 <img src={msg.sender.imageUrl} alt="" className="w-full h-full rounded-full object-cover" />
               ) : (
                 <span className="font-bold text-primary">{msg.sender?.username?.charAt(0).toUpperCase() || 'U'}</span>
               )}
             </div>
             <div className={`flex flex-col max-w-[70%] ${msg.sender?.id === user?.id ? 'items-end' : 'items-start'}`}>
               <div className="flex items-center gap-2 mb-1">
                 <span className="text-sm font-bold text-text-normal">{msg.sender?.username}</span>
                 <span className="text-[10px] text-text-muted">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
               </div>
               
               <div className="relative group/msg">
                 <div className={`px-4 py-2.5 break-words leading-relaxed shadow-sm filter drop-shadow-sm ${msg.sender?.id === user?.id ? 'bg-primary text-white rounded-2xl rounded-tr-none' : 'bg-bg-secondary text-text-normal rounded-2xl rounded-tl-none border border-white/5'}`}>
                   {msg.content}
                   {msg.fileUrl && (
                     <div className="mt-2 rounded-lg overflow-hidden border border-white/10 max-w-sm bg-black/20 p-1">
                       <img 
                          src={msg.fileUrl} 
                          alt="uploaded" 
                          className="max-w-full max-h-[300px] object-contain hover:scale-[1.02] transition-transform cursor-pointer rounded-md shadow-2xl" 
                          onClick={() => window.open(msg.fileUrl, '_blank')} 
                       />
                     </div>
                   )}
                 </div>

                 {msg.sender?.id === user?.id && (
                   <button 
                     onClick={() => deleteMessage(msg.id)}
                     className="absolute -top-2 -right-8 p-1.5 bg-bg-tertiary border border-white/10 rounded-lg text-text-muted hover:text-red-500 opacity-0 group-hover/msg:opacity-100 transition-all shadow-xl"
                   >
                     <Trash2 size={14} />
                   </button>
                 )}
               </div>
             </div>
           </motion.div>
         ))}
       </div>

       {/* Input Area - Redesigned to be absolutely visible */}
       <div className="px-4 pb-6 pt-2 z-10 w-full max-w-5xl mx-auto flex items-center gap-3">
         <input 
            type="file" 
            ref={fileInputRef} 
            style={{ display: 'none' }}
            accept="image/*"
            onChange={handleImageUpload} 
         />
         <button 
           type="button" 
           onClick={() => fileInputRef.current?.click()}
           className="w-10 h-10 rounded-full bg-primary hover:bg-primary-hover text-white transition-all flex items-center justify-center shrink-0 z-50 shadow-xl border-2 border-white/10"
           title="Select Image to Upload"
         >
           {uploading ? <Loader2 size={24} className="animate-spin" /> : <Plus size={24} />}
         </button>

         <form onSubmit={sendMessage} className="relative flex-1 flex items-center group">
           <input
             type="text"
             value={input}
             onChange={(e) => setInput(e.target.value)}
             disabled={uploading}
             placeholder={uploading ? "Uploading image..." : `Message #${activeChannel?.name || 'channel'}`}
             className="w-full bg-[#1e1f22] border border-white/10 text-text-normal rounded-[12px] py-3 pl-4 pr-12 outline-none focus:border-primary/50 shadow-lg transition-all"
           />
           <button 
             type="submit" 
             disabled={!input.trim() && !uploading} 
             className="absolute right-3 p-1.5 rounded-md text-primary hover:text-white hover:bg-primary transition-all disabled:opacity-20"
           >
             <Send size={20} />
           </button>
         </form>
       </div>
    </div>
  );
}
