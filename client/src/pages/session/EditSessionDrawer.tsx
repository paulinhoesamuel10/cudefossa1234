import { useEffect } from "react";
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
import { GripVertical, Save, X } from "lucide-react";
import { useI18n } from "@/i18n/LanguageContext";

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

type Exercise = {
  id: string;
  name: string;
  startedAt: number;
  finishedAt: number | null;
  pausedAt: number | null;
  totalPausedTime: number;
  events: { type: string }[];
};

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

type EditSessionDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;

  // session context
  sessionId: string;
  sessionName: string;
  isFinished: boolean;
  sessionElapsedMs: number;
  sessionStartedAt: number;
  sessionFinishedAt: number | null;
  sessionPausedAt: number | null;
  sessionTotalPausedTime: number;

  exercises: Exercise[];
  exercisesForRender: Exercise[];

  // drafts (lifted state from SessionView)
  draftSessionName: string;
  setDraftSessionName: (v: string) => void;

  draftMinutes: string;
  setDraftMinutes: (v: string) => void;

  draftSeconds: string;
  setDraftSeconds: (v: string) => void;

  draftExerciseNames: Record<string, string>;
  setDraftExerciseNames: (
    updater: (prev: Record<string, string>) => Record<string, string>,
  ) => void;

  draftExerciseOrder: string[];
  setDraftExerciseOrder: (updater: (prev: string[]) => string[]) => void;

  // save action (already implemented in SessionView)
  onSave: () => void;
};

export function EditSessionDrawer(props: EditSessionDrawerProps) {
  const {
    open,
    onOpenChange,
    sessionName,
    isFinished,
    sessionElapsedMs,
    sessionStartedAt,
    sessionFinishedAt,
    sessionPausedAt,
    sessionTotalPausedTime,
    exercises,
    exercisesForRender,
    draftSessionName,
    setDraftSessionName,
    draftMinutes,
    setDraftMinutes,
    draftSeconds,
    setDraftSeconds,
    draftExerciseNames,
    setDraftExerciseNames,
    draftExerciseOrder,
    setDraftExerciseOrder,
    onSave,
  } = props;

  const { t } = useI18n();

  // Sensors tuned for mobile drag
  const sensors = useSensors(
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 8 },
    }),
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
  );

  // Prefill drafts when opening drawer (same logic as SessionView)
  useEffect(() => {
    if (!open) return;

    setDraftSessionName(sessionName);

    if (isFinished) {
      const totalSeconds = Math.max(0, Math.round(sessionElapsedMs / 1000));
      const mm = Math.floor(totalSeconds / 60);
      const ss = totalSeconds % 60;
      setDraftMinutes(String(mm));
      setDraftSeconds(ss === 0 ? "" : String(ss));
    } else {
      setDraftMinutes("");
      setDraftSeconds("");
    }

    // exercise names
    const map: Record<string, string> = {};
    for (const ex of exercises) map[ex.id] = ex.name;
    setDraftExerciseNames(() => map);

    // order
    setDraftExerciseOrder(() => exercises.map((ex) => ex.id));
  }, [
    open,
    sessionName,
    isFinished,
    sessionElapsedMs,
    exercises,
    setDraftSessionName,
    setDraftMinutes,
    setDraftSeconds,
    setDraftExerciseNames,
    setDraftExerciseOrder,
  ]);

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="border-white/10">
        <DrawerHeader className="text-left">
          <DrawerTitle>{t.dialogs.editSessionTitle}</DrawerTitle>
          <DrawerDescription>
            {t.dialogs.editSessionDescription}
          </DrawerDescription>
        </DrawerHeader>

        <div className="px-4 pb-2 max-h-[65vh] overflow-auto space-y-6">
          {/* Session name */}
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
              {t.dialogs.sessionNameInputLabel}
            </label>
            <input
              className="w-full rounded-xl bg-background/60 border border-white/10 px-4 py-3 text-base"
              value={draftSessionName}
              onChange={(e) => setDraftSessionName(e.target.value)}
              placeholder={t.placeholders.sessionName}
            />
          </div>

          {/* Session time */}
          <div className="glass-card rounded-2xl p-5 border border-white/10">
            <div className="text-center space-y-2">
              <div className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
                {t.session.sessionTime}
              </div>
              <div className="text-4xl font-mono font-bold">
                {formatTime(
                  getElapsed(
                    sessionStartedAt,
                    sessionFinishedAt,
                    sessionPausedAt,
                    sessionTotalPausedTime,
                  ),
                )}
              </div>
              <div className="text-sm text-muted-foreground">
                {isFinished
                  ? t.dialogs.editTimeFinished
                  : t.dialogs.editTimeActive}
              </div>
            </div>

            {isFinished && (
              <div className="mt-4">
                <div className="flex items-center justify-center gap-2">
                  <div className="flex-1">
                    <label className="text-xs text-muted-foreground">MM</label>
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
                    <label className="text-xs text-muted-foreground">SS</label>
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
                  {t.dialogs.secondsOptional}
                </div>
              </div>
            )}
          </div>

          {/* Exercises reorder + rename */}
          {exercises.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
                {t.session.exercises}
              </div>
              <div className="text-xs text-muted-foreground">
                {t.dialogs.reorderInstructions}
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
                  <div className="space-y-3">
                    {exercisesForRender.map((exercise) => {
                      const exerciseElapsed = getElapsed(
                        exercise.startedAt,
                        exercise.finishedAt,
                        exercise.pausedAt,
                        exercise.totalPausedTime,
                      );

                      return (
                        <SortableExerciseRow key={exercise.id} id={exercise.id}>
                          <div className="w-full glass-card rounded-2xl p-5 border border-white/10">
                            <div className="space-y-2">
                              <input
                                className="w-full rounded-xl bg-background/60 border border-white/10 px-3 py-2 text-base"
                                value={
                                  draftExerciseNames[exercise.id] ??
                                  exercise.name
                                }
                                placeholder={t.placeholders.exerciseName}
                                onChange={(e) =>
                                  setDraftExerciseNames((prev) => ({
                                    ...prev,
                                    [exercise.id]: e.target.value,
                                  }))
                                }
                              />

                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <span>{exercise.events.filter(e => e.type === "set").length} {t.exercise.sets.toLowerCase()}</span>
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
              onClick={() => onOpenChange(false)}
              className="h-12 rounded-2xl"
            >
              <X className="w-4 h-4 mr-2" />
              {t.common.cancel}
            </Button>
            <Button onClick={onSave} className="h-12 rounded-2xl btn-primary">
              <Save className="w-4 h-4 mr-2" />
              {t.common.save}
            </Button>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
