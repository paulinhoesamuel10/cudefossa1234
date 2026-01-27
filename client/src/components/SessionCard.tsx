import { Link } from "wouter";
import { TimerDisplay } from "./TimerDisplay";
import { type SessionWithExercises } from "@shared/schema";
import { Play, Calendar, ChevronRight } from "lucide-react";
import { format } from "date-fns";

interface SessionCardProps {
  session: SessionWithExercises;
}

export function SessionCard({ session }: SessionCardProps) {
  const isActive = session.status === "running" || session.status === "paused";
  
  return (
    <Link href={`/session/${session.id}`} className="block group">
      <div className="relative overflow-hidden rounded-2xl bg-card border border-border/50 p-6 transition-all duration-300 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/5">
        
        {isActive && (
          <div className="absolute top-0 right-0 p-3">
             <span className="flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">
              {session.name}
            </h3>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="w-4 h-4" />
              {format(session.startedAt, "PPP 'at' p")}
            </div>
            <div className="text-xs font-mono text-muted-foreground/70 uppercase tracking-widest mt-1">
              {session.exercises.length} Exercises
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Duration</div>
              <TimerDisplay 
                startedAt={session.startedAt}
                finishedAt={session.finishedAt}
                pausedAt={session.pausedAt}
                totalPausedTime={session.totalPausedTime}
                variant="small"
                className="text-primary"
              />
            </div>
            
            <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-foreground group-hover:bg-primary group-hover:text-white transition-colors">
              <ChevronRight className="w-5 h-5 ml-0.5" />
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
