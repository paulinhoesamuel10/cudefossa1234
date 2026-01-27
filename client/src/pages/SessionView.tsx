import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useSession, useUpdateSession } from "@/hooks/use-sessions";
import { useCreateExercise } from "@/hooks/use-exercises";
import { TimerDisplay } from "@/components/TimerDisplay";
import { ActiveExercise } from "@/components/ActiveExercise";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { 
  ArrowLeft, 
  Pause, 
  Play, 
  StopCircle, 
  Plus, 
  Dumbbell,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

export default function SessionView() {
  const [, params] = useRoute("/session/:id");
  const [, setLocation] = useLocation();
  const sessionId = parseInt(params?.id || "0");
  const { data: session, isLoading, error } = useSession(sessionId);
  const updateSession = useUpdateSession();
  const createExercise = useCreateExercise();

  const [newExerciseName, setNewExerciseName] = useState("");
  const [isExerciseDialogOpen, setIsExerciseDialogOpen] = useState(false);

  // Auto-redirect if not found
  if (!sessionId) {
    setLocation("/");
    return null;
  }

  const handlePauseToggle = () => {
    if (!session) return;
    
    if (session.status === 'running') {
      // Pause logic
      updateSession.mutate({
        id: session.id,
        status: 'paused',
        pausedAt: Date.now()
      });
    } else {
      // Resume logic - backend should ideally handle totalPausedTime calc, 
      // but if we do it here:
      // totalPausedTime += (now - pausedAt)
      const now = Date.now();
      const additionalPause = session.pausedAt ? (now - session.pausedAt) : 0;
      
      updateSession.mutate({
        id: session.id,
        status: 'running',
        pausedAt: null, // clear current pause
        totalPausedTime: session.totalPausedTime + additionalPause
      });
    }
  };

  const handleFinishSession = () => {
    if (!confirm("Are you sure you want to finish this workout?")) return;
    updateSession.mutate({
      id: sessionId,
      status: 'finished',
      finishedAt: Date.now()
    }, {
      onSuccess: () => setLocation("/")
    });
  };

  const handleAddExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExerciseName.trim()) return;
    
    try {
      await createExercise.mutateAsync({
        sessionId,
        name: newExerciseName
      });
      setIsExerciseDialogOpen(false);
      setNewExerciseName("");
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-red-500">
        Session not found or error loading.
      </div>
    );
  }

  const activeExercise = session.exercises.find(e => !e.finishedAt);
  const completedExercises = session.exercises.filter(e => e.finishedAt);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Bar / Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/")} className="hover:bg-white/10">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          
          <div className="flex flex-col items-center">
            <h1 className="text-sm font-bold text-muted-foreground uppercase tracking-widest">{session.name}</h1>
            <TimerDisplay 
              startedAt={session.startedAt}
              finishedAt={session.finishedAt}
              pausedAt={session.pausedAt}
              totalPausedTime={session.totalPausedTime}
              variant="small"
              className={cn("text-xl font-mono", session.status === 'paused' ? "text-yellow-500" : "text-primary")}
            />
          </div>

          <div className="flex gap-2">
            {session.status !== 'finished' && (
              <>
                <Button 
                  size="icon" 
                  variant="ghost" 
                  onClick={handlePauseToggle}
                  className={cn("hover:bg-white/10", session.status === 'paused' && "text-yellow-500 bg-yellow-500/10")}
                >
                  {session.status === 'running' ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </Button>
                <Button 
                  size="icon" 
                  variant="ghost" 
                  className="text-red-400 hover:text-red-500 hover:bg-red-500/10"
                  onClick={handleFinishSession}
                >
                  <StopCircle className="w-5 h-5" />
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto p-4 md:p-8 space-y-8">
        {session.status === 'finished' ? (
          <div className="text-center py-20 space-y-6">
            <Trophy className="w-24 h-24 text-yellow-500 mx-auto" />
            <h2 className="text-4xl font-bold">Workout Complete!</h2>
            <div className="text-xl text-muted-foreground">
              Total Time: <TimerDisplay 
                startedAt={session.startedAt}
                finishedAt={session.finishedAt}
                pausedAt={session.pausedAt}
                totalPausedTime={session.totalPausedTime}
                variant="large"
                className="inline text-foreground"
              />
            </div>
            <Button onClick={() => setLocation("/")} size="lg" className="bg-primary">
              Back to Dashboard
            </Button>
          </div>
        ) : activeExercise ? (
          <ActiveExercise exercise={activeExercise} sessionId={session.id} />
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-6 border-2 border-dashed border-white/10 rounded-3xl bg-secondary/5">
            <div className="w-20 h-20 rounded-full bg-secondary/30 flex items-center justify-center">
              <Dumbbell className="w-10 h-10 text-muted-foreground" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold">Ready for the next exercise?</h3>
              <p className="text-muted-foreground">Add an exercise to start tracking sets and rests.</p>
            </div>
            
            <Dialog open={isExerciseDialogOpen} onOpenChange={setIsExerciseDialogOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="rounded-full px-8 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25">
                  <Plus className="mr-2 h-5 w-5" />
                  Add Exercise
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border">
                <DialogHeader>
                  <DialogTitle>Add New Exercise</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddExercise} className="space-y-4 pt-4">
                  <Input 
                    placeholder="e.g. Bench Press, Squats..." 
                    value={newExerciseName}
                    onChange={e => setNewExerciseName(e.target.value)}
                    autoFocus
                    className="text-lg py-6 bg-secondary/50 border-transparent focus:border-primary"
                  />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={() => setIsExerciseDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={!newExerciseName.trim()}>Add & Start</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        )}

        {/* Completed Exercises List */}
        {completedExercises.length > 0 && (
          <div className="pt-12 border-t border-white/5">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-6">Completed Exercises</h3>
            <div className="grid gap-3">
              {completedExercises.map(ex => (
                <div key={ex.id} className="flex items-center justify-between p-4 bg-secondary/20 rounded-xl border border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center text-green-500">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold">{ex.name}</h4>
                      <p className="text-xs text-muted-foreground">
                        {ex.events.filter(e => e.type === 'set').length} Sets
                      </p>
                    </div>
                  </div>
                  <TimerDisplay 
                    startedAt={ex.startedAt}
                    finishedAt={ex.finishedAt}
                    pausedAt={ex.pausedAt}
                    totalPausedTime={ex.totalPausedTime}
                    variant="small"
                    className="text-base text-muted-foreground"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// Icon helper
function CheckCircle2(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

// Trophy Icon Helper
function Trophy(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  )
}
