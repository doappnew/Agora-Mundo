/** Illustration du marché : arches et étals, dessinée pour Agora Mundo. */
export const Market = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 320 220" className={className} aria-hidden="true">
    <circle cx="230" cy="62" r="46" fill="#f2b544" opacity=".9" />
    <g fill="none" stroke="#f7f3ea" strokeWidth="5" strokeLinecap="round" opacity=".9">
      <path d="M22 200V128a40 40 0 0 1 80 0v72M120 200V96a40 40 0 0 1 80 0v104M218 200V128a40 40 0 0 1 80 0v72" />
    </g>
    <g>
      <rect x="36" y="150" width="52" height="50" rx="8" fill="#e4573d" /><rect x="134" y="132" width="52" height="68" rx="8" fill="#f7f3ea" />
      <rect x="232" y="158" width="52" height="42" rx="8" fill="#f2b544" /><circle cx="62" cy="134" r="14" fill="#f7f3ea" />
      <rect x="146" y="112" width="28" height="20" rx="6" fill="#e4573d" /><circle cx="248" cy="146" r="12" fill="#e4573d" /><circle cx="270" cy="148" r="10" fill="#f7f3ea" />
    </g>
    <path d="M6 204h308" stroke="#f7f3ea" strokeWidth="6" strokeLinecap="round" />
  </svg>
);
export const Logo = ({ className = 'size-9' }: { className?: string }) => <img src="/logo.svg" alt="" className={`${className} rounded-xl ring-1 ring-cream/20`} />;
