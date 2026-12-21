import { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Compass,
  FolderKanban,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  calculateProjectProgress,
  calculateStudyHoursInRange,
} from '@/lib/calculations';
import { formatShortDate } from '@/lib/date';
import { cn } from '@/lib/cn';
import type { GrowthProject, GrowthTrack, ProjectStatus } from '@/types/domain';
import { GrowthTrackCard } from '@/features/growth/components/GrowthTrackCard';
import { CategoryModal } from '@/features/growth/components/CategoryModal';
import { MilestoneManagerModal } from '@/features/growth/components/MilestoneManagerModal';
import { DeleteCategoryModal } from '@/features/growth/components/DeleteCategoryModal';
import { StudySessionModal } from '@/features/growth/components/StudySessionModal';
import { ProjectModal } from '@/features/growth/components/ProjectModal';

const STATUS_TONES: Record<ProjectStatus, 'olive' | 'beige' | 'neutral' | 'slate'> = {
  active: 'olive',
  planned: 'beige',
  paused: 'neutral',
  completed: 'slate',
};

export function GrowthPage() {
  const {
    state,
    todayKey,
    saveGrowthCategory,
    toggleGrowthCategoryArchived,
    deleteGrowthCategory,
    saveGrowthMilestones,
    addStudySession,
    deleteStudySession,
    saveProject,
    toggleProjectMilestone,
    deleteProject,
  } = useApp();

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<GrowthTrack | null>(null);
  const [milestoneCategory, setMilestoneCategory] = useState<GrowthTrack | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<GrowthTrack | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [selectedTrackId, setSelectedTrackId] = useState('');
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<GrowthProject | null>(null);
  const [deletingProject, setDeletingProject] = useState<GrowthProject | null>(null);

  const activeCategories = useMemo(
    () => (state ? state.growthTracks.filter((t) => !t.archived) : []),
    [state]
  );

  const archivedCategories = useMemo(
    () => (state ? state.growthTracks.filter((t) => t.archived) : []),
    [state]
  );

  const totals = useMemo(() => {
    if (!state) return { weekHours: 0, monthHours: 0, activeProjects: 0 };
    return {
      weekHours: calculateStudyHoursInRange(state.studySessions, todayKey, 7),
      monthHours: calculateStudyHoursInRange(state.studySessions, todayKey, 30),
      activeProjects: state.projects.filter((p) => p.status === 'active').length,
    };
  }, [state, todayKey]);

  const recentSessions = useMemo(() => {
    if (!state) return [];
    return [...state.studySessions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8);
  }, [state]);

  if (!state) return null;

  const trackTitleById = new Map(state.growthTracks.map((t) => [t.id, t.title]));

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        eyebrow="Personal Development"
        title="Growth"
        subtitle="Your customizable workspace for learning, skills, milestones, and deliberate progress."
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedTrackId(activeCategories[0]?.id ?? 'uncategorized');
                setSessionModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Log session
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingCategory(null);
                setCategoryModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Create New Category
            </Button>
          </div>
        }
      />

      {/* Growth Summary Strip */}
      <div className="grid grid-cols-3 gap-3.5">
        <Card padding="sm">
          <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
            Last 7 days
          </p>
          <p className="font-editorial text-[32px] leading-tight text-accent-beige mt-1 tabular-nums">
            {totals.weekHours}h
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
            Last 30 days
          </p>
          <p className="font-editorial text-[32px] leading-tight text-accent-olive-soft mt-1 tabular-nums">
            {totals.monthHours}h
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
            Active projects
          </p>
          <p className="font-editorial text-[32px] leading-tight text-text-primary mt-1 tabular-nums">
            {totals.activeProjects}
          </p>
        </Card>
      </div>

      {/* Custom Categories Grid or Clean Empty State */}
      {activeCategories.length === 0 ? (
        <EmptyState
          icon={<Compass className="w-5 h-5" />}
          title="Build your personal Growth workspace"
          description="Create categories around your own goals — business, languages, coding, exams, design, or anything you choose."
          action={
            <Button
              variant="primary"
              onClick={() => {
                setEditingCategory(null);
                setCategoryModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              Create Your First Category
            </Button>
          }
          className="py-12"
        />
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeCategories.map((track) => {
            const weekHours = calculateStudyHoursInRange(
              state.studySessions,
              todayKey,
              7,
              track.id
            );
            return (
              <GrowthTrackCard
                key={track.id}
                track={track}
                weekHours={weekHours}
                onLogSession={(id) => {
                  setSelectedTrackId(id);
                  setSessionModalOpen(true);
                }}
                onManageMilestones={setMilestoneCategory}
                onEdit={(t) => {
                  setEditingCategory(t);
                  setCategoryModalOpen(true);
                }}
                onToggleArchive={toggleGrowthCategoryArchived}
                onDelete={setDeletingCategory}
              />
            );
          })}
        </section>
      )}

      {/* Archived Categories */}
      {archivedCategories.length > 0 && (
        <section className="space-y-3">
          <button
            type="button"
            onClick={() => setShowArchived((s) => !s)}
            className="inline-flex items-center gap-2 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5 text-text-muted" />
            {showArchived ? 'Hide' : 'Show'} archived categories ({archivedCategories.length})
          </button>
          {showArchived && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {archivedCategories.map((cat) => (
                <Card
                  key={cat.id}
                  padding="sm"
                  className="flex items-center justify-between gap-3 opacity-85"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-text-primary truncate">{cat.title}</p>
                    <p className="text-[11px] font-mono text-text-muted">
                      Archived · {cat.totalCompletedHours}h preserved
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => toggleGrowthCategoryArchived(cat.id)}
                  >
                    <RotateCcw className="w-3 h-3" />
                    Restore
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Projects & Goals */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-text-muted">
              Applied Output
            </p>
            <h2 className="font-editorial text-[28px] text-text-primary leading-tight">
              Projects & goals
            </h2>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditingProject(null);
              setProjectModalOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            New project
          </Button>
        </div>

        {state.projects.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="w-5 h-5" />}
            title="No active projects yet"
            description="Turn what you learn into concrete projects with achievable milestones."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingProject(null);
                  setProjectModalOpen(true);
                }}
              >
                Create project
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {state.projects.map((project) => {
              const prog = calculateProjectProgress(project);
              return (
                <Card key={project.id} className="flex flex-col gap-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <Badge tone={STATUS_TONES[project.status]} className="capitalize">
                          {project.status}
                        </Badge>
                        {project.dueDate && (
                          <span className="text-[11px] font-mono text-text-muted">
                            Due {formatShortDate(project.dueDate)}
                          </span>
                        )}
                      </div>
                      <h3 className="text-[16px] font-medium text-text-primary">
                        {project.title}
                      </h3>
                      {project.description && (
                        <p className="text-xs text-text-secondary mt-1 leading-relaxed">
                          {project.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProject(project);
                          setProjectModalOpen(true);
                        }}
                        aria-label={`Edit ${project.title}`}
                        className="h-8 w-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-white/[0.05] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingProject(project)}
                        aria-label={`Delete ${project.title}`}
                        className="h-8 w-8 rounded-full flex items-center justify-center text-text-muted hover:text-[#df968f] hover:bg-danger/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1.5">
                      <span className="text-text-muted">
                        {prog.completed}/{prog.total} milestones
                      </span>
                      <span className="font-mono text-accent-beige tabular-nums">
                        {prog.percentage}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent-olive transition-all duration-500"
                        style={{ width: `${prog.percentage}%` }}
                      />
                    </div>
                  </div>

                  {project.milestones.length > 0 && (
                    <ul className="space-y-1.5">
                      {project.milestones.map((ms) => (
                        <li key={ms.id}>
                          <button
                            type="button"
                            onClick={() => toggleProjectMilestone(project.id, ms.id)}
                            className={cn(
                              'w-full flex items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-left text-xs transition-all cursor-pointer',
                              ms.completed
                                ? 'bg-accent-olive/[0.07] text-text-muted line-through'
                                : 'bg-bg-input/50 text-text-primary hover:bg-white/[0.03]'
                            )}
                          >
                            <span
                              className={cn(
                                'h-4 w-4 rounded-[5px] border flex items-center justify-center shrink-0',
                                ms.completed
                                  ? 'bg-accent-olive border-accent-olive text-bg-base'
                                  : 'border-border-strong'
                              )}
                            >
                              {ms.completed && (
                                <Check className="w-2.5 h-2.5" strokeWidth={2.8} />
                              )}
                            </span>
                            <span className="truncate">{ms.title}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Study Session Log */}
      <Card>
        <CardHeader
          eyebrow="Recorded Activity"
          title="Learning session log"
          subtitle="Latest logged hours across all your custom categories."
        />
        {recentSessions.length === 0 ? (
          <p className="text-xs text-text-muted py-4">
            No learning sessions logged yet. Click “Log session” to record your first focused block.
          </p>
        ) : (
          <ul className="divide-y divide-border-subtle">
            {recentSessions.map((ses) => (
              <li
                key={ses.id}
                className="flex items-start justify-between gap-3 py-3 text-sm"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-[13.5px] text-text-primary truncate">{ses.topic}</p>
                  <p className="text-[11px] text-text-muted">
                    {ses.trackId === 'uncategorized'
                      ? 'Uncategorized Archive'
                      : trackTitleById.get(ses.trackId) ?? 'Uncategorized Archive'}{' '}
                    · {formatShortDate(ses.date)}
                  </p>
                  {ses.accomplished && (
                    <p className="text-[11px] text-text-secondary">
                      Accomplished: {ses.accomplished}
                    </p>
                  )}
                  {ses.nextSteps && (
                    <p className="text-[11px] text-text-muted">
                      Next: {ses.nextSteps}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs text-accent-beige tabular-nums">
                    {ses.durationMinutes}m
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteStudySession(ses.id)}
                    aria-label="Delete study session"
                    className="p-1 text-text-muted hover:text-[#df968f] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <CategoryModal
        open={categoryModalOpen}
        initialCategory={editingCategory}
        onClose={() => setCategoryModalOpen(false)}
        onSave={saveGrowthCategory}
      />

      <MilestoneManagerModal
        open={Boolean(milestoneCategory)}
        category={milestoneCategory}
        onClose={() => setMilestoneCategory(null)}
        onSave={saveGrowthMilestones}
      />

      <DeleteCategoryModal
        open={Boolean(deletingCategory)}
        category={deletingCategory}
        otherCategories={state.growthTracks.filter(
          (t) => t.id !== deletingCategory?.id && !t.archived
        )}
        sessionCount={
          deletingCategory
            ? state.studySessions.filter((s) => s.trackId === deletingCategory.id).length
            : 0
        }
        onClose={() => setDeletingCategory(null)}
        onArchiveInstead={toggleGrowthCategoryArchived}
        onDelete={deleteGrowthCategory}
      />

      <StudySessionModal
        open={sessionModalOpen}
        tracks={activeCategories}
        initialTrackId={selectedTrackId}
        todayKey={todayKey}
        onClose={() => setSessionModalOpen(false)}
        onAdd={addStudySession}
      />

      <ProjectModal
        open={projectModalOpen}
        initialProject={editingProject}
        categories={activeCategories}
        onClose={() => setProjectModalOpen(false)}
        onSave={saveProject}
      />

      <ConfirmDialog
        open={Boolean(deletingProject)}
        title="Delete project?"
        description={
          deletingProject
            ? `“${deletingProject.title}” and its milestones will be permanently removed.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (deletingProject) deleteProject(deletingProject.id);
        }}
        onCancel={() => setDeletingProject(null)}
      />
    </div>
  );
}
