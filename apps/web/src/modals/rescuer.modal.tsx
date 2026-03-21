import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetPanel,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { EventEmitter } from "events";
import { api } from "@/trpc/react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, type SubmitHandler, useForm } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { TextField } from "@/components/form/text-field";
import { SelectField } from "@/components/form/select-field";
import { toastManager } from "@/components/ui/toast";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Field } from "@/components/ui/field";

const events = new EventEmitter();

export type RescuerData = {
  id: string;
  fullName: string;
  phone: string;
  secondaryPhone?: string | null;
  email?: string | null;
  address?: string | null;
  role?: "medic" | "diver" | "firefighter" | "mountain_rescue" | "logistics" | "coordinator" | null;
  status?: "available" | "on_mission" | "off_duty" | "injured" | null;
  experienceLevel?: "junior" | "intermediate" | "senior" | "lead" | null;
  certifications?: string[] | null;
  region?: string | null;
  avatarUrl?: string | null;
  note?: string | null;
};

export type OpenArgs = {
  rescuer?: RescuerData;
};

const roleOptions = [
  { label: "Medic", value: "medic" },
  { label: "Diver", value: "diver" },
  { label: "Firefighter", value: "firefighter" },
  { label: "Mountain Rescue", value: "mountain_rescue" },
  { label: "Logistics", value: "logistics" },
  { label: "Coordinator", value: "coordinator" },
] as const;

const statusOptions = [
  { label: "Available", value: "available" },
  { label: "On Mission", value: "on_mission" },
  { label: "Off Duty", value: "off_duty" },
  { label: "Injured", value: "injured" },
] as const;

const schema = z.object({
  fullName: z.string({ message: "Full name is required" }).min(1),
  phone: z.string({ message: "Phone is required" }).min(1),
  secondaryPhone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
  role: z
    .enum(["medic", "diver", "firefighter", "mountain_rescue", "logistics", "coordinator"])
    .optional(),
  status: z.enum(["available", "on_mission", "off_duty", "injured"]).optional(),
  region: z.string().optional(),
  note: z.string().optional(),
});

type Values = z.infer<typeof schema>;

const emptyDefaults: Values = {
  fullName: "",
  phone: "",
  secondaryPhone: "",
  email: "",
  address: "",
  role: undefined,
  status: undefined,
  region: "",
  note: "",
};

export const RescuerModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [args, setArgs] = useState<OpenArgs | null>(null);
  const utils = api.useUtils();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: emptyDefaults,
  });

  const createMutation = api.rescuer.create.useMutation({
    onSuccess: () => {
      toastManager.add({ title: "Rescuer created successfully", type: "success" });
      utils.rescuer.findMany.invalidate();
      setOpen(false);
    },
  });

  const updateMutation = api.rescuer.update.useMutation({
    onSuccess: () => {
      toastManager.add({ title: "Rescuer updated successfully", type: "success" });
      utils.rescuer.findMany.invalidate();
      setOpen(false);
    },
  });

  useEffect(() => {
    const onOpen = (openArgs?: OpenArgs) => {
      setOpen(true);
      setArgs(openArgs || null);

      if (openArgs?.rescuer) {
        const r = openArgs.rescuer;
        form.reset({
          fullName: r.fullName || "",
          phone: r.phone || "",
          secondaryPhone: r.secondaryPhone || "",
          email: r.email || "",
          address: r.address || "",
          role: r.role || undefined,
          status: r.status || undefined,
          region: r.region || "",
          note: r.note || "",
        });
      } else {
        form.reset(emptyDefaults);
      }
    };
    events.on("open", onOpen);
    events.on("close", () => setOpen(false));
    return () => {
      events.off("open", onOpen);
      events.off("close", () => setOpen(false));
    };
  }, [form]);

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) setArgs(null);
  };

  const handleSubmit: SubmitHandler<Values> = async values => {
    const payload = {
      fullName: values.fullName,
      phone: values.phone,
      secondaryPhone: values.secondaryPhone || undefined,
      email: values.email || undefined,
      address: values.address || undefined,
      role: values.role,
      status: values.status,
      region: values.region || undefined,
      note: values.note || undefined,
    };

    if (args?.rescuer?.id) {
      updateMutation.mutate({ id: args.rescuer.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const isEdit = !!args?.rescuer;

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{isEdit ? "Edit rescuer" : "Add rescuer"}</SheetTitle>
          <SheetDescription>
            {isEdit ? "Update rescuer details." : "Enter rescuer details to add."}
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={form.handleSubmit(handleSubmit)}>
          <SheetPanel className="space-y-4">
            {createMutation.isError && (
              <Alert>
                <AlertTitle>Failed to create</AlertTitle>
                <AlertDescription>{createMutation.error.message}</AlertDescription>
              </Alert>
            )}
            {updateMutation.isError && (
              <Alert>
                <AlertTitle>Failed to update</AlertTitle>
                <AlertDescription>{updateMutation.error.message}</AlertDescription>
              </Alert>
            )}

            <Controller
              name="fullName"
              control={form.control}
              render={props => (
                <TextField
                  autoFocus
                  label="Full name"
                  placeholder="e.g Nguyen Van A"
                  required
                  {...props}
                />
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <Controller
                name="phone"
                control={form.control}
                render={props => (
                  <TextField label="Phone" placeholder="e.g 0901234567" required {...props} />
                )}
              />
              <Controller
                name="secondaryPhone"
                control={form.control}
                render={props => (
                  <TextField label="Secondary Phone" placeholder="e.g 0901234568" {...props} />
                )}
              />
            </div>
            <Controller
              name="email"
              control={form.control}
              render={props => (
                <TextField label="Email" placeholder="e.g example@example.com" {...props} />
              )}
            />
            <Controller
              name="address"
              control={form.control}
              render={props => (
                <TextField label="Address" placeholder="e.g 123 Main St" {...props} />
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <Controller
                name="role"
                control={form.control}
                render={props => (
                  <SelectField
                    label="Role"
                    placeholder="Select a role"
                    options={roleOptions.map(o => ({ label: o.label, value: o.value }))}
                    {...props}
                  />
                )}
              />
              <Controller
                name="status"
                control={form.control}
                render={props => (
                  <SelectField
                    label="Status"
                    placeholder="Select a status"
                    options={statusOptions.map(o => ({ label: o.label, value: o.value }))}
                    {...props}
                  />
                )}
              />
            </div>

            <Controller
              name="region"
              control={form.control}
              render={props => (
                <TextField
                  label="Region"
                  placeholder="e.g Zone A - Mekong Delta"
                  helperText="Assigned operational zone or region"
                  {...props}
                />
              )}
            />

            <Controller
              name="note"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <Label>Note</Label>
                  <Textarea placeholder="Any additional notes..." {...field} rows={3} />
                  {fieldState.error?.message && (
                    <p className="text-sm text-destructive">{fieldState.error.message}</p>
                  )}
                </Field>
              )}
            />

            <Button disabled={isPending} type="submit" className="w-full">
              {isEdit ? "Save Changes" : "Add Rescuer"}
            </Button>
          </SheetPanel>
        </form>
      </SheetContent>
    </Sheet>
  );
};

export const openRescuerModal = (args?: OpenArgs) => {
  events.emit("open", args);
};
