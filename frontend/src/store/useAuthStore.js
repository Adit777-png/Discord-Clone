import { create } from 'zustand';

const useAuthStore = create((set) => ({
  user: JSON.parse(localStorage.getItem('discord_user')) || null,
  token: localStorage.getItem('discord_token') || null,
  login: (userData, token) => {
    localStorage.setItem('discord_user', JSON.stringify(userData));
    localStorage.setItem('discord_token', token);
    set({ user: userData, token });
  },
  logout: () => {
    localStorage.removeItem('discord_user');
    localStorage.removeItem('discord_token');
    set({ user: null, token: null });
  }
}));

export default useAuthStore;
