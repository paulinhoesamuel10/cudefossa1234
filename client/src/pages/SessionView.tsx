import {
  useSession,
  useSessionControls,
  useUpdateSession,
} from "@/hooks/use-sessions-local";
import {
  useCreateExercise,
  useUpdateExercise,
} from "@/hooks/use-exercises-local";
import { useParams, useLocation } from "wouter";
import { ActiveExercise } from "@/components/ActiveExercise";
import { TimerDisplay } from "@/components/TimerDisplay";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Play,
  Pause,
  Square,
  Plus,
  CheckCircle2,
  Dumbbell,
  Pencil,
  Save,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useMemo, useState } from "react";
import { formatTime, getElapsed } from "@/lib/time";

export default function SessionView() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const sessionId = params.id!;

  const { data: session } = useSession(sessionId);
  const { pause, resume, finish } = useSessionControls(sessionId);
  const updateSession = useUpdateSession();

  const createExercise = useCreateExercise();
  const updateExercise = useUpdateExercise();

  // Screen mode: show exercise vs show session (even if exercise is active)
  const [showExercise, setShowExercise] = useState(false);
  const [activeExerciseId, setActiveExerciseId] = useState<string | null>(null);

  // --- Edit mode (Session) ---
  const [isEditing, setIsEditing] = useState(false);
  const [draftSessionName, setDraftSessionName] = useState("");
  const [draftDurationMinutes, setDraftDurationMinutes] = useState(""); // manual total time (minutes)
  const [draftExerciseNames, setDraftExerciseNames] = useState<
    Record<string, string>
  >({});

  if (!session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Session not found</p>
          <Button onClick={() => setLocation("/")} className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const isPaused = session.status === "paused";
  const isFinished = session.status === "finished";

  const currentExercise = session.exercises.find((ex) => !ex.finishedAt);

  const exerciseToShow = showExercise
    ? activeExerciseId
      ? session.exercises.find((ex) => ex.id === activeExerciseId)
      : currentExercise
    : null;

  // Helper: compute current session elapsed (ms)
  const sessionElapsed = useMemo(() => {
    return getElapsed(
      session.startedAt,
      session.finishedAt,
      session.pausedAt,
      session.totalPausedTime,
    );
  }, [
    session.startedAt,
    session.finishedAt,
    session.pausedAt,
    session.totalPausedTime,
  ]);

  // When entering edit mode, prefill drafts
  useEffect(() => {
    if (!isEditing) return;

    setDraftSessionName(session.name);

    // If session is finished, prefill duration minutes from current elapsed
    if (isFinished) {
      const minutes = Math.round(sessionElapsed / 60000);
      setDraftDurationMinutes(String(minutes));
    } else {
      setDraftDurationMinutes(""); // only allow manual time for finished sessions
    }

    const map: Record<string, string> = {};
    for (const ex of session.exercises) map[ex.id] = ex.name;
    setDraftExerciseNames(map);
  }, [isEditing, session.name, session.exercises, isFinished, sessionElapsed]);

  const handleStartExercise = () => {
    const exercise = createExercise.mutate({
      sessionId,
      name: `Exercise ${session.exercises.length + 1}`,
    });

    if (exercise) {
      setActiveExerciseId(exercise.id);
      setShowExercise(true);
    } else {
      setActiveExerciseId(null);
      setShowExercise(true);
    }
  };

  const handleFinishSession = () => {
    if (confirm("Are you sure you want to end this session?")) {
      finish();
      setLocation("/");
    }
  };

  const handleToggleEdit = () => {
    // Only edit on the Session screen
    if (showExercise) {
      setShowExercise(false);
      setActiveExerciseId(null);
    }
    setIsEditing((v) => !v);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
  };

  const handleSaveEdit = () => {
    // 1) Session name
    const newName = draftSessionName.trim();
    if (newName && newName !== session.name) {
      updateSession.mutate({
        id: session.id,
        name: newName,
      });
    }

    // 2) Session total time (ONLY for finished sessions)
    // We want displayed elapsed = X minutes. Elapsed formula = (finishedAt - startedAt) - totalPausedTime.
    // So => finishedAt = startedAt + totalPausedTime + desiredElapsed
    if (isFinished && draftDurationMinutes.trim() !== "") {
      const mins = Number.parseInt(draftDurationMinutes.trim(), 10);
      if (!Number.isNaN(mins) && mins >= 0) {
        const desiredElapsedMs = mins * 60_000;
        const newFinishedAt =
          session.startedAt + session.totalPausedTime + desiredElapsedMs;

        if (session.finishedAt && newFinishedAt !== session.finishedAt) {
          updateSession.mutate({
            id: session.id,
            finishedAt: newFinishedAt,
          });
        }
      }
    }

    // 3) Exercise names
    for (const ex of session.exercises) {
      const draft = (draftExerciseNames[ex.id] ?? ex.name).trim();
      if (draft && draft !== ex.name) {
        updateExercise.mutate({
          id: ex.id,
          sessionId: session.id,
          name: draft,
        } as any);
      }
    }

    setIsEditing(false);
  };

  // If showing an exercise
  if (exerciseToShow && !exerciseToShow.finishedAt) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container max-w-4xl mx-auto px-4 py-8">
          <Button
            variant="ghost"
            onClick={() => {
              setShowExercise(false);
              setActiveExerciseId(null);
            }}
            className="mb-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Session
          </Button>

          <ActiveExercise exercise={exerciseToShow} sessionId={sessionId} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <Button variant="ghost" onClick={() => setLocation("/")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>

            {/* Edit button */}
            <Button
              variant="outline"
              onClick={handleToggleEdit}
              className="border-white/10"
            >
              <Pencil className="w-4 h-4 mr-2" />
              {isEditing ? "Editing" : "Edit"}
            </Button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              {!isEditing ? (
                <h1 className="text-3xl md:text-4xl font-bold">
                  {session.name}
                </h1>
              ) : (
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
                    Session name
                  </label>
                  <input
                    className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base"
                    value={draftSessionName}
                    onChange={(e) => setDraftSessionName(e.target.value)}
                    placeholder="Session name"
                  />
                </div>
              )}
            </div>

            {!isFinished && (
              <span
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
                  isPaused
                    ? "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20"
                    : "bg-primary/10 text-primary border border-primary/20",
                )}
              >
                {isPaused ? "Paused" : "Active"}
              </span>
            )}
          </div>
        </div>

        {/* Session Timer */}
        <div className="glass-card rounded-3xl p-8 md:p-12 mb-6">
          <div className="text-center space-y-4">
            <p className="text-sm text-muted-foreground uppercase tracking-widest font-bold">
              Session Time
            </p>

            {!isEditing ? (
              <TimerDisplay
                startedAt={session.startedAt}
                finishedAt={session.finishedAt}
                pausedAt={session.pausedAt}
                totalPausedTime={session.totalPausedTime}
                variant="huge"
              />
            ) : (
              <div className="space-y-3">
                <div className="text-4xl md:text-6xl font-mono font-bold">
                  {formatTime(sessionElapsed)}
                </div>

                {/* Only editable for finished sessions */}
                <div className="text-sm text-muted-foreground">
                  {isFinished
                    ? "Edit the total duration (minutes)."
                    : "Total time cannot be edited while session is active."}
                </div>

                {isFinished && (
                  <div className="max-w-xs mx-auto">
                    <input
                      className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base"
                      inputMode="numeric"
                      value={draftDurationMinutes}
                      onChange={(e) => setDraftDurationMinutes(e.target.value)}
                      placeholder="e.g. 45"
                    />
                    <div className="text-xs text-muted-foreground mt-2">
                      This changes the displayed total time only (by adjusting
                      the session finish timestamp).
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Edit mode action bar */}
        {isEditing && (
          <div className="flex gap-3 mb-8">
            <Button
              onClick={handleSaveEdit}
              size="lg"
              className="flex-1 btn-primary"
            >
              <Save className="w-5 h-5 mr-2" />
              Save changes
            </Button>
            <Button
              onClick={handleCancelEdit}
              size="lg"
              variant="outline"
              className="flex-1 btn-outline"
            >
              <X className="w-5 h-5 mr-2" />
              Cancel
            </Button>
          </div>
        )}

        {/* Session Controls */}
        {!isFinished && !isEditing && (
          <div className="flex flex-wrap gap-3 mb-8">
            <Button
              onClick={isPaused ? resume : pause}
              size="lg"
              variant="outline"
              className="flex-1 btn-outline"
            >
              {isPaused ? (
                <>
                  <Play className="w-5 h-5 mr-2" />
                  Resume
                </>
              ) : (
                <>
                  <Pause className="w-5 h-5 mr-2" />
                  Pause
                </>
              )}
            </Button>
            <Button
              onClick={handleFinishSession}
              size="lg"
              variant="outline"
              className="flex-1 btn-danger"
            >
              <Square className="w-5 h-5 mr-2" />
              End Session
            </Button>
          </div>
        )}

        {/* Start/Continue Exercise */}
        {!isFinished && !isEditing && !currentExercise && (
          <Button
            onClick={handleStartExercise}
            size="lg"
            className="w-full h-16 text-lg mb-8 btn-primary"
          >
            <Plus className="w-6 h-6 mr-2" />
            Start Exercise
          </Button>
        )}

        {!isFinished && !isEditing && currentExercise && (
          <Button
            onClick={() => {
              setActiveExerciseId(currentExercise.id);
              setShowExercise(true);
            }}
            size="lg"
            className="w-full h-16 text-lg mb-8 btn-primary"
          >
            Continue Active Exercise
          </Button>
        )}

        {/* Exercises List */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-muted-foreground uppercase tracking-widest">
            Exercises
          </h2>

          {session.exercises.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center">
              <Dumbbell className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
              <p className="text-muted-foreground">
                No exercises yet. Start your first exercise!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {session.exercises.map((exercise) => {
                const exerciseElapsed = getElapsed(
                  exercise.startedAt,
                  exercise.finishedAt,
                  exercise.pausedAt,
                  exercise.totalPausedTime,
                );
                const isActive = !exercise.finishedAt;
                const setsCount = exercise.events.filter(
                  (e) => e.type === "set",
                ).length;

                return (
                  <div
                    key={exercise.id}
                    className={cn(
                      "w-full glass-card rounded-2xl p-6 transition-all",
                      !isEditing &&
                        isActive &&
                        "hover:border-primary/50 cursor-pointer",
                    )}
                    onClick={() => {
                      if (!isEditing && isActive) {
                        setActiveExerciseId(exercise.id);
                        setShowExercise(true);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          {!isEditing ? (
                            <h3 className="text-lg font-bold">
                              {exercise.name}
                            </h3>
                          ) : (
                            <input
                              className="w-full rounded-xl bg-background/60 border border-white/10 px-3 py-2 text-base"
                              value={
                                draftExerciseNames[exercise.id] ?? exercise.name
                              }
                              onChange={(e) =>
                                setDraftExerciseNames((prev) => ({
                                  ...prev,
                                  [exercise.id]: e.target.value,
                                }))
                              }
                            />
                          )}

                          {!isEditing && isActive && (
                            <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary text-xs font-bold uppercase">
                              Active
                            </span>
                          )}
                          {exercise.finishedAt && (
                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                          )}
                        </div>

                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>{setsCount} sets</span>
                          <span className="font-mono">
                            {formatTime(exerciseElapsed)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
