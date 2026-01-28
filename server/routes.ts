import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { db } from "./db";
import { sessions } from "@shared/schema";

async function seed() {
  const existing = await storage.getSessions();
  if (existing.length === 0) {
    const now = Date.now();
    // Create a finished session
    const s1 = await storage.createSession({
      name: "Morning Workout",
      startedAt: now - 3600000,
      finishedAt: now - 1800000,
      pausedAt: null,
      totalPausedTime: 0,
      status: "finished",
    });
    const ex1 = await storage.createExercise({
      sessionId: s1.id,
      name: "Bench Press",
      startedAt: now - 3600000,
      finishedAt: now - 3000000,
      pausedAt: null,
      totalPausedTime: 0,
    });
    await storage.createEvent({
      exerciseId: ex1.id,
      type: "set",
      startedAt: now - 3600000,
      finishedAt: now - 3540000, // 1 min set
      pausedAt: null,
      totalPausedTime: 0,
    });
    await storage.createEvent({
      exerciseId: ex1.id,
      type: "rest",
      startedAt: now - 3540000,
      finishedAt: now - 3480000, // 1 min rest
      pausedAt: null,
      totalPausedTime: 0,
    });

    // Create a running session
    await storage.createSession({
      name: "Evening Cardio",
      startedAt: now,
      finishedAt: null,
      pausedAt: null,
      totalPausedTime: 0,
      status: "running",
    });
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await seed();
  
  // Sessions
  app.get(api.sessions.list.path, async (req, res) => {
    const sessions = await storage.getSessions();
    res.json(sessions);
  });

  app.get(api.sessions.get.path, async (req, res) => {
    const idParam = req.params.id;
    const id = parseInt(Array.isArray(idParam) ? idParam[0] : idParam);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
    
    const session = await storage.getSession(id);
    if (!session) return res.status(404).json({ message: "Session not found" });
    
    res.json(session);
  });

  app.post(api.sessions.create.path, async (req, res) => {
    try {
      const input = api.sessions.create.input.parse(req.body);
      const session = await storage.createSession(input);
      res.status(201).json(session);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.patch(api.sessions.update.path, async (req, res) => {
    try {
      const idParam = req.params.id;
      const id = parseInt(Array.isArray(idParam) ? idParam[0] : idParam);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

      const input = api.sessions.update.input.parse(req.body);
      const session = await storage.updateSession(id, input);
      
      if (!session) return res.status(404).json({ message: "Session not found" });
      res.json(session);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Exercises
  app.post(api.exercises.create.path, async (req, res) => {
    try {
      const sessionIdParam = req.params.sessionId;
      const sessionId = parseInt(Array.isArray(sessionIdParam) ? sessionIdParam[0] : sessionIdParam);
      if (isNaN(sessionId)) return res.status(400).json({ message: "Invalid Session ID" });

      const input = api.exercises.create.input.parse(req.body);
      const exercise = await storage.createExercise({ ...input, sessionId });
      res.status(201).json(exercise);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.patch(api.exercises.update.path, async (req, res) => {
    try {
      const idParam = req.params.id;
      const id = parseInt(Array.isArray(idParam) ? idParam[0] : idParam);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

      const input = api.exercises.update.input.parse(req.body);
      const exercise = await storage.updateExercise(id, input);
      
      if (!exercise) return res.status(404).json({ message: "Exercise not found" });
      res.json(exercise);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Events
  app.post(api.events.create.path, async (req, res) => {
    try {
      const exerciseIdParam = req.params.exerciseId;
      const exerciseId = parseInt(Array.isArray(exerciseIdParam) ? exerciseIdParam[0] : exerciseIdParam);
      if (isNaN(exerciseId)) return res.status(400).json({ message: "Invalid Exercise ID" });

      const input = api.events.create.input.parse(req.body);
      const event = await storage.createEvent({ ...input, exerciseId });
      res.status(201).json(event);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.patch(api.events.update.path, async (req, res) => {
    try {
      const idParam = req.params.id;
      const id = parseInt(Array.isArray(idParam) ? idParam[0] : idParam);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

      const input = api.events.update.input.parse(req.body);
      const event = await storage.updateEvent(id, input);
      
      if (!event) return res.status(404).json({ message: "Event not found" });
      res.json(event);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  return httpServer;
}
