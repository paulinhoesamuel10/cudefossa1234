
import { pgTable, text, serial, integer, boolean, bigint } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// === TABLE DEFINITIONS ===

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  startedAt: bigint("started_at", { mode: "number" }).notNull(),
  finishedAt: bigint("finished_at", { mode: "number" }),
  pausedAt: bigint("paused_at", { mode: "number" }),
  totalPausedTime: bigint("total_paused_time", { mode: "number" }).default(0).notNull(),
  status: text("status", { enum: ["running", "paused", "finished"] }).notNull().default("running"),
});

export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  name: text("name").notNull(),
  startedAt: bigint("started_at", { mode: "number" }).notNull(),
  finishedAt: bigint("finished_at", { mode: "number" }),
  pausedAt: bigint("paused_at", { mode: "number" }),
  totalPausedTime: bigint("total_paused_time", { mode: "number" }).default(0).notNull(),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  exerciseId: integer("exercise_id").notNull(),
  type: text("type", { enum: ["set", "rest"] }).notNull(),
  startedAt: bigint("started_at", { mode: "number" }).notNull(),
  finishedAt: bigint("finished_at", { mode: "number" }),
  pausedAt: bigint("paused_at", { mode: "number" }),
  totalPausedTime: bigint("total_paused_time", { mode: "number" }).default(0).notNull(),
  reps: integer("reps"),
  weightKg: text("weight_kg"),
  rir: integer("rir"),
  rpe: text("rpe"),
  notes: text("notes"),
});

// === RELATIONS ===

export const sessionsRelations = relations(sessions, ({ many }) => ({
  exercises: many(exercises),
}));

export const exercisesRelations = relations(exercises, ({ one, many }) => ({
  session: one(sessions, {
    fields: [exercises.sessionId],
    references: [sessions.id],
  }),
  events: many(events),
}));

export const eventsRelations = relations(events, ({ one }) => ({
  exercise: one(exercises, {
    fields: [events.exerciseId],
    references: [exercises.id],
  }),
}));

// === BASE SCHEMAS ===

export const insertSessionSchema = createInsertSchema(sessions).omit({ id: true });
export const insertExerciseSchema = createInsertSchema(exercises).omit({ id: true });
export const insertEventSchema = createInsertSchema(events).omit({ id: true });

// === EXPLICIT API CONTRACT TYPES ===

export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;

export type Exercise = typeof exercises.$inferSelect;
export type InsertExercise = z.infer<typeof insertExerciseSchema>;

export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;

// Nested types for API responses
export type EventWithDetails = Event;
export type ExerciseWithEvents = Exercise & { events: Event[] };
export type SessionWithExercises = Session & { exercises: ExerciseWithEvents[] };
