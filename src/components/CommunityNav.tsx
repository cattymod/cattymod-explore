import { Link, useLocation } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SECTIONS } from '@/lib/community';

export default function CommunityNav() {
  const { pathname } = useLocation();
  return <nav aria-label="Community sections" className="flex flex-wrap gap-2 border-b border-border pb-4 mb-6">
    {[{ id: '', label: 'Projects' }, ...SECTIONS, { id: 'chat', label: 'Chat' }].map(section => {
      const to = section.id === '' ? '/' : section.id === 'chat' ? '/chat' : `/community/${section.id}`;
      return <Button key={section.id} asChild size="sm" variant={pathname === to ? 'secondary' : 'ghost'} className="h-auto min-h-9 whitespace-normal text-left"><Link to={to}>{section.id === 'chat' && <MessageCircle />}{section.label}</Link></Button>;
    })}
  </nav>;
}
