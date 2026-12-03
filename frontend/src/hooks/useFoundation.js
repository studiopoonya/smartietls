import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/axios';
import { toast } from '../components/common/Toast';

/** The word packs with this learner's progress and how many reviews are due today. */
export function useFoundationPacks() {
  return useQuery({
    queryKey: ['foundation-packs'],
    queryFn: () => api.get('/foundation/packs').then(r => r.data),
  });
}

/** Starts a session: due reviews, plus new words when a pack is chosen. Fetched fresh each time. */
export function useStartWordSession() {
  return useMutation({
    mutationFn: (pack) => api.get('/foundation/session', { params: pack ? { pack } : {} }).then(r => r.data),
    onError: (err) => toast(err.response?.data?.message ?? 'Could not start the session. Please try again.', 'error'),
  });
}

/** Records one answer; the server moves the word to its next Leitner box. */
export function useAnswerWord() {
  return useMutation({
    mutationFn: ({ key, correct }) => api.post('/foundation/answer', { key, correct }).then(r => r.data),
    onError: (err) => toast(err.response?.data?.message ?? 'Your answer could not be saved.', 'error'),
  });
}

export function useRefreshFoundation() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['foundation-packs'] });
}

/** The 30-day programme: today's day number, its steps, and the days already done. */
export function useFoundationProgram() {
  return useQuery({
    queryKey: ['foundation-program'],
    queryFn: () => api.get('/foundation/program').then(r => r.data),
  });
}

/**
 * Today's word practice: due reviews plus the day's new words. Loaded once each time the step
 * opens and never refetched in the background, so the quiz does not change under the learner.
 */
export function useDayWords() {
  return useQuery({
    queryKey: ['foundation-day-words'],
    queryFn: () => api.get('/foundation/program/session').then(r => r.data),
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

/** Marks a step of today's session as done; the server answers with the updated programme. */
export function useCompleteStep() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (step) => api.post('/foundation/program/step', { step }).then(r => r.data),
    scope: { id: 'foundation-step' },
    onSuccess: (state) => {
      queryClient.setQueryData(['foundation-program'], state);
      queryClient.invalidateQueries({ queryKey: ['foundation-packs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => toast(err.response?.data?.message ?? 'Your progress could not be saved.', 'error'),
  });
}

/** The graded stories, with which ones this learner has finished. */
export function useStories() {
  return useQuery({
    queryKey: ['foundation-stories'],
    queryFn: () => api.get('/foundation/stories').then(r => r.data.stories),
  });
}

export function useStory(slug) {
  return useQuery({
    queryKey: ['foundation-story', slug],
    queryFn: () => api.get(`/foundation/stories/${slug}`).then(r => r.data),
    enabled: !!slug,
  });
}

/** Marks a story as read; the list then shows it with a tick. */
export function useFinishStory(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`/foundation/stories/${slug}/finish`).then(r => r.data),
    onSuccess: () => {
      queryClient.setQueryData(['foundation-stories'], list => list?.map(s => (s.slug === slug ? { ...s, finished: true } : s)));
      queryClient.setQueryData(['foundation-story', slug], story => (story ? { ...story, finished: true } : story));
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => toast(err.response?.data?.message ?? 'Could not save your progress.', 'error'),
  });
}
