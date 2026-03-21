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
import { GenderEnumValues } from "@repo/api/share";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { TextField } from "@/components/form/text-field";
import { SelectField } from "@/components/form/select-field";
import { capitalize } from "@/lib/text";
import { toastManager } from "@/components/ui/toast";
import {
  Toggle,
  ToggleGroup,
  ToggleGroupSeparator,
} from "@/components/ui/toggle-group";
import { AlertCircle, AlertTriangle } from "lucide-react";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";

const events = new EventEmitter();

export type OpenArgs = {
  lat: number;
  lng: number;
};

const genderEnumValues = ["male", "female", "other"] satisfies GenderEnumValues;
const emergencyLevelEnumValues = ["critical", "high", "medium"];

export const schema = z.object({
  note: z.string().optional(),
  address: z.string().optional(),
  emergencyLevel: z.enum(emergencyLevelEnumValues).optional(),
  victim: z.object({
    fullname: z.string({ message: "Full name is required" }).min(1),
    phone: z.string().optional(),
    phone2: z.string().optional(),
    email: z.string().optional(),
    age: z.string().optional(),
    gender: z.enum(genderEnumValues).optional(),
  }),
});

type Values = z.infer<typeof schema>;

export const CreateLocationModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [args, setArgs] = useState<OpenArgs | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      note: "",
      address: undefined,
      emergencyLevel: "medium",
      victim: {
        fullname: undefined,
        phone: undefined,
        phone2: undefined,
        email: undefined,
        age: undefined as any,
        gender: undefined,
      },
    },
  });

  const createLocationMutation = api.location.create.useMutation({
    onSuccess: () => {
      toastManager.add({
        title: "Location created successfully",
        type: "success",
      });
      setOpen(false);
    },
  });

  useEffect(() => {
    const onOpen = (openArgs: OpenArgs) => {
      setOpen(true);
      setArgs(openArgs);
      form.reset();
    };
    events.on("open", onOpen);
    events.on("close", () => setOpen(false));
  }, []);

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) setArgs(null);
  };

  const handleSubmit: SubmitHandler<Values> = async values => {
    console.log(values);
    if (!args) return;

    createLocationMutation.mutate({
      victim: {
        fullname: values.victim.fullname,
        phone: values.victim.phone,
        phone2: values.victim.phone2,
        email: values.victim.email,
        age: values.victim.age ? parseInt(values.victim.age) : undefined,
        gender: values.victim.gender,
      },
      emergencyLevel: values.emergencyLevel as any,
      lat: args.lat,
      lng: args.lng,
    });
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Add victim</SheetTitle>
          <SheetDescription>
            Enter victim details for this location.
          </SheetDescription>
        </SheetHeader>
        {args && (
          <form onSubmit={form.handleSubmit(handleSubmit)}>
            <SheetPanel className="space-y-4">
              {createLocationMutation.isError && (
                <Alert>
                  <AlertTitle>Failed to create location</AlertTitle>
                  <AlertDescription>
                    {createLocationMutation.error.message}
                  </AlertDescription>
                </Alert>
              )}
              <Controller
                name="victim.fullname"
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
                  name="victim.phone"
                  control={form.control}
                  render={props => (
                    <TextField
                      label="Phone"
                      placeholder="e.g 0901234567"
                      {...props}
                    />
                  )}
                />
                <Controller
                  name="victim.phone2"
                  control={form.control}
                  render={props => (
                    <TextField
                      label="Secondary Phone"
                      placeholder="e.g 0901234568"
                      {...props}
                    />
                  )}
                />
              </div>
              <div className="mt-2">
                <Controller
                  name="emergencyLevel"
                  control={form.control}
                  render={props => (
                    <Field>
                      <Label>Emergency Level</Label>
                      <ToggleGroup
                        value={[props.field.value as string]}
                        onValueChange={val => props.field.onChange(val[0])}
                        variant="outline"
                      >
                        <Toggle
                          className="text-red-600"
                          aria-label="Toggle critical"
                          value="critical"
                        >
                          <AlertCircle className="size-4" />
                          Critical
                        </Toggle>
                        <ToggleGroupSeparator />
                        <Toggle
                          className="text-yellow-600"
                          aria-label="Toggle high"
                          value="high"
                        >
                          <AlertTriangle className="size-4" />
                          High
                        </Toggle>
                        <ToggleGroupSeparator />
                        <Toggle aria-label="Toggle medium" value="medium">
                          Medium
                        </Toggle>
                      </ToggleGroup>
                    </Field>
                  )}
                />
              </div>
              <hr className="my-4" />
              <Controller
                name="victim.email"
                control={form.control}
                render={props => (
                  <TextField
                    label="Email"
                    placeholder="e.g example@example.com"
                    {...props}
                  />
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <Controller
                  name="victim.age"
                  control={form.control}
                  render={props => (
                    <TextField label="Age" placeholder="e.g 20" {...props} />
                  )}
                />
                <Controller
                  name="victim.gender"
                  control={form.control}
                  render={props => (
                    <SelectField
                      label="Gender"
                      placeholder="Select a gender"
                      options={genderEnumValues.map(gender => ({
                        label: capitalize(gender),
                        value: gender,
                      }))}
                      {...props}
                    />
                  )}
                />
              </div>

              {/* Facebook URL not in schema, skipping for now unless added */}
              <Controller
                name="note"
                control={form.control}
                render={props => (
                  <TextField label="Note" placeholder="Optional" {...props} />
                )}
              />
              <p className="text-xs text-muted-foreground font-mono">
                {args.lat.toFixed(6)}, {args.lng.toFixed(6)}
              </p>
              <Button disabled={createLocationMutation.isPending} type="submit">
                Add victim
              </Button>
            </SheetPanel>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
};

export const createLocationModal = (args: OpenArgs) => {
  events.emit("open", args);
};
