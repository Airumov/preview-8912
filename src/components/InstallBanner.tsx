import { useEffect, useState } from 'react';

export default function InstallBanner() {
  const [promptEvt, setPromptEvt] = useState<any>(null);
  const [hidden, setHidden] = useState(() => localStorage.getItem('ippodrom_install_hidden') === '1');

  useEffect(() => {
    const onPrompt = (e: any) => { e.preventDefault(); setPromptEvt(e); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (!promptEvt || hidden) return null;
  if (window.matchMedia('(display-mode: standalone)').matches) return null;

  const install = async () => {
    promptEvt.prompt();
    await promptEvt.userChoice;
    setPromptEvt(null);
  };

  return (
    <div className="fixed z-40 inset-x-3 card p-3 flex items-center gap-3"
      style={{ bottom: 'calc(4.5rem + env(safe-area-inset-bottom))' }}>
      <div className="text-2xl shrink-0">🏎</div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold">Установить «Ипподром»</div>
        <div className="text-xs text-slate-400">Как приложение — быстро и работает офлайн</div>
      </div>
      <button onClick={install} className="btn-primary text-sm px-3 py-1.5 shrink-0">Установить</button>
      <button onClick={() => { setHidden(true); localStorage.setItem('ippodrom_install_hidden', '1'); }} className="px-1 text-slate-500 shrink-0">✕</button>
    </div>
  );
}
