import { useMemo, useState } from "react";
import { useLocation, useParams } from "wouter";

import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

import { ActiveExercise } from "@/components/ActiveExercise";
import { formatTime, getElapsed } from "@/lib/time";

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

import { SessionHeader } from "./session/SessionHeader";
import { SessionClock } from "./session/SessionClock";
import { SessionControls } from "./session/SessionControls";
import { ExerciseLauncher } from "./session/ExerciseLauncher";
import { ExerciseList } from "./session/ExerciseList";
import { EditSessionDrawer } from "./session/EditSessionDrawer";
import { EditSessionName } from "./session/EditSessionName";
import { ExerciseDetailsView } from "./session/ExerciseDetailsView";
import { useI18n } from "@/i18n/LanguageContext";

function onlyDigits(s: string) {
  return s.replace(/\D/g, "");
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export default function SessionView() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const sessionId = String((params as any).id ?? "");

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

  const { t } = useI18n();

  if (!session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">{t.session.sessionNotFound}</p>
          <Button onClick={() => setLocation("/")} className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t.session.backToDashboard}
          </Button>
        </div>
      </div>
    );
  }

  const isPaused = session.status === "paused";
  const isFinished = session.status === "finished";

  const currentExercise = session.exercises.find((ex: any) => !ex.finishedAt);

  const exerciseToShow = showExercise
    ? activeExerciseId
      ? session.exercises.find((ex: any) => ex.id === activeExerciseId)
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

  const handleStartExercise = () => {
    const exercise = createExercise.mutate({
      sessionId,
      name: t.session.exerciseNameDefault(session.exercises.length + 1),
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
    const ok = confirm(t.confirmations.endSession);
    if (!ok) return;

    finish();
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
        session.exercises.map((e: any) => e.id).join("|")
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
    ? session.exercises.find((ex: any) => ex.id === exerciseDetailsId) || null
    : null;

  if (detailsExercise) {
    return (
      <ExerciseDetailsView
        exercise={detailsExercise as any}
        sessionId={sessionId}
        onBack={() => setExerciseDetailsId(null)}
        updateExercise={updateExercise as any}
        updateEvent={updateEvent as any}
        deleteEvent={deleteEvent as any}
      />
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
            {t.session.backToSession}
          </Button>

          <ActiveExercise exercise={exerciseToShow} sessionId={sessionId} />
        </div>
      </div>
    );
  }

  // session screen
  const exercisesForRender =
    draftExerciseOrder.length > 0
      ? (draftExerciseOrder
          .map((id) => session.exercises.find((ex: any) => ex.id === id))
          .filter(Boolean) as any)
      : session.exercises;

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-4xl mx-auto px-4 py-8">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" onClick={() => setLocation("/")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t.session.backToDashboard}
          </Button>
        </div>

        {/* Title + Name Edit */}
        <div className="mb-8">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <SessionHeader
                title={session.name}
                isPaused={isPaused}
                isFinished={isFinished}
              />
            </div>

            <EditSessionName
              currentName={session.name}
              onSaveName={(newName) => {
                const trimmed = newName.trim();
                if (trimmed && trimmed !== session.name) {
                  updateSession.mutate({ id: session.id, name: trimmed });
                }
              }}
            />
          </div>
        </div>

        {/* Session Timer */}
        <SessionClock
          startedAt={session.startedAt}
          finishedAt={session.finishedAt}
          pausedAt={session.pausedAt}
          totalPausedTime={session.totalPausedTime}
        />

        {/* Session Controls */}
        <SessionControls
          isFinished={isFinished}
          isPaused={isPaused}
          onTogglePause={isPaused ? resume : pause}
          onEndSession={handleFinishSession}
        />

        {/* Start/Continue Exercise */}
        <ExerciseLauncher
          isFinished={isFinished}
          hasCurrentExercise={!!currentExercise}
          onStartExercise={handleStartExercise}
          onContinueExercise={() => {
            if (!currentExercise) return;
            setActiveExerciseId(currentExercise.id);
            setShowExercise(true);
          }}
        />

        {/* Exercises list */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-muted-foreground uppercase tracking-widest">
            {t.session.exercises}
          </h2>

          <ExerciseList
            exercises={session.exercises}
            onOpenActiveExercise={(exerciseId) => {
              setActiveExerciseId(exerciseId);
              setShowExercise(true);
            }}
            onOpenFinishedExercise={(exerciseId) => {
              setExerciseDetailsId(exerciseId);
            }}
          />
        </div>
      </div>

      {/* Edit Session Drawer (full) */}
      <EditSessionDrawer
        open={editOpen}
        onOpenChange={setEditOpen}
        sessionId={sessionId}
        sessionName={session.name}
        isFinished={isFinished}
        sessionElapsedMs={sessionElapsed}
        sessionStartedAt={session.startedAt}
        sessionFinishedAt={session.finishedAt}
        sessionPausedAt={session.pausedAt}
        sessionTotalPausedTime={session.totalPausedTime}
        exercises={session.exercises}
        exercisesForRender={exercisesForRender as any}
        draftSessionName={draftSessionName}
        setDraftSessionName={setDraftSessionName}
        draftMinutes={draftMinutes}
        setDraftMinutes={setDraftMinutes}
        draftSeconds={draftSeconds}
        setDraftSeconds={setDraftSeconds}
        draftExerciseNames={draftExerciseNames}
        setDraftExerciseNames={setDraftExerciseNames as any}
        draftExerciseOrder={draftExerciseOrder}
        setDraftExerciseOrder={setDraftExerciseOrder as any}
        onSave={saveEdit}
      />
    </div>
  );
}
