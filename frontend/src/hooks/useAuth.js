import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../lib/axios';
import { useAppStore } from '../store/useAppStore';

export function useLogin() {
  const setUser = useAppStore(s => s.setUser);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (data) => api.post('/login', data).then(r => r.data),
    onSuccess: ({ user, token }) => {
      localStorage.setItem('auth_token', token);
      // Nothing cached for a previous account (stars, reads, progress) may show for this one.
      queryClient.clear();
      setUser(user);
      navigate(user.is_admin ? '/admin' : (user.study_weeks ? '/dashboard' : '/onboarding'));
    },
  });
}

export function useRegister() {
  const setUser = useAppStore(s => s.setUser);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (data) => api.post('/register', data).then(r => r.data),
    onSuccess: ({ user, token }) => {
      localStorage.setItem('auth_token', token);
      queryClient.clear();
      setUser(user);
      navigate(user.is_admin ? '/admin' : '/onboarding');
    },
  });
}

export function useLogout() {
  const logout = useAppStore(s => s.logout);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => api.post('/logout'),
    onSettled: () => {
      logout();
      queryClient.clear();
      navigate('/login');
    },
  });
}
