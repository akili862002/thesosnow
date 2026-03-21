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
import {
  Controller,
  type SubmitHandler,
  useFieldArray,
  useForm,
} from "react-hook-form";
import { GenderEnumValues } from "@repo/api/share";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { TextField } from "@/components/form/text-field";
import { SelectField } from "@/components/form/select-field";
import { toastManager } from "@/components/ui/toast";
import {
  Toggle,
  ToggleGroup,
  ToggleGroupSeparator,
} from "@/components/ui/toggle-group";
import { AlertCircle, AlertTriangle, Plus, Trash2 } from "lucide-react";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";

const events = new EventEmitter();

export type OpenArgs = {
  lat: number;
  lng: number;
};

const genderEnumValues = ["male", "female", "other"] satisfies GenderEnumValues;
const emergencyLevelEnumValues = ["critical", "high", "medium"];

const victimSchema = z.object({
  fullname: z.string({ message: "Full name is required" }).min(1),
  phone: z.string().optional(),
  phone2: z.string().optional(),
  email: z.string().optional(),
  age: z.string().optional(),
  gender: z.enum(genderEnumValues).optional(),
});

export const schema = z.object({
  note: z.string().optional(),
  address: z.string().optional(),
  emergencyLevel: z.enum(emergencyLevelEnumValues).optional(),
  victims: z.array(victimSchema).min(1),
});

type Values = z.infer<typeof schema>;

export const CreateLocationModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [args, setArgs] = useState<OpenArgs | null>(null);
  const emptyVictim = {
    fullname: "",
    phone: undefined,
    phone2: undefined,
    email: undefined,
    age: undefined as any,
    gender: undefined,
  };

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      note: "",
      address: undefined,
      emergencyLevel: "medium",
      victims: [emptyVictim],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "victims",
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
    if (!args) return;

    createLocationMutation.mutate({
      victims: values.victims.map(v => ({
        fullname: v.fullname,
        phone: v.phone,
        phone2: v.phone2,
        email: v.email,
        age: v.age ? parseInt(v.age) : undefined,
        gender: v.gender,
      })),
      emergencyLevel: values.emergencyLevel as any,
      lat: args.lat,
      lng: args.lng,
    });
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Thêm nạn nhân</SheetTitle>
          <SheetDescription>
            Nhập thông tin nạn nhân cho vị trí này.
          </SheetDescription>
        </SheetHeader>
        {args && (
          <form onSubmit={form.handleSubmit(handleSubmit)}>
            <SheetPanel className="space-y-4">
              {createLocationMutation.isError && (
                <Alert>
                  <AlertTitle>Tạo vị trí thất bại</AlertTitle>
                  <AlertDescription>
                    {createLocationMutation.error.message}
                  </AlertDescription>
                </Alert>
              )}
              <div className="mt-2">
                <Controller
                  name="emergencyLevel"
                  control={form.control}
                  render={props => (
                    <Field>
                      <Label>Mức độ khẩn cấp</Label>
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
                          Khẩn cấp
                        </Toggle>
                        <ToggleGroupSeparator />
                        <Toggle
                          className="text-yellow-600"
                          aria-label="Toggle high"
                          value="high"
                        >
                          <AlertTriangle className="size-4" />
                          Cao
                        </Toggle>
                        <ToggleGroupSeparator />
                        <Toggle aria-label="Toggle medium" value="medium">
                          Trung bình
                        </Toggle>
                      </ToggleGroup>
                    </Field>
                  )}
                />
              </div>

              <Controller
                name="note"
                control={form.control}
                render={props => (
                  <TextField
                    label="Ghi chú"
                    placeholder="Tùy chọn"
                    {...props}
                  />
                )}
              />

              <hr className="my-4" />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-semibold">
                    Nạn nhân ({fields.length})
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => append(emptyVictim)}
                  >
                    <Plus className="size-4 mr-1" />
                    Thêm nạn nhân
                  </Button>
                </div>

                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="rounded-lg border p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-muted-foreground">
                        #{index + 1}
                      </span>
                      {fields.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => remove(index)}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      )}
                    </div>

                    <Controller
                      name={`victims.${index}.fullname`}
                      control={form.control}
                      render={props => (
                        <TextField
                          autoFocus={index === 0}
                          label="Họ và tên"
                          placeholder="VD: Nguyễn Văn A"
                          required
                          {...props}
                        />
                      )}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <Controller
                        name={`victims.${index}.phone`}
                        control={form.control}
                        render={props => (
                          <TextField
                            label="Điện thoại"
                            placeholder="VD: 0901234567"
                            {...props}
                          />
                        )}
                      />
                      <Controller
                        name={`victims.${index}.phone2`}
                        control={form.control}
                        render={props => (
                          <TextField
                            label="Điện thoại phụ"
                            placeholder="VD: 0901234568"
                            {...props}
                          />
                        )}
                      />
                    </div>
                    <Controller
                      name={`victims.${index}.email`}
                      control={form.control}
                      render={props => (
                        <TextField
                          label="Email"
                          placeholder="e.g example@example.com"
                          {...props}
                        />
                      )}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <Controller
                        name={`victims.${index}.age`}
                        control={form.control}
                        render={props => (
                          <TextField
                            label="Tuổi"
                            placeholder="VD: 20"
                            {...props}
                          />
                        )}
                      />
                      <Controller
                        name={`victims.${index}.gender`}
                        control={form.control}
                        render={props => (
                          <SelectField
                            label="Giới tính"
                            placeholder="Chọn giới tính"
                            options={[
                              { label: "Nam", value: "male" },
                              { label: "Nữ", value: "female" },
                              { label: "Khác", value: "other" },
                            ]}
                            {...props}
                          />
                        )}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground font-mono">
                {args.lat.toFixed(6)}, {args.lng.toFixed(6)}
              </p>
              <Button disabled={createLocationMutation.isPending} type="submit">
                Lưu vị trí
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
