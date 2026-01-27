import { useState } from "react";
import { useCreateSession } from "@/hooks/use-sessions";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useLocation } from "wouter";

export function CreateSessionDialog() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const createSession = useCreateSession();
  const [, setLocation] = useLocation();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    try {
      const session = await createSession.mutateAsync({
        name,
        startedAt: Date.now(),
        status: "running",
        totalPausedTime: 0
      });
      setOpen(false);
      setName("");
      setLocation(`/session/${session.id}`);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="rounded-full px-8 bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity font-bold shadow-lg shadow-primary/20">
          <Plus className="mr-2 h-5 w-5" />
          Start New Workout
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">New Session</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleCreate} className="space-y-6 pt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">Session Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Leg Day, Morning Cardio..."
              className="bg-secondary/50 border-transparent focus:border-primary text-lg py-6"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createSession.isPending || !name.trim()}
              className="bg-primary hover:bg-primary/90 min-w-[120px]"
            >
              {createSession.isPending ? "Creating..." : "Start Now"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
