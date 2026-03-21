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
import { toastManager } from "@/components/ui/toast";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Field } from "@/components/ui/field";
import { ImageUpload } from "@/components/ui/upload";
import { Loader2 } from "lucide-react";

const events = new EventEmitter();

export type OpenArgs = {
  vehicleId?: string;
};

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  image: z.string().optional(),
  note: z.string().optional(),
  tags: z.string().optional(),
});

type Values = z.infer<typeof schema>;

export const VehicleModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [args, setArgs] = useState<OpenArgs | null>(null);
  const utils = api.useUtils();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      image: "",
      note: "",
      tags: "",
    },
  });

  const createMutation = api.vehicle.create.useMutation({
    onSuccess: () => {
      toastManager.add({
        title: "Đã thêm phương tiện",
        type: "success",
      });
      utils.vehicle.findMany.invalidate();
      setOpen(false);
    },
  });

  const updateMutation = api.vehicle.update.useMutation({
    onSuccess: () => {
      toastManager.add({
        title: "Đã cập nhật phương tiện",
        type: "success",
      });
      utils.vehicle.findMany.invalidate();
      setOpen(false);
    },
  });

  const vehicleQuery = api.vehicle.findById.useQuery(
    { id: args?.vehicleId || "" },
    { enabled: !!args?.vehicleId },
  );

  const vehicle = vehicleQuery.data;

  useEffect(() => {
    if (vehicle) {
      form.reset({
        name: vehicle.name || "",
        image: vehicle.image || "",
        note: vehicle.note || "",
        // tags: vehicle.tags || "",
      });
    }
  }, [vehicle, form]);

  useEffect(() => {
    const onOpen = (openArgs?: OpenArgs) => {
      setOpen(true);
      setArgs(openArgs || null);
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
      name: values.name,
      image: values.image || undefined,
      note: values.note || undefined,
      tags: values.tags || undefined,
    };

    if (args?.vehicleId) {
      updateMutation.mutate({
        id: args.vehicleId,
        data: payload,
      });
    } else {
      createMutation.mutate(payload);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const isEdit = !!args?.vehicleId;

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>
            {isEdit ? "Chỉnh sửa phương tiện" : "Thêm phương tiện"}
          </SheetTitle>
          <SheetDescription>
            {isEdit
              ? "Cập nhật thông tin phương tiện."
              : "Nhập thông tin phương tiện mới."}
          </SheetDescription>
        </SheetHeader>
        {isEdit && vehicleQuery.isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="size-6 animate-spin mb-2" />
            <p className="text-sm">Đang tải phương tiện...</p>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(handleSubmit)}>
            <SheetPanel className="space-y-4">
              {createMutation.isError && (
                <Alert>
                  <AlertTitle>Tạo mới thất bại</AlertTitle>
                  <AlertDescription>
                    {createMutation.error.message}
                  </AlertDescription>
                </Alert>
              )}
              {updateMutation.isError && (
                <Alert>
                  <AlertTitle>Cập nhật thất bại</AlertTitle>
                  <AlertDescription>
                    {updateMutation.error.message}
                  </AlertDescription>
                </Alert>
              )}

              <Controller
                name="name"
                control={form.control}
                render={props => (
                  <TextField
                    autoFocus
                    label="Tên"
                    placeholder="VD: Xuồng cứu hộ 01"
                    required
                    {...props}
                  />
                )}
              />
              <Controller
                name="image"
                control={form.control}
                render={({ field }) => (
                  <Field className="w-full">
                    <Label>Hình ảnh</Label>
                    <ImageUpload
                      value={field.value}
                      onChange={url => field.onChange(url ?? "")}
                    />
                  </Field>
                )}
              />
              <Controller
                name="tags"
                control={form.control}
                render={props => (
                  <TextField
                    label="Thẻ tag"
                    placeholder="VD: cứu hộ, vận chuyển"
                    {...props}
                  />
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
                      <p className="text-sm text-destructive">
                        {fieldState.error.message}
                      </p>
                    )}
                  </Field>
                )}
              />

              <Button disabled={isPending} type="submit" className="w-full">
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {isEdit ? "Đang lưu..." : "Đang tạo..."}
                  </>
                ) : isEdit ? (
                  "Lưu thay đổi"
                ) : (
                  "Thêm phương tiện"
                )}
              </Button>
            </SheetPanel>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
};

export const openVehicleModal = (args?: OpenArgs) => {
  events.emit("open", args);
};
