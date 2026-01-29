import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";
import { formatTime, getElapsed } from "@/lib/time";
import { Pencil, Save, X, Trash2, ArrowLeft } from "lucide-react";
import { useI18n } from "@/i18n/LanguageContext";

function onlyDigits(s: string) {
  return s.replace(/\D/g, "");
}

type Exercise = {
  id: string;
  name: string;
  startedAt: number;
  finishedAt: number | null;
  pausedAt: number | null;
  totalPausedTime: number;
  events: any[];
};

type Props = {
  exercise: Exercise;
  sessionId: string;
  onBack: () => void;

  updateExercise: { mutate: (args: any) => void };
  updateEvent: { mutate: (args: any) => void };
  deleteEvent: { mutate: (args: any) => void };
};

export function ExerciseDetailsView({
  exercise,
  sessionId,
  onBack,
  updateExercise,
  updateEvent,
  deleteEvent,
}: Props) {
  const { t } = useI18n();

  const exerciseElapsed = getElapsed(
    exercise.startedAt,
    exercise.finishedAt,
    exercise.pausedAt,
    exercise.totalPausedTime,
  );

  const setEvents = exercise.events.filter((e: any) => e.type === "set");

  // Drawer: edit exercise name
  const [exerciseEditOpen, setExerciseEditOpen] = useState(false);
  const [draftExerciseName, setDraftExerciseName] = useState("");

  useEffect(() => {
    if (!exerciseEditOpen) return;
    setDraftExerciseName(exercise.name);
  }, [exerciseEditOpen, exercise.name]);

  // Drawer: edit set
  const [isSetEditOpen, setIsSetEditOpen] = useState(false);
  const [editingSetId, setEditingSetId] = useState<string | null>(null);
  const [setReps, setSetReps] = useState("");
  const [setWeight, setSetWeight] = useState("");
  const [setRir, setSetRir] = useState("");
  const [setRpe, setSetRpe] = useState("");
  const [setNotes, setSetNotes] = useState("");

  const openSetEditor = (eventId: string) => {
    const ev = exercise.events.find((e: any) => e.id === eventId);
    setEditingSetId(eventId);

    setSetReps(ev && ev.reps != null ? String(ev.reps) : "");
    setSetWeight(String(ev?.weightKg ?? ev?.weight_kg ?? ""));
    setSetRir(ev && ev.rir != null ? String(ev.rir) : "");
    setSetRpe(String(ev?.rpe ?? ""));
    setSetNotes(String(ev?.notes ?? ""));

    setIsSetEditOpen(true);
  };

  const handleDeleteSet = (eventId: string) => {
    const ok = confirm(t.confirmations.deleteSet);
    if (!ok) return;

    deleteEvent.mutate({
      id: eventId,
      exerciseId: exercise.id,
      sessionId,
    });
  };

  const saveSetEdits = () => {
    if (!editingSetId) return;

    const reps =
      setReps.trim() === "" ? undefined : Number.parseInt(setReps, 10);
    const rir =
      setRir.trim() === "" ? undefined : Number.parseInt(setRir, 10);

    const weightKg = setWeight.trim() === "" ? undefined : setWeight.trim();
    const rpe = setRpe.trim() === "" ? undefined : setRpe.trim();
    const notes = setNotes.trim() === "" ? undefined : setNotes.trim();

    updateEvent.mutate({
      id: editingSetId,
      exerciseId: exercise.id,
      sessionId,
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

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t.session.backToSession}
          </Button>
        </div>

        {/* Title row */}
        <div className="mb-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3">
                <h1 className="text-3xl md:text-4xl font-bold truncate">
                  {exercise.name}
                </h1>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setExerciseEditOpen(true)}
                  className="border-white/10"
                >
                  <Pencil className="w-4 h-4 mr-2" />
                  {t.common.edit}
                </Button>
              </div>

              <div className="text-sm text-muted-foreground mt-2">
                {t.exercise.totalTime}:{" "}
                <span className="font-mono text-foreground">
                  {formatTime(exerciseElapsed)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sets */}
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-muted-foreground uppercase tracking-widest">
            {t.exercise.sets}
          </h2>

          {setEvents.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center">
              <p className="text-muted-foreground">
                {t.exercise.emptySets}
              </p>
            </div>
          ) : (
            setEvents.map((ev: any, idx: number) => {
              const evElapsed = ev.finishedAt
                ? getElapsed(
                    ev.startedAt,
                    ev.finishedAt,
                    ev.pausedAt,
                    ev.totalPausedTime,
                  )
                : 0;

              const reps = ev.reps;
              const weight = ev.weightKg ?? ev.weight_kg;
              const rir = ev.rir;
              const rpe = ev.rpe;
              const notes = ev.notes;

              return (
                <div
                  key={ev.id}
                  className="glass-card rounded-2xl p-5 border border-white/10"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <div className="text-sm font-bold text-foreground">
                          {t.exercise.setNumber(idx + 1)}
                        </div>
                        <div className="text-xs text-muted-foreground font-mono">
                          {ev.finishedAt
                            ? formatTime(evElapsed)
                            : t.common.inProgress}
                        </div>
                      </div>

                      <div className="mt-2 text-sm text-muted-foreground">
                        <div>
                          <span className="text-foreground font-medium">
                            {reps ?? t.common.none}
                          </span>{" "}
                          {t.common.reps} {"  "}•{"  "}
                          <span className="text-foreground font-medium">
                            {weight && String(weight).trim() !== ""
                              ? `${weight}${t.common.weightKg}`
                              : t.common.none}
                          </span>
                          {"  "}•{"  "}
                          {t.common.rir}{" "}
                          <span className="text-foreground font-medium">
                            {rir ?? t.common.none}
                          </span>
                          {"  "}•{"  "}
                          {t.common.rpe}{" "}
                          <span className="text-foreground font-medium">
                            {rpe ?? t.common.none}
                          </span>
                        </div>

                        {notes && String(notes).trim() !== "" && (
                          <div className="mt-2 text-xs text-muted-foreground">
                            {t.common.notes}:{" "}
                            <span className="text-foreground">
                              {String(notes)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openSetEditor(ev.id)}
                        className="border-white/10"
                      >
                        <Pencil className="w-4 h-4 mr-2" />
                        {t.common.edit}
                      </Button>

                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDeleteSet(ev.id)}
                        className="border-white/10 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        title={t.aria.deleteSet}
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
            <DrawerTitle>{t.dialogs.editExerciseTitle}</DrawerTitle>
            <DrawerDescription>{t.dialogs.editExerciseDescription}</DrawerDescription>
          </DrawerHeader>

          <div className="px-4 pb-2 space-y-2">
            <label className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
              {t.dialogs.exerciseNameInputLabel}
            </label>
            <input
              className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base"
              value={draftExerciseName}
              onChange={(e) => setDraftExerciseName(e.target.value)}
              placeholder={t.placeholders.exerciseName}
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
                {t.common.cancel}
              </Button>
              <Button
                onClick={() => {
                  const name = draftExerciseName.trim();
                  if (name && name !== exercise.name) {
                    updateExercise.mutate({
                      id: exercise.id,
                      sessionId,
                      name,
                    } as any);
                  }
                  setExerciseEditOpen(false);
                }}
                className="h-12 rounded-2xl btn-primary"
              >
                <Save className="w-4 h-4 mr-2" />
                {t.common.save}
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      {/* Drawer: edit set */}
      <Drawer open={isSetEditOpen} onOpenChange={setIsSetEditOpen}>
        <DrawerContent className="border-white/10">
          <DrawerHeader className="text-left">
            <DrawerTitle>{t.dialogs.editSetTitle}</DrawerTitle>
            <DrawerDescription>
              {t.dialogs.editSetDescription}
            </DrawerDescription>
          </DrawerHeader>

          <div className="px-4 pb-2 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">{t.common.reps}</label>
                <input
                  className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base font-mono"
                  inputMode="numeric"
                  placeholder={t.placeholders.reps}
                  value={setReps}
                  onChange={(e) => setSetReps(onlyDigits(e.target.value))}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">
                  {t.common.weightKg}
                </label>
                <input
                  className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base font-mono"
                  inputMode="decimal"
                  placeholder={t.placeholders.weight}
                  value={setWeight}
                  onChange={(e) => setSetWeight(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">{t.common.rir}</label>
                <input
                  className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base font-mono"
                  inputMode="numeric"
                  placeholder={t.placeholders.rir}
                  value={setRir}
                  onChange={(e) => setSetRir(onlyDigits(e.target.value))}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">{t.common.rpe}</label>
                <input
                  className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base font-mono"
                  inputMode="decimal"
                  placeholder={t.placeholders.rpe}
                  value={setRpe}
                  onChange={(e) => setSetRpe(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">{t.common.notes}</label>
              <textarea
                className="w-full min-h-[90px] rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base"
                placeholder={t.placeholders.optionalNotes}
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
                {t.common.cancel}
              </Button>
              <Button
                onClick={saveSetEdits}
                className="h-12 rounded-2xl btn-primary"
              >
                <Save className="w-4 h-4 mr-2" />
                {t.common.save}
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
