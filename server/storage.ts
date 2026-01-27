import { db } from "./db";
import { 
  sessions, exercises, events,
  type Session, type InsertSession,
  type Exercise, type InsertExercise,
  type Event, type InsertEvent
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Sessions
  getSessions(): Promise<(Session & { exercises: (Exercise & { events: Event[] })[] })[]>;
  getSession(id: number): Promise<(Session & { exercises: (Exercise & { events: Event[] })[] }) | undefined>;
  createSession(session: InsertSession): Promise<Session>;
  updateSession(id: number, session: Partial<InsertSession>): Promise<Session | undefined>;
  
  // Exercises
  createExercise(exercise: InsertExercise): Promise<Exercise>;
  updateExercise(id: number, exercise: Partial<InsertExercise>): Promise<Exercise | undefined>;
  
  // Events
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: number, event: Partial<InsertEvent>): Promise<Event | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getSessions() {
    return await db.query.sessions.findMany({
      orderBy: [desc(sessions.startedAt)],
      with: {
        exercises: {
          with: {
            events: true
          }
        }
      }
    });
  }

  async getSession(id: number) {
    return await db.query.sessions.findFirst({
      where: eq(sessions.id, id),
      with: {
        exercises: {
          with: {
            events: true
          }
        }
      }
    });
  }

  async createSession(session: InsertSession) {
    const [newSession] = await db.insert(sessions).values(session).returning();
    return newSession;
  }

  async updateSession(id: number, session: Partial<InsertSession>) {
    const [updatedSession] = await db
      .update(sessions)
      .set(session)
      .where(eq(sessions.id, id))
      .returning();
    return updatedSession;
  }

  async createExercise(exercise: InsertExercise) {
    const [newExercise] = await db.insert(exercises).values(exercise).returning();
    return newExercise;
  }

  async updateExercise(id: number, exercise: Partial<InsertExercise>) {
    const [updatedExercise] = await db
      .update(exercises)
      .set(exercise)
      .where(eq(exercises.id, id))
      .returning();
    return updatedExercise;
  }

  async createEvent(event: InsertEvent) {
    const [newEvent] = await db.insert(events).values(event).returning();
    return newEvent;
  }

  async updateEvent(id: number, event: Partial<InsertEvent>) {
    const [updatedEvent] = await db
      .update(events)
      .set(event)
      .where(eq(events.id, id))
      .returning();
    return updatedEvent;
  }
}

export const storage = new DatabaseStorage();
