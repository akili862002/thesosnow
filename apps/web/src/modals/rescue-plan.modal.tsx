import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetPanel,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState, useCallback } from "react";
import { EventEmitter } from "events";
import { api } from "@/trpc/react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { TextField } from "@/components/form/text-field";
import { SelectField } from "@/components/form/select-field";
import { toastManager } from "@/components/ui/toast";
import { Label } from "@/components/ui/label";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Loader2, X, Check, Users, AlertCircle } from "lucide-react";
import { capitalize } from "@/lib/text";
import { cn } from "@/lib/utils";

const events = new EventEmitter();

type RescuePlan = {
  id: string;
  title: string;
  description?: string | null;
  status: "draft" | "active" | "completed" | "cancelled";
  priority: "low" | "medium" | "high" | "critical";
  victimIds?: string[];
  rescuerIds?: string[];
};

export type OpenArgs = {
  plan?: RescuePlan;
  defaultStatus?: "draft" | "active" | "completed" | "cancelled";
};

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  status: z.enum(["draft", "active", "completed", "cancelled"]),
  priority: z.enum(["low", "medium", "high", "critical"]),
  victimIds: z.array(z.string()),
  rescuerIds: z.array(z.string()),
});

type Values = z.infer<typeof schema>;

const priorityColors: Record<string, string> = {
  low: "bg-slate-100 text-slate-700 border-slate-200",
  medium: "bg-yellow-100 text-yellow-700 border-yellow-200",
  high: "bg-orange-100 text-orange-700 border-orange-200",
  critical: "bg-red-100 text-red-700 border-red-200",
};

export const RescuePlanModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [args, setArgs] = useState<OpenArgs | null>(null);
  const [suggestResult, setSuggestResult] = useState<{
    name: string;
    victimIds: string[];
    reasoning: string;
  }[] | null>(null);
  const utils = api.useUtils();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      status: "draft",
      priority: "medium",
      victimIds: [],
      rescuerIds: [],
    },
  });

  const watchedVictimIds = form.watch("victimIds");

  const victimsQuery = api.victim.findMany.useQuery(
    {},
    { enabled: open, staleTime: 30_000 },
  );
  const rescuersQuery = api.rescuer.findMany.useQuery(
    {},
    { enabled: open, staleTime: 30_000 },
  );

  const createMutation = api.rescuePlan.create.useMutation({
    onSuccess: () => {
      toastManager.add({ title: "Rescue plan created", type: "success" });
      utils.rescuePlan.findMany.invalidate();
      setOpen(false);
    },
    onError: e => toastManager.add({ title: "Failed to create plan", description: e.message, type: "error" }),
  });

  const updateMutation = api.rescuePlan.update.useMutation({
    onSuccess: () => {
      toastManager.add({ title: "Rescue plan updated", type: "success" });
      utils.rescuePlan.findMany.invalidate();
      setOpen(false);
    },
    onError: e => toastManager.add({ title: "Failed to update plan", description: e.message, type: "error" }),
  });

  const suggestMutation = api.rescuePlan.suggestVictimGroups.useMutation({
    onSuccess: data => {
      setSuggestResult(data.groups);
    },
    onError: e => toastManager.add({ title: "AI suggestion failed", description: e.message, type: "error" }),
  });

  const generateDescriptionMutation = api.rescuePlan.generateDescription.useMutation({
    onSuccess: data => {
      form.setValue("description", data.description);
      toastManager.add({ title: "Description generated", type: "success" });
    },
    onError: e => toastManager.add({ title: "Failed to generate description", description: e.message, type: "error" }),
  });

  useEffect(() => {
    const onOpen = (openArgs?: OpenArgs) => {
      setOpen(true);
      setArgs(openArgs || null);
      setSuggestResult(null);

      const plan = openArgs?.plan;
      form.reset({
        title: plan?.title ?? "",
        description: plan?.description ?? "",
        status: plan?.status ?? openArgs?.defaultStatus ?? "draft",
        priority: plan?.priority ?? "medium",
        victimIds: plan?.victimIds ?? [],
        rescuerIds: plan?.rescuerIds ?? [],
      });
    };
    events.on("open", onOpen);
    return () => { events.off("open", onOpen); };
  }, [form]);

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) { setArgs(null); setSuggestResult(null); }
  };

  const handleSubmit = form.handleSubmit(values => {
    if (args?.plan?.id) {
      updateMutation.mutate({ id: args.plan.id, data: values });
    } else {
      createMutation.mutate(values);
    }
  });

  const toggleId = useCallback((field: "victimIds" | "rescuerIds", id: string) => {
    const current = form.getValues(field);
    const next = current.includes(id) ? current.filter(x => x !== id) : [...current, id];
    form.setValue(field, next);
  }, [form]);

  const applyGroup = (group: { victimIds: string[] }) => {
    form.setValue("victimIds", group.victimIds);
    setSuggestResult(null);
  };

  const isEdit = !!args?.plan?.id;
  const isPending = createMutation.isPending || updateMutation.isPending;

  const victims = victimsQuery.data ?? [];
  const rescuers = rescuersQuery.data ?? [];
  const selectedVictimIds = form.watch("victimIds");
  const selectedRescuerIds = form.watch("rescuerIds");

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="w-[600px] sm:max-w-[600px]">
        <SheetHeader>
          <SheetTitle>{isEdit ? "Edit Rescue Plan" : "Create Rescue Plan"}</SheetTitle>
          <SheetDescription>
            {isEdit ? "Update this rescue plan." : "Create a new rescue plan and assign victims and rescuers."}
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <SheetPanel className="space-y-5">
            {/* Basic Info */}
            <Controller
              name="title"
              control={form.control}
              render={props => (
                <TextField autoFocus label="Title" placeholder="e.g. Northern District Group A" required {...props} />
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <Controller
                name="status"
                control={form.control}
                render={props => (
                  <SelectField
                    label="Status"
                    options={[
                      { label: "Draft", value: "draft" },
                      { label: "Active", value: "active" },
                      { label: "Completed", value: "completed" },
                      { label: "Cancelled", value: "cancelled" },
                    ]}
                    {...props}
                  />
                )}
              />
              <Controller
                name="priority"
                control={form.control}
                render={props => (
                  <SelectField
                    label="Priority"
                    options={["low", "medium", "high", "critical"].map(p => ({
                      label: capitalize(p),
                      value: p,
                    }))}
                    {...props}
                  />
                )}
              />
            </div>



            {/* Victims */}
            <Field>
              <div className="flex items-center justify-between">
                <Label>
                  Victims
                  {selectedVictimIds.length > 0 && (
                    <span className="ml-2 text-xs text-muted-foreground">({selectedVictimIds.length} selected)</span>
                  )}
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1 text-violet-600 hover:text-violet-700"
                  disabled={suggestMutation.isPending || victims.length === 0}
                  onClick={() => suggestMutation.mutate()}
                >
                  {suggestMutation.isPending ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Sparkles className="size-3" />
                  )}
                  Intelligent Group
                </Button>
              </div>

              {/* AI suggestion result */}
              {suggestResult && suggestResult.length > 0 && (
                <div className="border rounded-lg p-3 bg-violet-50 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-violet-700">
                    <Sparkles className="size-3" />
                    AI suggested groups — click to apply
                  </div>
                  {suggestResult.map((group, i) => (
                    <div
                      key={i}
                      className="border border-violet-200 rounded-md p-2.5 bg-white cursor-pointer hover:border-violet-400 transition-colors"
                      onClick={() => applyGroup(group)}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{group.name}</span>
                        <span className="text-xs text-muted-foreground">{group.victimIds.length} victims</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{group.reasoning}</p>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => setSuggestResult(null)}
                  >
                    <X className="size-3 mr-1" /> Dismiss
                  </Button>
                </div>
              )}

              {victimsQuery.isLoading ? (
                <div className="text-sm text-muted-foreground py-2">Loading victims...</div>
              ) : victims.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                  <AlertCircle className="size-4" /> No victims found
                </div>
              ) : (
                <div className="max-h-40 overflow-y-auto border rounded-lg divide-y">
                  {victims.map(victim => {
                    const selected = selectedVictimIds.includes(victim.id);
                    return (
                      <div
                        key={victim.id}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-accent/50 transition-colors",
                          selected && "bg-blue-50",
                        )}
                        onClick={() => toggleId("victimIds", victim.id)}
                      >
                        <div className={cn(
                          "size-4 rounded border flex items-center justify-center flex-shrink-0",
                          selected ? "bg-blue-600 border-blue-600" : "border-input",
                        )}>
                          {selected && <Check className="size-3 text-white" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{victim.fullname}</div>
                          {victim.addressText && (
                            <div className="text-xs text-muted-foreground truncate">{victim.addressText}</div>
                          )}
                        </div>
                        {victim.location?.emergencyLevel && (
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs flex-shrink-0",
                              victim.location.emergencyLevel === "critical" && "border-red-300 text-red-700 bg-red-50",
                              victim.location.emergencyLevel === "high" && "border-orange-300 text-orange-700 bg-orange-50",
                              victim.location.emergencyLevel === "medium" && "border-yellow-300 text-yellow-700 bg-yellow-50",
                            )}
                          >
                            {capitalize(victim.location.emergencyLevel)}
                          </Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Field>

            {/* Description with AI generate */}
            <Controller
              name="description"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <div className="flex items-center justify-between">
                    <Label>Description</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1 text-violet-600 hover:text-violet-700"
                      disabled={selectedVictimIds.length === 0 || generateDescriptionMutation.isPending}
                      onClick={() => generateDescriptionMutation.mutate({ victimIds: selectedVictimIds })}
                    >
                      {generateDescriptionMutation.isPending ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Sparkles className="size-3" />
                      )}
                      AI Generate
                    </Button>
                  </div>
                  <Textarea
                    placeholder="Describe the rescue plan objectives, strategies, and key notes..."
                    rows={4}
                    {...field}
                  />
                  {selectedVictimIds.length === 0 && (
                    <p className="text-xs text-muted-foreground">Select victims below to enable AI generation</p>
                  )}
                  {fieldState.error?.message && (
                    <p className="text-sm text-destructive">{fieldState.error.message}</p>
                  )}
                </Field>
              )}
            />

            {/* Rescuers */}
            <Field>
              <Label>
                Rescuers
                {selectedRescuerIds.length > 0 && (
                  <span className="ml-2 text-xs text-muted-foreground">({selectedRescuerIds.length} selected)</span>
                )}
              </Label>
              {rescuersQuery.isLoading ? (
                <div className="text-sm text-muted-foreground py-2">Loading rescuers...</div>
              ) : rescuers.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                  <Users className="size-4" /> No rescuers found
                </div>
              ) : (
                <div className="max-h-40 overflow-y-auto border rounded-lg divide-y">
                  {rescuers.map(rescuer => {
                    const selected = selectedRescuerIds.includes(rescuer.id);
                    return (
                      <div
                        key={rescuer.id}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-accent/50 transition-colors",
                          selected && "bg-green-50",
                        )}
                        onClick={() => toggleId("rescuerIds", rescuer.id)}
                      >
                        <div className={cn(
                          "size-4 rounded border flex items-center justify-center flex-shrink-0",
                          selected ? "bg-green-600 border-green-600" : "border-input",
                        )}>
                          {selected && <Check className="size-3 text-white" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{rescuer.fullName}</div>
                          {rescuer.role && (
                            <div className="text-xs text-muted-foreground capitalize">{rescuer.role}</div>
                          )}
                        </div>
                        {rescuer.status && (
                          <span className={cn(
                            "text-xs px-1.5 py-0.5 rounded-full flex-shrink-0",
                            rescuer.status === "available" && "bg-green-100 text-green-700",
                            rescuer.status === "on_mission" && "bg-blue-100 text-blue-700",
                            rescuer.status === "off_duty" && "bg-gray-100 text-gray-600",
                            rescuer.status === "injured" && "bg-red-100 text-red-700",
                          )}>
                            {rescuer.status === "on_mission" ? "On Mission" : capitalize(rescuer.status)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Field>

            <Button disabled={isPending} type="submit" className="w-full">
              {isPending ? (
                <><Loader2 className="size-4 mr-2 animate-spin" /> Saving...</>
              ) : isEdit ? "Save Changes" : "Create Plan"}
            </Button>
          </SheetPanel>
        </form>
      </SheetContent>
    </Sheet>
  );
};

export const openRescuePlanModal = (args?: OpenArgs) => {
  events.emit("open", args);
};
