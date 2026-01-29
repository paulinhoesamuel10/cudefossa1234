import {
  useSession,
  useSessionControls,
  useUpdateSession,
  useReorderExercises,
} from "@/hooks/use-sessions-local";
import {
  useCreateExercise,
  useUpdateExercise,
  useUpdateEvent,
  useDeleteEvent,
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
  Trash2,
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

function onlyDigits(s: string) {
  return s.replace(/\D/g, "");
}
function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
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
      <button
        type="button"
        className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-white/5 active:scale-[0.98]"
        aria-label="Drag to reorder"
        style={{ touchAction: "none" }}
        onTouchStart={(e) => e.preventDefault()}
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
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();

  // Screen mode: show active exercise vs show session
  const [showExercise, setShowExercise] = useState(false);
  const [activeExerciseId, setActiveExerciseId] = useState<string | null>(null);

  // finished exercise details view
  const [exerciseDetailsId, setExerciseDetailsId] = useState<string | null>(
    null,
  );

  // Drawer edit mode (session)
  const [editOpen, setEditOpen] = useState(false);

  // Drafts (edit session)
  const [draftSessionName, setDraftSessionName] = useState("");
  const [draftMinutes, setDraftMinutes] = useState("");
  const [draftSeconds, setDraftSeconds] = useState("");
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

  // Sensors tuned for mobile drag
  const sensors = useSensors(
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 8 },
    }),
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
  );

  // Prefill drafts when opening drawer
  useEffect(() => {
    if (!editOpen) return;

    setDraftSessionName(session.name);

    if (isFinished) {
      const totalSeconds = Math.max(0, Math.round(sessionElapsed / 1000));
      const mm = Math.floor(totalSeconds / 60);
      const ss = totalSeconds % 60;
      setDraftMinutes(String(mm));
      setDraftSeconds(ss === 0 ? "" : String(ss));
    } else {
      setDraftMinutes("");
      setDraftSeconds("");
    }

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
    // close other subviews
    if (showExercise) {
      setShowExercise(false);
      setActiveExerciseId(null);
    }
    if (exerciseDetailsId) setExerciseDetailsId(null);

    setEditOpen(true);
  };

  const saveEdit = () => {
    const newName = draftSessionName.trim();
    if (newName && newName !== session.name) {
      updateSession.mutate({ id: session.id, name: newName });
    }

    // time edit only for finished sessions
    if (isFinished) {
      const mmStr = onlyDigits(draftMinutes);
      const ssStr = onlyDigits(draftSeconds);
      const mm = mmStr === "" ? 0 : Number.parseInt(mmStr, 10);
      const ssRaw = ssStr === "" ? 0 : Number.parseInt(ssStr, 10);

      if (!Number.isNaN(mm) && !Number.isNaN(ssRaw)) {
        const ss = clamp(ssRaw, 0, 59);
        const desiredElapsedMs = (mm * 60 + ss) * 1000;

        const newFinishedAt =
          session.startedAt + session.totalPausedTime + desiredElapsedMs;

        if (session.finishedAt && newFinishedAt !== session.finishedAt) {
          updateSession.mutate({ id: session.id, finishedAt: newFinishedAt });
        }
      }
    }

    // exercise names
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

    // order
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

  // ------------------------------
  // Exercise Details View (finished)
  // ------------------------------
  const detailsExercise = exerciseDetailsId
    ? session.exercises.find((ex) => ex.id === exerciseDetailsId) || null
    : null;

  const [exerciseEditOpen, setExerciseEditOpen] = useState(false);
  const [draftExerciseName, setDraftExerciseName] = useState("");

  // Set editor inside exercise details
  const [isSetEditOpen, setIsSetEditOpen] = useState(false);
  const [editingSetId, setEditingSetId] = useState<string | null>(null);
  const [setReps, setSetReps] = useState("");
  const [setWeight, setSetWeight] = useState("");
  const [setRir, setSetRir] = useState("");
  const [setRpe, setSetRpe] = useState("");
  const [setNotes, setSetNotes] = useState("");

  const openSetEditor = (eventId: string) => {
    if (!detailsExercise) return;
    const ev = detailsExercise.events.find((e) => e.id === eventId);
    setEditingSetId(eventId);

    setSetReps(ev && (ev as any).reps != null ? String((ev as any).reps) : "");
    setSetWeight(
      ev ? String((ev as any).weightKg ?? (ev as any).weight_kg ?? "") : "",
    );
    setSetRir(ev && (ev as any).rir != null ? String((ev as any).rir) : "");
    setSetRpe(ev ? String((ev as any).rpe ?? "") : "");
    setSetNotes(ev ? String((ev as any).notes ?? "") : "");
    setIsSetEditOpen(true);
  };

  const handleDeleteSet = (eventId: string) => {
    if (!detailsExercise) return;
    const ok = confirm("Delete this set? This cannot be undone.");
    if (!ok) return;

    deleteEvent.mutate({
      id: eventId,
      exerciseId: detailsExercise.id,
      sessionId: session.id,
    });
  };

  const saveSetEdits = () => {
    if (!detailsExercise || !editingSetId) return;

    const reps =
      setReps.trim() === "" ? undefined : Number.parseInt(setReps, 10);
    const rir = setRir.trim() === "" ? undefined : Number.parseInt(setRir, 10);

    const weightKg = setWeight.trim() === "" ? undefined : setWeight.trim();
    const rpe = setRpe.trim() === "" ? undefined : setRpe.trim();
    const notes = setNotes.trim() === "" ? undefined : setNotes.trim();

    updateEvent.mutate({
      id: editingSetId,
      exerciseId: detailsExercise.id,
      sessionId: session.id,
      reps,
      rir,
      rpe,
      notes,
      weightKg,
      weight_kg: weightKg, // compat
    } as any);

    setIsSetEditOpen(false);
    setEditingSetId(null);
  };

  useEffect(() => {
    if (!exerciseEditOpen || !detailsExercise) return;
    setDraftExerciseName(detailsExercise.name);
  }, [exerciseEditOpen, detailsExercise?.id]);

  // Render Exercise Details screen
  if (detailsExercise) {
    const exerciseElapsed = getElapsed(
      detailsExercise.startedAt,
      detailsExercise.finishedAt,
      detailsExercise.pausedAt,
      detailsExercise.totalPausedTime,
    );

    const setEvents = detailsExercise.events.filter((e) => e.type === "set");

    return (
      <div className="min-h-screen bg-background">
        <div className="container max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-6">
            <Button variant="ghost" onClick={() => setExerciseDetailsId(null)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Session
            </Button>
          </div>

          {/* Title row with inline Edit (as requested) */}
          <div className="mb-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3">
                  <h1 className="text-3xl md:text-4xl font-bold truncate">
                    {detailsExercise.name}
                  </h1>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setExerciseEditOpen(true)}
                    className="border-white/10"
                  >
                    <Pencil className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                </div>

                <div className="text-sm text-muted-foreground mt-2">
                  Total time:{" "}
                  <span className="font-mono text-foreground">
                    {formatTime(exerciseElapsed)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-bold text-muted-foreground uppercase tracking-widest">
              Sets
            </h2>

            {setEvents.length === 0 ? (
              <div className="glass-card rounded-2xl p-8 text-center">
                <p className="text-muted-foreground">
                  No sets recorded for this exercise.
                </p>
              </div>
            ) : (
              setEvents.map((ev, idx) => {
                const evElapsed = ev.finishedAt
                  ? getElapsed(
                      ev.startedAt,
                      ev.finishedAt,
                      ev.pausedAt,
                      ev.totalPausedTime,
                    )
                  : 0;

                const reps = (ev as any).reps;
                const weight = (ev as any).weightKg ?? (ev as any).weight_kg;
                const rir = (ev as any).rir;
                const rpe = (ev as any).rpe;
                const notes = (ev as any).notes;

                return (
                  <div
                    key={ev.id}
                    className="glass-card rounded-2xl p-5 border border-white/10"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <div className="text-sm font-bold text-foreground">
                            Set {idx + 1}
                          </div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {ev.finishedAt
                              ? formatTime(evElapsed)
                              : "In progress"}
                          </div>
                        </div>

                        <div className="mt-2 text-sm text-muted-foreground">
                          <div>
                            <span className="text-foreground font-medium">
                              {reps ?? "—"}
                            </span>{" "}
                            reps
                            {"  "}•{"  "}
                            <span className="text-foreground font-medium">
                              {weight && String(weight).trim() !== ""
                                ? `${weight}kg`
                                : "—"}
                            </span>
                            {"  "}•{"  "}
                            RIR{" "}
                            <span className="text-foreground font-medium">
                              {rir ?? "—"}
                            </span>
                            {"  "}•{"  "}
                            RPE{" "}
                            <span className="text-foreground font-medium">
                              {rpe ?? "—"}
                            </span>
                          </div>

                          {notes && String(notes).trim() !== "" && (
                            <div className="mt-2 text-xs text-muted-foreground">
                              Notes:{" "}
                              <span className="text-foreground">
                                {String(notes)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right-side actions: Edit + Delete */}
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openSetEditor(ev.id)}
                          className="border-white/10"
                        >
                          <Pencil className="w-4 h-4 mr-2" />
                          Edit
                        </Button>

                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDeleteSet(ev.id)}
                          className="border-white/10 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                          title="Delete set"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Drawer: edit exercise name */}
        <Drawer open={exerciseEditOpen} onOpenChange={setExerciseEditOpen}>
          <DrawerContent className="border-white/10">
            <DrawerHeader className="text-left">
              <DrawerTitle>Edit Exercise</DrawerTitle>
              <DrawerDescription>Rename this exercise.</DrawerDescription>
            </DrawerHeader>

            <div className="px-4 pb-2 space-y-2">
              <label className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
                Exercise name
              </label>
              <input
                className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base"
                value={draftExerciseName}
                onChange={(e) => setDraftExerciseName(e.target.value)}
                placeholder="Exercise name"
              />
            </div>

            <DrawerFooter className="border-t border-white/10">
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  onClick={() => setExerciseEditOpen(false)}
                  className="h-12 rounded-2xl"
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    const name = draftExerciseName.trim();
                    if (name && name !== detailsExercise.name) {
                      updateExercise.mutate({
                        id: detailsExercise.id,
                        sessionId: session.id,
                        name,
                      } as any);
                    }
                    setExerciseEditOpen(false);
                  }}
                  className="h-12 rounded-2xl btn-primary"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save
                </Button>
              </div>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>

        {/* Drawer: edit set execution */}
        <Drawer open={isSetEditOpen} onOpenChange={setIsSetEditOpen}>
          <DrawerContent className="border-white/10">
            <DrawerHeader className="text-left">
              <DrawerTitle>Edit Set</DrawerTitle>
              <DrawerDescription>
                Fix reps / weight / RIR / RPE / notes.
              </DrawerDescription>
            </DrawerHeader>

            <div className="px-4 pb-2 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Reps</label>
                  <input
                    className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base font-mono"
                    inputMode="numeric"
                    placeholder="e.g. 10"
                    value={setReps}
                    onChange={(e) => setSetReps(onlyDigits(e.target.value))}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">
                    Weight (kg)
                  </label>
                  <input
                    className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base font-mono"
                    inputMode="decimal"
                    placeholder="e.g. 22.5"
                    value={setWeight}
                    onChange={(e) => setSetWeight(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">RIR</label>
                  <input
                    className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base font-mono"
                    inputMode="numeric"
                    placeholder="e.g. 2"
                    value={setRir}
                    onChange={(e) => setSetRir(onlyDigits(e.target.value))}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">RPE</label>
                  <input
                    className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base font-mono"
                    inputMode="decimal"
                    placeholder="e.g. 8 or 7.5"
                    value={setRpe}
                    onChange={(e) => setSetRpe(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Notes</label>
                <textarea
                  className="w-full min-h-[90px] rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base"
                  placeholder="Optional notes..."
                  value={setNotes}
                  onChange={(e) => setSetNotes(e.target.value)}
                />
              </div>
            </div>

            <DrawerFooter className="border-t border-white/10">
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  onClick={() => setIsSetEditOpen(false)}
                  className="h-12 rounded-2xl"
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
                <Button
                  onClick={saveSetEdits}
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

  // If showing active exercise (running)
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

  // session screen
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

        {/* Exercises list */}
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
                      "cursor-pointer hover:border-primary/50",
                    )}
                    onClick={() => {
                      if (isActive) {
                        setActiveExerciseId(exercise.id);
                        setShowExercise(true);
                      } else {
                        setExerciseDetailsId(exercise.id);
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

      {/* EDIT SESSION DRAWER */}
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
                  <div className="flex items-center justify-center gap-2">
                    <div className="flex-1">
                      <label className="text-xs text-muted-foreground">
                        MM
                      </label>
                      <input
                        className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base font-mono text-center"
                        inputMode="numeric"
                        placeholder="00"
                        value={draftMinutes}
                        onChange={(e) =>
                          setDraftMinutes(onlyDigits(e.target.value))
                        }
                      />
                    </div>

                    <div className="pt-5 text-2xl font-mono text-muted-foreground">
                      :
                    </div>

                    <div className="flex-1">
                      <label className="text-xs text-muted-foreground">
                        SS
                      </label>
                      <input
                        className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base font-mono text-center"
                        inputMode="numeric"
                        placeholder="00"
                        value={draftSeconds}
                        onChange={(e) => {
                          const digits = onlyDigits(e.target.value);
                          if (digits === "") {
                            setDraftSeconds("");
                            return;
                          }
                          const n = Number.parseInt(digits, 10);
                          if (Number.isNaN(n)) {
                            setDraftSeconds("");
                            return;
                          }
                          setDraftSeconds(String(clamp(n, 0, 59)));
                        }}
                      />
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground mt-2 text-center">
                    Seconds are optional (empty = 00). Valid range: 0–59.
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
                  Hold the handle briefly, then drag to reorder.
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
