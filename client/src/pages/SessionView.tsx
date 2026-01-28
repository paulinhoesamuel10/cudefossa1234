import {
  useSession,
  useSessionControls,
  useUpdateSession,
  useReorderExercises,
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
  GripVertical,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useMemo, useState } from "react";
import { formatTime, getElapsed } from "@/lib/time";

// dnd-kit
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

function SortableExerciseRow(props: { id: string; children: React.ReactNode }) {
  const { id, children } = props;
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.85 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative">
      {/* Drag handle */}
      <button
        type="button"
        className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-white/5 active:scale-[0.98]"
        aria-label="Drag to reorder"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="w-5 h-5" />
      </button>

      {/* Row content (with left padding to fit handle) */}
      <div className="pl-12">{children}</div>
    </div>
  );
}

export default function SessionView() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const sessionId = params.id!;

  const { data: session } = useSession(sessionId);
  const { pause, resume, finish } = useSessionControls(sessionId);
  const updateSession = useUpdateSession();
  const reorderExercises = useReorderExercises();

  const createExercise = useCreateExercise();
  const updateExercise = useUpdateExercise();

  // Screen mode: show exercise vs show session (even if exercise is active)
  const [showExercise, setShowExercise] = useState(false);
  const [activeExerciseId, setActiveExerciseId] = useState<string | null>(null);

  // --- Edit mode (Session) ---
  const [isEditing, setIsEditing] = useState(false);
  const [draftSessionName, setDraftSessionName] = useState("");
  const [draftDurationMinutes, setDraftDurationMinutes] = useState("");
  const [draftExerciseNames, setDraftExerciseNames] = useState<
    Record<string, string>
  >({});

  // NEW: draft order for exercises (list of ids)
  const [draftExerciseOrder, setDraftExerciseOrder] = useState<string[]>([]);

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

  // DnD sensors (works on iPhone)
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 }, // prevents accidental drags while scrolling
    }),
  );

  // When entering edit mode, prefill drafts
  useEffect(() => {
    if (!isEditing) return;

    setDraftSessionName(session.name);

    if (isFinished) {
      const minutes = Math.round(sessionElapsed / 60000);
      setDraftDurationMinutes(String(minutes));
    } else {
      setDraftDurationMinutes("");
    }

    const map: Record<string, string> = {};
    for (const ex of session.exercises) map[ex.id] = ex.name;
    setDraftExerciseNames(map);

    // Prefill order from current session exercises
    setDraftExerciseOrder(session.exercises.map((ex) => ex.id));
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

    // 4) Exercise order
    if (
      draftExerciseOrder.length === session.exercises.length &&
      draftExerciseOrder.join("|") !==
        session.exercises.map((e) => e.id).join("|")
    ) {
      reorderExercises.mutate({
        sessionId: session.id,
        orderedExerciseIds: draftExerciseOrder,
      });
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

  // Build ordered exercise list for rendering while editing
  const exercisesForRender = !isEditing
    ? session.exercises
    : draftExerciseOrder
        .map((id) => session.exercises.find((ex) => ex.id === id))
        .filter(Boolean);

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
          ) : isEditing ? (
            <div className="space-y-3">
              <div className="text-xs text-muted-foreground">
                Drag the handle to reorder exercises.
              </div>

              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={({ active, over }) => {
                  if (!over) return;
                  if (active.id === over.id) return;

                  const oldIndex = draftExerciseOrder.indexOf(
                    String(active.id),
                  );
                  const newIndex = draftExerciseOrder.indexOf(String(over.id));
                  if (oldIndex === -1 || newIndex === -1) return;

                  setDraftExerciseOrder((items) =>
                    arrayMove(items, oldIndex, newIndex),
                  );
                }}
              >
                <SortableContext
                  items={draftExerciseOrder}
                  strategy={verticalListSortingStrategy}
                >
                  {exercisesForRender.map((exercise: any) => {
                    const exerciseElapsed = getElapsed(
                      exercise.startedAt,
                      exercise.finishedAt,
                      exercise.pausedAt,
                      exercise.totalPausedTime,
                    );
                    const setsCount = exercise.events.filter(
                      (e: any) => e.type === "set",
                    ).length;

                    return (
                      <SortableExerciseRow key={exercise.id} id={exercise.id}>
                        <div className="w-full glass-card rounded-2xl p-6 transition-all">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <input
                                  className="w-full rounded-xl bg-background/60 border border-white/10 px-3 py-2 text-base"
                                  value={
                                    draftExerciseNames[exercise.id] ??
                                    exercise.name
                                  }
                                  onChange={(e) =>
                                    setDraftExerciseNames((prev) => ({
                                      ...prev,
                                      [exercise.id]: e.target.value,
                                    }))
                                  }
                                />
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
                      </SortableExerciseRow>
                    );
                  })}
                </SortableContext>
              </DndContext>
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
                      isActive && "hover:border-primary/50 cursor-pointer",
                    )}
                    onClick={() => {
                      if (isActive) {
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
                          <h3 className="text-lg font-bold">{exercise.name}</h3>

                          {isActive && (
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
