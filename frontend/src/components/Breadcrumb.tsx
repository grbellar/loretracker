'use client';

import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface BreadcrumbProps {
  items: { label: string; href?: string }[];
}

export default function Breadcrumb({ items }: BreadcrumbProps) {
  const navigate = useNavigate();

  const handleClick = (href?: string) => {
    if (href) {
      navigate(href);
    }
  };

  return (
    <div className="flex items-center gap-2 text-sm">
      {items.map((item, index) => (
        <button
          key={index}
          onClick={() => handleClick(item.href)}
          className="flex items-center gap-2 text-light-text hover:text-white-text transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          {item.label}
        </button>
      ))}
    </div>
  );
}
