import { useState } from "react";
import { DashboardLayout } from "../dashboard.layout";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toastManager } from "@/components/ui/toast";
import {
  RescuePlanModal,
  openRescuePlanModal,
} from "@/modals/rescue-plan.modal";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Trash2, Pencil, Users, AlertTriangle, Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import { capitalize } from "@/lib/text";

type PlanStatus = "draft" | "active" | "completed" | "cancelled";

const COLUMNS: { status: PlanStatus; label: string; color: string; dotColor: string }[] = [
  { status: "draft", label: "Draft", color: "border-t-slate-400", dotColor: "bg-slate-400" },
  { status: "active", label: "Active", color: "border-t-blue-500", dotColor: "bg-blue-500" },
  { status: "completed", label: "Completed", color: "border-t-green-500", dotColor: "bg-green-500" },
  { status: "cancelled", label: "Cancelled", color: "border-t-red-400", dotColor: "bg-red-400" },
];

const priorityConfig: Record<string, { label: string; className: string; icon: string }> = {
  low: { label: "Low", className: "bg-slate-100 text-slate-600 border-slate-200", icon: "·" },
  medium: { label: "Medium", className: "bg-yellow-100 text-yellow-700 border-yellow-200", icon: "!" },
  high: { label: "High", className: "bg-orange-100 text-orange-700 border-orange-200", icon: "!!" },
  critical: { label: "Critical", className: "bg-red-100 text-red-700 border-red-200", icon: "!!!" },
};

type Plan = {
  id: string;
  title: string;
  description?: string | null;
  status: PlanStatus;
  priority: "low" | "medium" | "high" | "critical";
  victims: { victim: { id: string; fullname: string } }[];
  rescuers: { rescuer: { id: string; fullName: string } }[];
};

export default function RescuePlansPage() {
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const utils = api.useUtils();

  const plansQuery = api.rescuePlan.findMany.useQuery(
    {},
    { placeholderData: prev => prev ?? [] },
  );

  const deleteMutation = api.rescuePlan.delete.useMutation({
    onSuccess: () => {
      toastManager.add({ title: "Plan deleted", type: "success" });
      utils.rescuePlan.findMany.invalidate();
      setDeleteId(null);
    },
    onError: e => {
      toastManager.add({ title: "Failed to delete", description: e.message, type: "error" });
      setDeleteId(null);
    },
  });

  const plans = (plansQuery.data ?? []) as Plan[];

  const plansByStatus = (status: PlanStatus) =>
    plans.filter(p => p.status === status);

  const handleEdit = (plan: Plan) => {
    openRescuePlanModal({
      plan: {
        ...plan,
        victimIds: plan.victims.map(v => v.victim.id),
        rescuerIds: plan.rescuers.map(r => r.rescuer.id),
      },
    });
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col h-full">
        {/* Page header */}
        <div className="flex items-center justify-between px-6 py-4 border-b shrink-0">
          <div>
            <h1 className="text-xl font-bold">Rescue Plans</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {plans.length} plan{plans.length !== 1 ? "s" : ""} total
            </p>
          </div>
          <Button onClick={() => openRescuePlanModal()}>
            <Plus className="size-4 mr-1" />
            New Plan
          </Button>
        </div>

        {/* Kanban board */}
        {plansQuery.isLoading ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            Loading plans...
          </div>
        ) : (
          <div className="flex-1 overflow-x-auto">
            <div className="flex gap-4 p-6 h-full min-w-max">
              {COLUMNS.map(col => {
                const colPlans = plansByStatus(col.status);
                return (
                  <div key={col.status} className="flex flex-col w-72 shrink-0">
                    {/* Column header */}
                    <div className={cn("flex items-center justify-between mb-3")}>
                      <div className="flex items-center gap-2">
                        <span className={cn("size-2 rounded-full", col.dotColor)} />
                        <span className="font-semibold text-sm">{col.label}</span>
                        <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
                          {colPlans.length}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="size-7 p-0"
                        onClick={() => openRescuePlanModal({ defaultStatus: col.status })}
                      >
                        <Plus className="size-4" />
                      </Button>
                    </div>

                    {/* Cards */}
                    <div className={cn(
                      "flex-1 rounded-xl border-t-4 bg-muted/30 p-2 space-y-2 overflow-y-auto",
                      col.color,
                    )}>
                      {colPlans.length === 0 ? (
                        <div
                          className="flex flex-col items-center justify-center py-10 text-center cursor-pointer group"
                          onClick={() => openRescuePlanModal({ defaultStatus: col.status })}
                        >
                          <div className="size-8 rounded-full border-2 border-dashed border-muted-foreground/30 flex items-center justify-center mb-2 group-hover:border-muted-foreground/60 transition-colors">
                            <Plus className="size-4 text-muted-foreground/40 group-hover:text-muted-foreground/70" />
                          </div>
                          <p className="text-xs text-muted-foreground/50 group-hover:text-muted-foreground/80 transition-colors">
                            Add plan
                          </p>
                        </div>
                      ) : (
                        colPlans.map(plan => (
                          <PlanCard
                            key={plan.id}
                            plan={plan}
                            onEdit={() => handleEdit(plan)}
                            onDelete={() => setDeleteId(plan.id)}
                          />
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <RescuePlanModal />

      <AlertDialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this rescue plan?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. All victim and rescuer assignments will be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">Cancel</Button>} />
            <AlertDialogClose
              render={
                <Button
                  variant="destructive"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })}
                >
                  {deleteMutation.isPending ? "Deleting..." : "Delete"}
                </Button>
              }
            />
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}

const PlanCard: React.FC<{
  plan: Plan;
  onEdit: () => void;
  onDelete: () => void;
}> = ({ plan, onEdit, onDelete }) => {
  const pc = priorityConfig[plan.priority] ?? priorityConfig.medium;

  return (
    <div className="bg-white rounded-lg border shadow-sm p-3 space-y-2.5 group hover:shadow-md transition-shadow">
      {/* Priority + actions */}
      <div className="flex items-start justify-between gap-2">
        <Badge
          variant="outline"
          className={cn("text-xs h-5 px-1.5", pc.className)}
        >
          <Flag className="size-2.5 mr-1" />
          {pc.label}
        </Badge>
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity -mt-0.5">
          <button
            className="p-1 rounded hover:bg-accent transition-colors"
            onClick={onEdit}
          >
            <Pencil className="size-3.5 text-muted-foreground" />
          </button>
          <button
            className="p-1 rounded hover:bg-accent transition-colors"
            onClick={onDelete}
          >
            <Trash2 className="size-3.5 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Title */}
      <h3 className="text-sm font-semibold leading-snug">{plan.title}</h3>

      {/* Description */}
      {plan.description && (
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {plan.description}
        </p>
      )}

      {/* Footer: victims + rescuers count */}
      <div className="flex items-center gap-3 pt-0.5">
        {plan.victims.length > 0 && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <AlertTriangle className="size-3 text-orange-400" />
            <span>{plan.victims.length} victim{plan.victims.length !== 1 ? "s" : ""}</span>
          </div>
        )}
        {plan.rescuers.length > 0 && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="size-3 text-blue-400" />
            <span>{plan.rescuers.length} rescuer{plan.rescuers.length !== 1 ? "s" : ""}</span>
          </div>
        )}
        {plan.victims.length === 0 && plan.rescuers.length === 0 && (
          <span className="text-xs text-muted-foreground/50">No assignments</span>
        )}
      </div>

      {/* Victim name chips */}
      {plan.victims.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {plan.victims.slice(0, 3).map(({ victim }) => (
            <span
              key={victim.id}
              className="text-xs bg-orange-50 text-orange-700 border border-orange-200 rounded px-1.5 py-0.5 truncate max-w-[100px]"
            >
              {victim.fullname}
            </span>
          ))}
          {plan.victims.length > 3 && (
            <span className="text-xs bg-muted text-muted-foreground rounded px-1.5 py-0.5">
              +{plan.victims.length - 3}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
