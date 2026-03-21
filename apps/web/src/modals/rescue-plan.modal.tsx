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
import { Controller, useForm, type Control } from "react-hook-form";
import { TextField } from "@/components/form/text-field";
import { SelectField } from "@/components/form/select-field";
import { toastManager } from "@/components/ui/toast";
import { Label } from "@/components/ui/label";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Loader2, X, Check, AlertCircle, Eye, Pencil } from "lucide-react";
import Markdown from "react-markdown";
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
  vehicleIds?: string[];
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
  vehicleIds: z.array(z.string()),
});

type Values = z.infer<typeof schema>;

function PickerList<T extends { id: string }>({
  items,
  selected,
  onToggle,
  renderItem,
  loading,
  emptyText,
  sortSelected = false,
  selectedBg = "bg-blue-50",
  checkColor = "bg-blue-600 border-blue-600",
}: {
  items: T[];
  selected: string[];
  onToggle: (id: string) => void;
  renderItem: (item: T) => React.ReactNode;
  loading: boolean;
  emptyText: string;
  sortSelected?: boolean;
  selectedBg?: string;
  checkColor?: string;
}) {
  if (loading) return <p className="text-sm text-muted-foreground py-2">Loading...</p>;
  if (!items.length) return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
      <AlertCircle className="size-4" /> {emptyText}
    </div>
  );
  const sorted = sortSelected
    ? [...items].sort((a, b) => {
        const aSelected = selected.includes(a.id) ? 0 : 1;
        const bSelected = selected.includes(b.id) ? 0 : 1;
        return aSelected - bSelected;
      })
    : items;
  return (
    <div className="max-h-40 overflow-y-auto border rounded-lg divide-y">
      {sorted.map(item => {
        const isSelected = selected.includes(item.id);
        return (
          <div
            key={item.id}
            className={cn(
              "flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-accent/50 transition-colors",
              isSelected && selectedBg,
            )}
            onClick={() => onToggle(item.id)}
          >
            <div className={cn(
              "size-4 rounded border flex items-center justify-center flex-shrink-0",
              isSelected ? checkColor : "border-input",
            )}>
              {isSelected && <Check className="size-3 text-white" />}
            </div>
            {renderItem(item)}
          </div>
        );
      })}
    </div>
  );
}

const DescriptionField: React.FC<{
  control: Control<Values>;
  selectedVictimIds: string[];
  isPending: boolean;
  onGenerate: () => void;
}> = ({ control, selectedVictimIds, isPending, onGenerate }) => {
  const [preview, setPreview] = useState(true);

  return (
    <Controller
      name="description"
      control={control}
      render={({ field, fieldState }) => (
        <Field>
          <div className="flex items-center justify-between">
            <Label>Description</Label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPreview(false)}
                className={cn(
                  "flex items-center gap-1 px-2 py-0.5 rounded text-xs transition-colors",
                  !preview ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Pencil className="size-3" /> Write
              </button>
              <button
                type="button"
                onClick={() => setPreview(true)}
                className={cn(
                  "flex items-center gap-1 px-2 py-0.5 rounded text-xs transition-colors",
                  preview ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Eye className="size-3" /> Preview
              </button>
              <div className="w-px h-4 bg-border mx-1" />
              <Button
                type="button" variant="ghost" size="sm"
                className="h-7 text-xs gap-1 text-violet-600 hover:text-violet-700"
                disabled={!selectedVictimIds.length || isPending}
                onClick={onGenerate}
              >
                {isPending ? <Loader2 className="size-3 animate-spin" /> : <Sparkles className="size-3" />}
                AI Generate
              </Button>
            </div>
          </div>

          {preview ? (
            <div className="min-h-[104px] rounded-md border bg-muted/30 px-3 py-2 text-sm prose prose-sm max-w-none">
              {field.value ? (
                <Markdown>{field.value}</Markdown>
              ) : (
                <p className="text-muted-foreground italic">Nothing to preview.</p>
              )}
            </div>
          ) : (
            <Textarea
              placeholder="Situation, vehicles to deploy, supplies to bring... (supports **markdown**)"
              rows={4}
              {...field}
            />
          )}

          {!selectedVictimIds.length && (
            <p className="text-xs text-muted-foreground">Select victims to enable AI generation</p>
          )}
          {fieldState.error?.message && (
            <p className="text-sm text-destructive">{fieldState.error.message}</p>
          )}
        </Field>
      )}
    />
  );
};

export const RescuePlanModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [args, setArgs] = useState<OpenArgs | null>(null);
  const [suggestResult, setSuggestResult] = useState<{
    name: string; victimIds: string[]; reasoning: string;
  }[] | null>(null);
  const utils = api.useUtils();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "", description: "", status: "draft", priority: "medium",
      victimIds: [], rescuerIds: [], vehicleIds: [],
    },
  });

  const selectedVictimIds = form.watch("victimIds");
  const selectedRescuerIds = form.watch("rescuerIds");
  const selectedVehicleIds = form.watch("vehicleIds");

  const victimsQuery  = api.victim.findMany.useQuery({}, { enabled: open, staleTime: 30_000 });
  const rescuersQuery = api.rescuer.findMany.useQuery({}, { enabled: open, staleTime: 30_000 });
  const vehiclesQuery = api.vehicle.findMany.useQuery({}, { enabled: open, staleTime: 30_000 });

  const createMutation = api.rescuePlan.create.useMutation({
    onSuccess: () => { toastManager.add({ title: "Rescue plan created", type: "success" }); utils.rescuePlan.findMany.invalidate(); setOpen(false); },
    onError: e => toastManager.add({ title: "Failed to create plan", description: e.message, type: "error" }),
  });

  const updateMutation = api.rescuePlan.update.useMutation({
    onSuccess: () => { toastManager.add({ title: "Rescue plan updated", type: "success" }); utils.rescuePlan.findMany.invalidate(); setOpen(false); },
    onError: e => toastManager.add({ title: "Failed to update plan", description: e.message, type: "error" }),
  });

  const suggestMutation = api.rescuePlan.suggestVictimGroups.useMutation({
    onSuccess: data => setSuggestResult(data.groups),
    onError: e => toastManager.add({ title: "AI suggestion failed", description: e.message, type: "error" }),
  });

  const generateDescriptionMutation = api.rescuePlan.generateDescription.useMutation({
    onSuccess: data => { form.setValue("description", data.description); toastManager.add({ title: "Description generated", type: "success" }); },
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
        vehicleIds: plan?.vehicleIds ?? [],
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

  const toggleId = useCallback((field: "victimIds" | "rescuerIds" | "vehicleIds", id: string) => {
    const current = form.getValues(field);
    form.setValue(field, current.includes(id) ? current.filter(x => x !== id) : [...current, id]);
  }, [form]);

  const isEdit = !!args?.plan?.id;
  const isPending = createMutation.isPending || updateMutation.isPending;
  const victims  = victimsQuery.data  ?? [];
  const rescuers = rescuersQuery.data ?? [];
  const vehicles = vehiclesQuery.data ?? [];

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="w-[600px] sm:max-w-[600px]">
        <SheetHeader>
          <SheetTitle>{isEdit ? "Edit Rescue Plan" : "Create Rescue Plan"}</SheetTitle>
          <SheetDescription>
            {isEdit ? "Update this rescue plan." : "Assign victims, rescuers and vehicles to a new plan."}
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <SheetPanel className="space-y-5">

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
                    options={["low", "medium", "high", "critical"].map(p => ({ label: capitalize(p), value: p }))}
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
                    <span className="ml-1.5 text-xs text-muted-foreground">({selectedVictimIds.length})</span>
                  )}
                </Label>
                <Button
                  type="button" variant="ghost" size="sm"
                  className="h-7 text-xs gap-1 text-violet-600 hover:text-violet-700"
                  disabled={suggestMutation.isPending || !victims.length}
                  onClick={() => suggestMutation.mutate()}
                >
                  {suggestMutation.isPending ? <Loader2 className="size-3 animate-spin" /> : <Sparkles className="size-3" />}
                  Intelligent Group
                </Button>
              </div>

              {suggestResult && suggestResult.length > 0 && (
                <div className="border rounded-lg p-3 bg-violet-50 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-violet-700">
                    <Sparkles className="size-3" /> AI suggested groups — click to apply
                  </div>
                  {suggestResult.map((group, i) => (
                    <div
                      key={i}
                      className="border border-violet-200 rounded-md p-2.5 bg-white cursor-pointer hover:border-violet-400 transition-colors"
                      onClick={() => { form.setValue("victimIds", group.victimIds); setSuggestResult(null); }}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{group.name}</span>
                        <span className="text-xs text-muted-foreground">{group.victimIds.length} victims</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{group.reasoning}</p>
                    </div>
                  ))}
                  <Button type="button" variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setSuggestResult(null)}>
                    <X className="size-3 mr-1" /> Dismiss
                  </Button>
                </div>
              )}

              <PickerList
                items={victims}
                selected={selectedVictimIds}
                onToggle={id => toggleId("victimIds", id)}
                loading={victimsQuery.isLoading}
                emptyText="No victims found"
                sortSelected
                selectedBg="bg-blue-50"
                checkColor="bg-blue-600 border-blue-600"
                renderItem={victim => (
                  <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                    <div className="min-w-0">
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
                          victim.location.emergencyLevel === "high"     && "border-orange-300 text-orange-700 bg-orange-50",
                          victim.location.emergencyLevel === "medium"   && "border-yellow-300 text-yellow-700 bg-yellow-50",
                        )}
                      >
                        {capitalize(victim.location.emergencyLevel)}
                      </Badge>
                    )}
                  </div>
                )}
              />
            </Field>

            {/* Description */}
            <DescriptionField
              control={form.control}
              selectedVictimIds={selectedVictimIds}
              isPending={generateDescriptionMutation.isPending}
              onGenerate={() => generateDescriptionMutation.mutate({ victimIds: selectedVictimIds })}
            />

            {/* Rescuers */}
            <Field>
              <Label>
                Rescuers
                {selectedRescuerIds.length > 0 && (
                  <span className="ml-1.5 text-xs text-muted-foreground">({selectedRescuerIds.length})</span>
                )}
              </Label>
              <PickerList
                items={rescuers}
                selected={selectedRescuerIds}
                onToggle={id => toggleId("rescuerIds", id)}
                loading={rescuersQuery.isLoading}
                emptyText="No rescuers found"
                selectedBg="bg-green-50"
                checkColor="bg-green-600 border-green-600"
                renderItem={rescuer => (
                  <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{rescuer.fullName}</div>
                      {rescuer.role && (
                        <div className="text-xs text-muted-foreground capitalize">{rescuer.role}</div>
                      )}
                    </div>
                    {rescuer.status && (
                      <span className={cn(
                        "text-xs px-1.5 py-0.5 rounded-full flex-shrink-0",
                        rescuer.status === "available"  && "bg-green-100 text-green-700",
                        rescuer.status === "on_mission" && "bg-blue-100 text-blue-700",
                        rescuer.status === "off_duty"   && "bg-gray-100 text-gray-600",
                        rescuer.status === "injured"    && "bg-red-100 text-red-700",
                      )}>
                        {rescuer.status === "on_mission" ? "On Mission" : capitalize(rescuer.status)}
                      </span>
                    )}
                  </div>
                )}
              />
            </Field>

            {/* Vehicles */}
            <Field>
              <Label>
                Vehicles
                {selectedVehicleIds.length > 0 && (
                  <span className="ml-1.5 text-xs text-muted-foreground">({selectedVehicleIds.length})</span>
                )}
              </Label>
              <PickerList
                items={vehicles}
                selected={selectedVehicleIds}
                onToggle={id => toggleId("vehicleIds", id)}
                loading={vehiclesQuery.isLoading}
                emptyText="No vehicles found"
                selectedBg="bg-orange-50"
                checkColor="bg-orange-500 border-orange-500"
                renderItem={vehicle => (
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{vehicle.name}</div>
                    {vehicle.note && (
                      <div className="text-xs text-muted-foreground truncate">{vehicle.note}</div>
                    )}
                  </div>
                )}
              />
            </Field>

            <Button disabled={isPending} type="submit" className="w-full">
              {isPending ? <><Loader2 className="size-4 mr-2 animate-spin" /> Saving...</> : isEdit ? "Save Changes" : "Create Plan"}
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
