import { Star } from 'lucide-react';
import { useToggleStar } from '../../hooks/useJournals';

/** Stars or unstars a journal article. Sits outside the card's link, so a tap never opens the article. */
export default function StarButton({ article, size = 'icon' }) {
  const toggle = useToggleStar(article.id);
  const starred = !!article.starred;
  const label = starred ? 'Remove star' : 'Star this article';

  const onClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggle.mutate({ article, starred: !starred });
  };

  if (size === 'button') {
    return (
      <button type="button" data-compact aria-pressed={starred} onClick={onClick} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 99, fontSize: 13, fontWeight: 700, cursor: 'pointer', border: `1px solid ${starred ? '#E0A100' : 'var(--border)'}`, background: starred ? 'rgba(250,204,21,0.18)' : 'var(--bg-card)', color: starred ? '#9A6B00' : 'var(--text-secondary)' }}>
        <Star size={15} fill={starred ? '#F5B800' : 'none'} style={{ color: starred ? '#E0A100' : 'currentColor' }} />
        {starred ? 'Starred' : 'Star'}
      </button>
    );
  }

  return (
    <button type="button" data-compact aria-label={label} title={label} aria-pressed={starred} onClick={onClick} style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: 'none', background: starred ? 'rgba(250,204,21,0.18)' : 'transparent' }}>
      <Star size={19} fill={starred ? '#F5B800' : 'none'} style={{ color: starred ? '#E0A100' : 'var(--text-muted)' }} />
    </button>
  );
}
