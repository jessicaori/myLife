export function LoadingScreen({ message = 'Cargando...' }: { message?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-panel flex flex-col items-center gap-4 px-8 py-10">
        <div className="h-12 w-12 animate-spin rounded-full border-2 border-primary/30 border-t-primary shadow-glow" />
        <p className="font-display tracking-wide text-muted">{message}</p>
      </div>
    </div>
  );
}
