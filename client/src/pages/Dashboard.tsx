import { useSessions } from "@/hooks/use-sessions";
import { CreateSessionDialog } from "@/components/CreateSessionDialog";
import { SessionCard } from "@/components/SessionCard";
import { Loader2, Trophy, Clock, Zap } from "lucide-react";

export default function Dashboard() {
  const { data: sessions, isLoading, error } = useSessions();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-red-500">
        Error loading sessions.
      </div>
    );
  }

  const activeSessions = sessions?.filter(s => s.status === "running" || s.status === "paused") || [];
  const historySessions = sessions?.filter(s => s.status === "finished") || [];

  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-secondary/20 border-b border-white/5">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-accent/5" />
        <div className="max-w-4xl mx-auto px-6 py-16 relative">
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-white mb-4">
            Workout<span className="text-primary">Timer</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl mb-8">
            Track your progress, manage your sets, and crush your goals with precision timing.
          </p>
          <CreateSessionDialog />
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12 space-y-12">
        {/* Active Sessions */}
        {activeSessions.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-6">
              <Zap className="w-5 h-5 text-yellow-500" />
              <h2 className="text-xl font-bold uppercase tracking-widest text-muted-foreground">Active Now</h2>
            </div>
            <div className="grid gap-4">
              {activeSessions.map(session => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          </section>
        )}

        {/* History */}
        <section>
          <div className="flex items-center gap-2 mb-6">
            <Clock className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold uppercase tracking-widest text-muted-foreground">History</h2>
          </div>
          
          {historySessions.length === 0 ? (
            <div className="text-center py-20 rounded-3xl border border-dashed border-white/10 bg-secondary/10">
              <Trophy className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">No completed workouts yet. Start one today!</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {historySessions.map(session => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
