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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Field } from "@/components/ui/field";

const events = new EventEmitter();

// Based on Victim object properties needed for update
export type VictimData = {
  id: string;
  fullname: string;
  phone?: string | null;
  phone2?: string | null;
  email?: string | null;
  age?: number | null;
  gender?: "male" | "female" | "other" | null;
  note?: string | null;
  facebookURL?: string | null;
  addressText?: string | null;
};

export type OpenArgs = {
  victim?: VictimData;
};

const genderEnumValues = ["male", "female", "other"] satisfies GenderEnumValues;

export const schema = z.object({
  fullname: z.string({ message: "Full name is required" }).min(1),
  phone: z.string().optional(),
  phone2: z.string().optional(),
  email: z.string().optional(),
  age: z.string().optional(),
  gender: z.enum(genderEnumValues).optional(),
  note: z.string().optional(),
  facebookURL: z.string().optional(),
  addressText: z.string().optional(),
});

type Values = z.infer<typeof schema>;

export const VictimModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [args, setArgs] = useState<OpenArgs | null>(null);
  const utils = api.useUtils();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullname: "",
      phone: "",
      phone2: "",
      email: "",
      age: "",
      gender: undefined,
      note: "",
      facebookURL: "",
      addressText: "",
    },
  });

  const createVictimMutation = api.victim.create.useMutation({
    onSuccess: () => {
      toastManager.add({
        title: "Đã thêm nạn nhân",
        type: "success",
      });
      utils.victim.findMany.invalidate();
      setOpen(false);
    },
  });

  const updateVictimMutation = api.victim.update.useMutation({
    onSuccess: () => {
      toastManager.add({
        title: "Đã cập nhật nạn nhân",
        type: "success",
      });
      utils.victim.findMany.invalidate();
      setOpen(false);
    },
  });

  useEffect(() => {
    const onOpen = (openArgs?: OpenArgs) => {
      setOpen(true);
      setArgs(openArgs || null);
      
      if (openArgs?.victim) {
        const v = openArgs.victim;
        form.reset({
          fullname: v.fullname || "",
          phone: v.phone || "",
          phone2: v.phone2 || "",
          email: v.email || "",
          age: v.age ? v.age.toString() : "",
          gender: v.gender || undefined,
          note: v.note || "",
          facebookURL: v.facebookURL || "",
          addressText: v.addressText || "",
        });
      } else {
        form.reset({
          fullname: "",
          phone: "",
          phone2: "",
          email: "",
          age: "",
          gender: undefined,
          note: "",
          facebookURL: "",
          addressText: "",
        });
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
      fullname: values.fullname,
      phone: values.phone || "",
      phone2: values.phone2 || undefined,
      email: values.email || undefined,
      age: values.age ? parseInt(values.age) : undefined,
      gender: values.gender,
      note: values.note || undefined,
      facebookURL: values.facebookURL || undefined,
      addressText: values.addressText || undefined,
    };

    if (args?.victim?.id) {
      updateVictimMutation.mutate({
        id: args.victim.id,
        data: payload,
      });
    } else {
      createVictimMutation.mutate(payload);
    }
  };

  const isPending = createVictimMutation.isPending || updateVictimMutation.isPending;
  const isEdit = !!args?.victim;

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{isEdit ? "Chỉnh sửa nạn nhân" : "Thêm nạn nhân"}</SheetTitle>
          <SheetDescription>
            {isEdit ? "Cập nhật thông tin nạn nhân." : "Nhập thông tin nạn nhân mới."}
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={form.handleSubmit(handleSubmit)}>
          <SheetPanel className="space-y-4">
            {createVictimMutation.isError && (
              <Alert>
                <AlertTitle>Tạo mới thất bại</AlertTitle>
                <AlertDescription>
                  {createVictimMutation.error.message}
                </AlertDescription>
              </Alert>
            )}
            {updateVictimMutation.isError && (
              <Alert>
                <AlertTitle>Cập nhật thất bại</AlertTitle>
                <AlertDescription>
                  {updateVictimMutation.error.message}
                </AlertDescription>
              </Alert>
            )}

            <Controller
              name="fullname"
              control={form.control}
              render={props => (
                <TextField
                  autoFocus
                  label="Họ và tên"
                  placeholder="VD: Nguyễn Văn A"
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
                  <TextField
                    label="Số điện thoại"
                    placeholder="VD: 0901234567"
                    {...props}
                  />
                )}
              />
              <Controller
                name="phone2"
                control={form.control}
                render={props => (
                  <TextField
                    label="Số điện thoại phụ"
                    placeholder="VD: 0901234568"
                    {...props}
                  />
                )}
              />
            </div>
            <Controller
              name="email"
              control={form.control}
              render={props => (
                <TextField
                  label="Email"
                  placeholder="VD: example@example.com"
                  {...props}
                />
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <Controller
                name="age"
                control={form.control}
                render={props => (
                  <TextField label="Tuổi" placeholder="VD: 20" {...props} />
                )}
              />
              <Controller
                name="gender"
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
            <Controller
              name="facebookURL"
              control={form.control}
              render={props => (
                <TextField label="Facebook URL" placeholder="https://facebook.com/..." {...props} />

              )}
            />
            <Controller
              name="addressText"
              control={form.control}
              render={props => (
                <TextField label="Địa chỉ" placeholder="Tùy chọn" {...props} />
              )}
            />
            <Controller
              name="note"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <Label>Ghi chú</Label>
                  <Textarea
                    placeholder="Ghi chú thêm..."
                    {...field}
                    rows={3}
                  />
                  {fieldState.error?.message && (
                    <p className="text-sm text-destructive">{fieldState.error.message}</p>
                  )}
                </Field>
              )}
            />

            <Button disabled={isPending} type="submit" className="w-full">
              {isEdit ? "Lưu thay đổi" : "Thêm nạn nhân"}
            </Button>
          </SheetPanel>
        </form>
      </SheetContent>
    </Sheet>
  );
};

export const openVictimModal = (args?: OpenArgs) => {
  events.emit("open", args);
};
