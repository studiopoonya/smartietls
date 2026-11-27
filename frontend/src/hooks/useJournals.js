import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/axios';
import { toast } from '../components/common/Toast';

export function useJournalSearch(query, sort = 'relevant') {
  return useInfiniteQuery({
    queryKey: ['journals', query, sort],
    queryFn: ({ pageParam }) => api.get('/journals', { params: { q: query, cursor: pageParam, sort } }).then(r => r.data),
    initialPageParam: '*',
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: query.trim().length >= 2,
    // Changing the sort keeps the current list on screen until the new order arrives, so the sort
    // buttons do not vanish. A new topic starts clean, so old results never sit under a new title.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === query ? previous : undefined),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}

export function useJournalArticle(id) {
  return useQuery({
    queryKey: ['journal', id],
    queryFn: () => api.get(`/journals/${id}`).then(r => r.data),
    staleTime: 60 * 60 * 1000,
    // The cached copy shows at once, and a background request records this visit in the reading history.
    refetchOnMount: 'always',
    retry: false,
  });
}

/** Starred articles and the reading history, shown on the Journals home screen. */
export function useJournalLibrary() {
  return useQuery({
    queryKey: ['journal-library'],
    queryFn: () => api.get('/journals/library').then(r => r.data),
  });
}

/** Updates one article wherever it is cached: search pages, the reader, and the Starred / Recently read lists. */
export function patchArticle(queryClient, id, fields) {
  queryClient.setQueriesData({ queryKey: ['journals'] }, (data) => data?.pages && {
    ...data,
    pages: data.pages.map(page => ({ ...page, results: (page.results ?? []).map(a => (a.id === id ? { ...a, ...fields } : a)) })),
  });
  queryClient.setQueryData(['journal', id], (article) => article && { ...article, ...fields });
  if ('starred' in fields) {
    queryClient.setQueryData(['journal-library'], (library) => library && {
      starred: library.starred.map(a => (a.id === id ? { ...a, ...fields } : a)),
      recent: library.recent.map(a => (a.id === id ? { ...a, ...fields } : a)),
    });
  }
}

/**
 * Stars or unstars one article. Taps on the same article run one after another (a double tap can
 * never race on the server), the star changes at once, and the server's answer has the last word.
 */
export function useToggleStar(articleId) {
  const queryClient = useQueryClient();

  return useMutation({
    scope: { id: `journal-star-${articleId}` },
    mutationFn: ({ article, starred }) => api.put(`/journals/${article.id}/star`, {
      starred,
      title: article.title,
      journal: article.journal ?? null,
      year: article.year ?? null,
      authors: article.authors || null,
    }).then(r => r.data),
    onMutate: ({ article, starred }) => patchArticle(queryClient, article.id, { starred }),
    onSuccess: (data) => patchArticle(queryClient, data.id, { starred: data.starred }),
    onError: (err, { article, starred }) => {
      patchArticle(queryClient, article.id, { starred: !starred });
      toast(err.response?.data?.message ?? 'Could not save your star. Please try again.', 'error');
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['journal-library'] }),
  });
}
