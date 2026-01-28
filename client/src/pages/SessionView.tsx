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

// Drawer (iOS-like sheet)
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";

// dnd-kit
import {
  DndContext,
  closestCenter,
  MouseSensor,
  TouchSensor,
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

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function msToMMSS(ms: number) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const mm = Math.floor(totalSeconds / 60);
  const ss = totalSeconds % 60;
  return `${pad2(mm)}:${pad2(ss)}`;
}

function normalizeToMMSS(input: string) {
  const digits = input.replace(/\D/g, "").slice(0, 4); // mmss
  const mm = digits.slice(0, 2);
  const ss = digits.slice(2, 4);

  if (digits.length <= 2) return `${mm.padEnd(2, "0")}:00`;
  return `${mm}:${ss.padEnd(2, "0")}`;
}

function parseMMSS(value: string): number | null {
  const m = value.match(/^(\d{2}):(\d{2})$/);
  if (!m) return null;
  const mm = Number(m[1]);
  const ss = Number(m[2]);
  if (Number.isNaN(mm) || Number.isNaN(ss)) return null;
  if (ss > 59) return null;
  return (mm * 60 + ss) * 1000;
}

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
      {/* Drag handle (IMPORTANT: prevents scroll on touch) */}
      <button
        type="button"
        className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-white/5 active:scale-[0.98]"
        aria-label="Drag to reorder"
        style={{ touchAction: "none" }}
        onTouchStart={(e) => {
          // Prevent the browser from treating it as a scroll gesture
          e.preventDefault();
        }}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="w-5 h-5" />
      </button>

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

  // Drawer edit mode
  const [editOpen, setEditOpen] = useState(false);

  // Drafts (edit session)
  const [draftSessionName, setDraftSessionName] = useState("");
  const [draftDurationMMSS, setDraftDurationMMSS] = useState("00:00");
  const [draftExerciseNames, setDraftExerciseNames] = useState<
    Record<string, string>
  >({});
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

  // ✅ Sensors tuned for mobile:
  // - Touch: press & hold (delay) before dragging (prevents accidental scroll)
  // - Mouse: small distance
  const sensors = useSensors(
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 220,
        tolerance: 8,
      },
    }),
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
  );

  // Prefill drafts when opening drawer
  useEffect(() => {
    if (!editOpen) return;

    setDraftSessionName(session.name);

    if (isFinished) setDraftDurationMMSS(msToMMSS(sessionElapsed));
    else setDraftDurationMMSS("00:00");

    const map: Record<string, string> = {};
    for (const ex of session.exercises) map[ex.id] = ex.name;
    setDraftExerciseNames(map);

    setDraftExerciseOrder(session.exercises.map((ex) => ex.id));
  }, [editOpen, session.name, session.exercises, isFinished, sessionElapsed]);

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

  const openEditDrawer = () => {
    if (showExercise) {
      setShowExercise(false);
      setActiveExerciseId(null);
    }
    setEditOpen(true);
  };

  const saveEdit = () => {
    const newName = draftSessionName.trim();
    if (newName && newName !== session.name) {
      updateSession.mutate({ id: session.id, name: newName });
    }

    if (isFinished) {
      const desiredElapsedMs = parseMMSS(draftDurationMMSS);
      if (desiredElapsedMs !== null) {
        const newFinishedAt =
          session.startedAt + session.totalPausedTime + desiredElapsedMs;

        if (session.finishedAt && newFinishedAt !== session.finishedAt) {
          updateSession.mutate({ id: session.id, finishedAt: newFinishedAt });
        }
      }
    }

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

    setEditOpen(false);
  };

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

  const exercisesForRender =
    draftExerciseOrder.length > 0
      ? draftExerciseOrder
          .map((id) => session.exercises.find((ex) => ex.id === id))
          .filter(Boolean)
      : session.exercises;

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
              onClick={openEditDrawer}
              className="border-white/10"
            >
              <Pencil className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-bold">{session.name}</h1>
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
            <TimerDisplay
              startedAt={session.startedAt}
              finishedAt={session.finishedAt}
              pausedAt={session.pausedAt}
              totalPausedTime={session.totalPausedTime}
              variant="huge"
            />
          </div>
        </div>

        {/* Session Controls */}
        {!isFinished && (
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
        {!isFinished && !currentExercise && (
          <Button
            onClick={handleStartExercise}
            size="lg"
            className="w-full h-16 text-lg mb-8 btn-primary"
          >
            <Plus className="w-6 h-6 mr-2" />
            Start Exercise
          </Button>
        )}

        {!isFinished && currentExercise && (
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

        {/* Exercises List (view mode) */}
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

      {/* EDIT DRAWER (iOS-like) */}
      <Drawer open={editOpen} onOpenChange={setEditOpen}>
        <DrawerContent className="border-white/10">
          <DrawerHeader className="text-left">
            <DrawerTitle>Edit Session</DrawerTitle>
            <DrawerDescription>
              Update session name, time, and reorder exercises.
            </DrawerDescription>
          </DrawerHeader>

          <div className="px-4 pb-2 max-h-[65vh] overflow-auto space-y-6">
            {/* Session name */}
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

            {/* Session time */}
            <div className="glass-card rounded-2xl p-5 border border-white/10">
              <div className="text-center space-y-2">
                <div className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
                  Session time
                </div>
                <div className="text-4xl font-mono font-bold">
                  {formatTime(sessionElapsed)}
                </div>
                <div className="text-sm text-muted-foreground">
                  {isFinished
                    ? "Edit the total duration (mm:ss)."
                    : "Time cannot be edited while session is active."}
                </div>
              </div>

              {isFinished && (
                <div className="mt-4">
                  <input
                    className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base font-mono text-center tracking-widest"
                    inputMode="numeric"
                    value={draftDurationMMSS}
                    onChange={(e) =>
                      setDraftDurationMMSS(normalizeToMMSS(e.target.value))
                    }
                    placeholder="00:00"
                  />
                  <div className="text-xs text-muted-foreground mt-2 text-center">
                    Format: <span className="font-mono">MM:SS</span>
                  </div>
                </div>
              )}
            </div>

            {/* Exercises reorder + rename */}
            {session.exercises.length > 0 && (
              <div className="space-y-3">
                <div className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
                  Exercises
                </div>
                <div className="text-xs text-muted-foreground">
                  Hold the handle for a moment, then drag to reorder.
                </div>

                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  autoScroll={false}
                  onDragEnd={({ active, over }) => {
                    if (!over) return;
                    if (active.id === over.id) return;

                    const oldIndex = draftExerciseOrder.indexOf(
                      String(active.id),
                    );
                    const newIndex = draftExerciseOrder.indexOf(
                      String(over.id),
                    );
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
                    <div className="space-y-3">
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
                          <SortableExerciseRow
                            key={exercise.id}
                            id={exercise.id}
                          >
                            <div className="w-full glass-card rounded-2xl p-5 border border-white/10">
                              <div className="space-y-2">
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

                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                  <span>{setsCount} sets</span>
                                  <span className="font-mono">
                                    {formatTime(exerciseElapsed)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </SortableExerciseRow>
                        );
                      })}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>
            )}
          </div>

          <DrawerFooter className="border-t border-white/10">
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={() => setEditOpen(false)}
                className="h-12 rounded-2xl"
              >
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
              <Button
                onClick={saveEdit}
                className="h-12 rounded-2xl btn-primary"
              >
                <Save className="w-4 h-4 mr-2" />
                Save
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
