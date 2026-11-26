import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { BRAND_NAME } from '../config/brand';

export function BrandLogo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 group focus:outline-none">
      <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shadow-sm shadow-blue-600/20 group-hover:bg-[#1D4ED8] transition-colors">
        <ShieldCheck className="w-5 h-5" strokeWidth={2.2} />
      </div>
      <span className="font-display text-xl font-extrabold tracking-tight text-[#0F172A] uppercase">
        {BRAND_NAME}
        <span className="text-[#2563EB]">.</span>
      </span>
    </Link>
  );
}
