import { useEffect, useMemo, useState } from 'react';
import { Bell, Clock, LogOut, Palette, Sparkles, User, Volume2 } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { useUIStore } from '@/core/store/uiStore';
import { GlassCard } from '@/core/ui/GlassCard';
import { Toggle } from '@/core/ui/Toggle';
import { Button } from '@/core/ui/Button';
import { notificationService } from '@/features/notifications';
import { SOUND_OPTIONS } from '@/features/notifications/lib/sounds';
import { useEnsureNotificationPrefs, useNotificationPrefs, useUpsertNotificationPref } from '@/features/notifications/hooks/useNotificationPrefs';
import { useQuietHours, useUpsertQuietHours } from '@/features/notifications/hooks/useQuietHours';
import type { NotificationKind } from '@/features/notifications/NotificationService';

const KIND_LABELS: Record<NotificationKind, string> = {
  event: 'Eventos',
  routine: 'Rutinas',
  task: 'Tareas',
  finance: 'Alertas financieras',
};

export function SettingsPage() {
  const { user, signOut } = useAuth();
  const theme = useUIStore((s) => s.theme);
  const reduceEffects = useUIStore((s) => s.reduceEffects);
  const setTheme = useUIStore((s) => s.setTheme);
  const setReduceEffects = useUIStore((s) => s.setReduceEffects);

  const prefsQ = useNotificationPrefs();
  const upsertPref = useUpsertNotificationPref();
  const ensurePrefs = useEnsureNotificationPrefs();
  const quietQ = useQuietHours();
  const upsertQuiet = useUpsertQuietHours();
  const [perm, setPerm] = useState(notificationService.getPermission());
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (prefsQ.data && prefsQ.data.length === 0 && !ensurePrefs.isPending) ensurePrefs.mutate();
  }, [prefsQ.data, ensurePrefs]);

  const prefMap = useMemo(() => {
    const map = new Map<NotificationKind, { enabled: boolean; sound_key: string }>();
    for (const p of prefsQ.data ?? []) map.set(p.type, { enabled: p.enabled, sound_key: p.sound_key });
    return map;
  }, [prefsQ.data]);

  const askPermission = async () => {
    setBusy(true); setMsg(null);
    const p = await notificationService.requestPermission();
    setPerm(p);
    setMsg(p === 'granted' ? 'Permiso concedido.' : 'Permiso no concedido.');
    setBusy(false);
  };

  const subscribe = async () => {
    setBusy(true); setMsg(null);
    const res = await notificationService.subscribe();
    setPerm(notificationService.getPermission());
    setMsg(res.message);
    setBusy(false);
  };

  const unsubscribe = async () => {
    setBusy(true); setMsg(null);
    const res = await notificationService.unsubscribe();
    setMsg(res.message);
    setBusy(false);
  };

  const testNotify = async () => {
    await notificationService.showLocal({ kind: 'task', title: 'My Life', body: 'Notificación de prueba', url: '/tasks' });
    await notificationService.playSound('chime');
  };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="page-title">Ajustes</h1>
        <p className="text-sm text-muted">Personaliza tu experiencia.</p>
      </header>

      <GlassCard className="space-y-4 p-5">
        <div className="flex items-center gap-2 text-primary">
          <Palette size={18} />
          <h2 className="font-display text-sm tracking-widest">APARIENCIA</h2>
        </div>
        <Toggle checked={theme === 'dark'} onChange={(checked) => setTheme(checked ? 'dark' : 'light')} label="Modo oscuro" description="Oscuro futurista o claro estilo aero." />
        <div className="h-px bg-border/20" />
        <Toggle checked={reduceEffects} onChange={setReduceEffects} label="Reducir efectos" description="Desactiva blur y animaciones para mejorar rendimiento." />
      </GlassCard>

      <GlassCard className="space-y-4 p-5">
        <div className="flex items-center gap-2 text-primary">
          <Bell size={18} />
          <h2 className="font-display text-sm tracking-widest">NOTIFICACIONES</h2>
        </div>
        <div className="text-sm text-muted">Estado permiso: <span className="text-text font-medium">{String(perm)}</span></div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => void askPermission()} disabled={busy}>Pedir permiso</Button>
          <Button variant="ghost" onClick={() => void subscribe()} disabled={busy}>Activar Web Push</Button>
          <Button variant="ghost" onClick={() => void unsubscribe()} disabled={busy}>Desactivar</Button>
          <Button variant="ghost" onClick={() => void testNotify()} disabled={busy}>Probar</Button>
        </div>
        {msg && <div className="text-sm text-primary">{msg}</div>}

        <div className="h-px bg-border/20" />
        <div className="space-y-3">
          {(Object.keys(KIND_LABELS) as NotificationKind[]).map((kind) => {
            const pref = prefMap.get(kind) ?? { enabled: true, sound_key: 'bubble' };
            return (
              <div key={kind} className="rounded-xl border border-border/15 bg-white/5 p-3 space-y-2">
                <Toggle
                  checked={pref.enabled}
                  onChange={(enabled) => upsertPref.mutate({ type: kind, enabled, sound_key: pref.sound_key })}
                  label={KIND_LABELS[kind]}
                />
                <div className="flex items-center gap-2">
                  <Volume2 size={14} className="text-muted" />
                  <select
                    className="input-glass !py-1.5 text-sm"
                    value={pref.sound_key}
                    onChange={(e) => upsertPref.mutate({ type: kind, enabled: pref.enabled, sound_key: e.target.value })}
                  >
                    {SOUND_OPTIONS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                  </select>
                  <Button variant="ghost" className="!px-2 !py-1.5 text-xs" onClick={() => void notificationService.playSound(pref.sound_key)}>Probar</Button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="h-px bg-border/20" />
        <div className="flex items-center gap-2 text-primary">
          <Clock size={18} />
          <h2 className="font-display text-sm tracking-widest">HORAS SILENCIOSAS</h2>
        </div>
        <Toggle
          checked={quietQ.data?.is_enabled ?? false}
          onChange={(is_enabled) => upsertQuiet.mutate({
            is_enabled,
            start_local: quietQ.data?.start_local?.slice(0, 5) ?? '22:00',
            end_local: quietQ.data?.end_local?.slice(0, 5) ?? '07:00',
          })}
          label="Silenciar recordatorios"
          description="El cron no enviará push durante este rango y reprogramará el aviso."
        />
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-sm text-muted">
            Desde
            <input
              type="time"
              className="input-glass mt-1.5 !py-2"
              value={quietQ.data?.start_local?.slice(0, 5) ?? '22:00'}
              onChange={(e) => upsertQuiet.mutate({
                is_enabled: quietQ.data?.is_enabled ?? false,
                start_local: e.target.value,
                end_local: quietQ.data?.end_local?.slice(0, 5) ?? '07:00',
              })}
            />
          </label>
          <label className="block text-sm text-muted">
            Hasta
            <input
              type="time"
              className="input-glass mt-1.5 !py-2"
              value={quietQ.data?.end_local?.slice(0, 5) ?? '07:00'}
              onChange={(e) => upsertQuiet.mutate({
                is_enabled: quietQ.data?.is_enabled ?? false,
                start_local: quietQ.data?.start_local?.slice(0, 5) ?? '22:00',
                end_local: e.target.value,
              })}
            />
          </label>
        </div>
        <p className="text-xs text-muted">Zona: America/La_Paz. Si “Desde” es mayor que “Hasta”, el rango cruza medianoche.</p>

        <div className="rounded-xl border border-warning/25 bg-warning/5 p-3 text-xs text-muted space-y-1">
          <div className="font-medium text-warning">Honestidad sobre Web Push</div>
          <p>• Con la app abierta: funciona notificación y sonido in-app.</p>
          <p>• Con la app cerrada: Web Push puede mostrar notificación si el navegador/SO lo permite; el sonido personalizado no se puede forzar confiablemente en web cerrada.</p>
          <p>• Para alarmas exactas y sonidos propios con app cerrada, se requiere app nativa (Capacitor), ver docs de migración.</p>
        </div>
      </GlassCard>

      <GlassCard className="space-y-3 p-5">
        <div className="flex items-center gap-2 text-primary">
          <Sparkles size={18} />
          <h2 className="font-display text-sm tracking-widest">INSTALAR PWA Y PERMISOS</h2>
        </div>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted">
          <li>En Chrome/Edge abre el menú del navegador y elige “Instalar aplicación” o “Guardar y compartir &gt; Instalar página”.</li>
          <li>En Ajustes del sitio, permite notificaciones y vuelve a pulsar “Activar Web Push” si cambiaste el permiso.</li>
          <li>En Windows: Configuración &gt; Sistema &gt; Notificaciones, activa tu navegador y desactiva “Asistente de concentración”/“No molestar”.</li>
          <li>Si una prueba no aparece, revisa DevTools &gt; Application &gt; Service Workers y confirma que el SW esté activo y controlando la página.</li>
        </ol>
      </GlassCard>

      <GlassCard className="space-y-4 p-5">
        <div className="flex items-center gap-2 text-primary">
          <User size={18} />
          <h2 className="font-display text-sm tracking-widest">CUENTA</h2>
        </div>
        <div className="rounded-xl border border-border/20 bg-white/5 px-3 py-2 text-sm">
          <span className="text-muted">Sesión:</span> <span className="font-medium text-text">{user?.email ?? '—'}</span>
        </div>
        <Button variant="ghost" className="w-full justify-center text-danger" onClick={() => void signOut()}>
          <LogOut size={16} /> Cerrar sesión
        </Button>
      </GlassCard>

      <div className="flex items-center justify-center gap-2 pb-2 text-xs text-muted">
        <Sparkles size={14} /> <span>My Life · Fase 4</span>
      </div>
    </div>
  );
}
