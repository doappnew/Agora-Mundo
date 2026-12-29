import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { api, useApi, useSession } from '../api.tsx';
import { t } from '../i18n.ts';
import { Guard, State, useAction } from '../ui.tsx';

export function Thread({ messages, mine, send, initial = '' }: { messages: { from_store: boolean; body: string; created_at: string }[]; mine: 'store' | 'client'; send: (body: string) => Promise<boolean>; initial?: string }) {
  const [body, setBody] = useState(initial);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages.length]);
  return <div className="space-y-2">
    {messages.map((m, i) => <p key={i} className={`w-fit max-w-[85%] whitespace-pre-line break-words rounded-2xl px-3 py-2 text-sm ${m.from_store === (mine === 'store') ? 'ml-auto bg-leaf text-white' : 'bg-sand'}`}>{m.body}</p>)}
    <div ref={end} />
    <form className="sticky bottom-0 flex gap-2 bg-white py-2" onSubmit={async e => { e.preventDefault(); setBusy(true); if (await send(body)) setBody(''); setBusy(false); }}>
      <input className="field" maxLength={1000} value={body} onChange={e => setBody(e.target.value)} placeholder={t('Votre message')} aria-label={t('Votre message')} />
      <button className="btn" disabled={busy || !body.trim()}>{t('Envoyer')}</button>
    </form>
  </div>;
}

function Conversation() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const about = params.get('p');
  const store = useApi<any>(`/stores/${slug}`).data;
  const chat = useApi<any[]>(`/messages/${slug}`);
  const { run } = useAction();
  const { toast } = useSession();
  useEffect(() => { const timer = setInterval(chat.reload, 5000); return () => clearInterval(timer); }, [slug]);
  return <div className="mx-auto max-w-2xl space-y-3">
    <h1 className="text-2xl">{store?.name ?? '…'}</h1>
    <p className="text-xs text-ink/60">{t('Discussion privée entre vous et ce vendeur. Ne payez jamais en dehors de l’application.')}</p>
    <State data={chat.data} error={chat.error}>{() => <Thread messages={chat.data!} mine="client" initial={about ? `${t('Bonjour, je suis intéressé par')} « ${about} ».` : params.get('devis') ? `${t('Bonjour, je souhaite un devis pour')} ` : ''}
      send={async body => { const ok = await run(() => api(`/messages/${slug}`, 'POST', { body })); if (ok) chat.reload(); else toast(t('Message non envoyé')); return ok; }} />}</State>
  </div>;
}
export const Chat = () => <Guard><Conversation /></Guard>;
