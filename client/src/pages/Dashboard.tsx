import { useSessions, useCreateSession } from "@/hooks/use-sessions-local";
import { SessionCard } from "@/components/SessionCard";
import { CreateSessionDialog } from "@/components/CreateSessionDialog";
import { Button } from "@/components/ui/button";
import { Plus, Dumbbell } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { useI18n } from "@/i18n/LanguageContext";

export default function Dashboard() {
  const { data: sessions } = useSessions();
  const createSession = useCreateSession();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const [, setLocation] = useLocation();
  const { t } = useI18n();

  // Sort helper: newest first by startedAt
  const sortByNewest = (a: { startedAt: number }, b: { startedAt: number }) =>
    (b.startedAt || 0) - (a.startedAt || 0);

  const activeSessions = (
    sessions?.filter((s) => s.status !== "finished") || []
  )
    .slice()
    .sort(sortByNewest);

  const pastSessions = (sessions?.filter((s) => s.status === "finished") || [])
    .slice()
    .sort(sortByNewest);

  const handleQuickStart = () => {
    createSession.mutate({
      name: t.dashboard.sessionNameDefault((sessions?.length || 0) + 1),
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-6xl mx-auto px-4 py-8 md:py-12">
        {/* Settings */}
        <div className="flex justify-end mb-4">
          <Button variant="ghost" onClick={() => setLocation("/settings")}>
            ⚙️ {t.common.settings}
          </Button>
        </div>

        {/* Header */}
        <div className="mb-8 md:mb-12 text-center space-y-3">
          <div className="flex items-center justify-center gap-3 mb-2">
            <Dumbbell className="w-10 h-10 md:w-12 md:h-12 text-primary" />
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">
            {t.dashboard.title}
          </h1>
          <p className="text-muted-foreground text-sm md:text-base max-w-md mx-auto">
            {t.dashboard.subtitle}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8 md:mb-12 max-w-2xl mx-auto">
          <Button
            onClick={handleQuickStart}
            size="lg"
            className="flex-1 h-14 text-lg btn-primary"
          >
            <Plus className="w-5 h-5 mr-2" />
            {t.dashboard.quickStart}
          </Button>

          <Button
            onClick={() => setIsCreateDialogOpen(true)}
            size="lg"
            variant="outline"
            className="flex-1 h-14 text-lg btn-outline"
          >
            {t.dashboard.newSession}
          </Button>
        </div>

        {/* Active Sessions */}
        {activeSessions.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-1 flex-1 bg-gradient-to-r from-primary/50 to-transparent rounded-full" />
              <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-widest">
                {t.dashboard.activeSessions}
              </h2>
              <div className="h-1 flex-1 bg-gradient-to-l from-primary/50 to-transparent rounded-full" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeSessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          </section>
        )}

        {/* Past Sessions */}
        {pastSessions.length > 0 && (
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="h-px flex-1 bg-border" />
              <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-widest">
                {t.dashboard.pastSessions}
              </h2>
              <div className="h-px flex-1 bg-border" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pastSessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          </section>
        )}

        {/* Empty State */}
        {sessions?.length === 0 && (
          <div className="text-center py-16 md:py-24">
            <div className="glass-card max-w-md mx-auto p-8 md:p-12 rounded-3xl">
              <Dumbbell className="w-16 h-16 md:w-20 md:h-20 text-muted-foreground/50 mx-auto mb-6" />
              <h3 className="text-xl md:text-2xl font-bold mb-3">
                {t.dashboard.noSessionsTitle}
              </h3>
              <p className="text-muted-foreground mb-8">
                {t.dashboard.noSessionsSubtitle}
              </p>
              <Button
                onClick={handleQuickStart}
                size="lg"
                className="btn-primary"
              >
                <Plus className="w-5 h-5 mr-2" />
                {t.dashboard.startFirstSession}
              </Button>
            </div>
          </div>
        )}
      </div>

      <CreateSessionDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
      />
    </div>
  );
}
