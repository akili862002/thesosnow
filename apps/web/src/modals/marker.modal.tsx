import { useCallback, useEffect, useState } from "react";
import { EventEmitter } from "events";
import {
  Sheet,
  SheetHeader,
  SheetTitle,
  SheetPanel,
  SheetPopup,
} from "@/components/ui/sheet";
import { api } from "@/trpc/react";
import z from "zod";
import { LatLng } from "@/pages/home/types";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { TextField } from "@/components/form/text-field";
import { makers } from "@/consts/makers";
import { cn } from "@/lib/utils";
import { FieldError } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Trash } from "lucide-react";

const events = new EventEmitter();

type Args =
  | {
      mode: "create";
      latlng: LatLng;
    }
  | {
      mode: "edit";
      markerId: string;
    };

const schema = z.object({
  makerType: z.string().min(1, "Maker type is required"),
  note: z.string().optional(),
  name: z.string().optional(),
});

export const MarkerModal = () => {
  const [open, setOpen] = useState(false);
  const [args, setArgs] = useState<Args | null>(null);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      makerType: "",
      note: "",
      name: "",
    },
  });

  const markerQuery = api.marker.findById.useQuery(
    { id: args?.mode === "edit" ? args.markerId : "" },
    {
      enabled: args?.mode === "edit" && !!args.markerId,
    },
  );
  const createMarker = api.marker.create.useMutation({
    onSuccess: () => {
      handleClose();
    },
  });
  const updateMarker = api.marker.update.useMutation({
    onSuccess: () => {
      handleClose();
    },
  });
  const deleteMarker = api.marker.delete.useMutation({
    onSuccess: () => {
      handleClose();
    },
  });

  const editMarker = markerQuery.data;

  useEffect(() => {
    const handleOpen = (args: Args) => {
      setArgs(args);
      setOpen(true);
    };

    events.on("open", handleOpen);
    events.on("close", handleClose);
    return () => {
      events.off("open", handleOpen);
      events.off("close", handleClose);
    };
  }, []);

  useEffect(() => {
    if (editMarker) {
      form.reset({
        makerType: editMarker.markType ?? "",
        note: editMarker.note ?? "",
        name: editMarker.name ?? "",
      });
    }
  }, [editMarker, form]);

  useEffect(() => {
    if (!open) {
      form.reset({
        makerType: "",
        note: "",
        name: "",
      });
    }
  }, [open, form]);

  const handleClose = useCallback(() => {
    setOpen(false);
    setArgs(null);
  }, []);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      handleClose();
    }
  };

  const handleSubmit = (data: z.infer<typeof schema>) => {
    if (args?.mode === "create") {
      createMarker.mutate({
        lat: args.latlng.lat,
        lng: args.latlng.lng,
        markType: data.makerType,
        note: data.note || undefined,
        name: data.name || undefined,
        type: "mark",
      });
    } else if (args?.mode === "edit") {
      updateMarker.mutate({
        id: args.markerId,
        data: {
          markType: data.makerType,
          note: data.note || undefined,
          name: data.name || undefined,
        },
      });
    }
  };

  const isLoading = createMarker.isPending || updateMarker.isPending;
  const isEditMode = args?.mode === "edit";

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetPopup>
        <SheetHeader>
          <SheetTitle>
            {isEditMode ? "Chỉnh sửa điểm đánh dấu" : "Tạo điểm đánh dấu"}
          </SheetTitle>
        </SheetHeader>
        <SheetPanel>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            {createMarker.isError && (
              <Alert variant="error">
                <AlertTitle>Tạo điểm đánh dấu thất bại</AlertTitle>
                <AlertDescription>
                  {createMarker.error.message}
                </AlertDescription>
              </Alert>
            )}
            {updateMarker.isError && (
              <Alert variant="error">
                <AlertTitle>Cập nhật điểm đánh dấu thất bại</AlertTitle>
                <AlertDescription>
                  {updateMarker.error?.message}
                </AlertDescription>
              </Alert>
            )}
            <Controller
              name="makerType"
              control={form.control}
              render={({ field, fieldState }) => (
                <ul className="grid grid-cols-2 gap-2 w-full">
                  {Object.entries(makers).map(([key, value]) => (
                    <li
                      key={key}
                      className={cn(
                        "flex items-center gap-2 p-2 rounded-md border  cursor-pointer",
                        field.value === key
                          ? "border-primary ring-1 ring-primary"
                          : "hover:border-neutral-300",
                      )}
                      role="button"
                      onClick={() => field.onChange(key)}
                    >
                      <img
                        src={value.url}
                        alt={value.name}
                        className="size-10"
                      />
                      {value.name}
                    </li>
                  ))}
                  {fieldState.invalid && (
                    <FieldError>{fieldState.error?.message}</FieldError>
                  )}
                </ul>
              )}
            />

            <Controller
              name="name"
              control={form.control}
              render={props => (
                <TextField
                  label="Tên"
                  helperText="Tên của điểm đánh dấu"
                  {...props}
                />
              )}
            />
            <Controller
              name="note"
              control={form.control}
              render={props => (
                <TextField label="Ghi chú" placeholder="Tùy chọn" {...props} />
              )}
            />
            <div className="flex gap-2 mt-6!">
              {isEditMode && (
                <Button
                  variant="destructive"
                  onClick={() =>
                    deleteMarker.mutate({
                      id: args?.mode === "edit" ? args.markerId : "",
                    })
                  }
                  disabled={deleteMarker.isPending}
                >
                  <Trash className="size-4" />
                  Xóa điểm đánh dấu
                </Button>
              )}
              <Button type="submit" disabled={isLoading}>
                {isLoading
                  ? isEditMode
                    ? "Đang cập nhật..."
                    : "Đang tạo..."
                  : isEditMode
                    ? "Cập nhật"
                    : "Tạo mới"}
              </Button>
            </div>
          </form>
        </SheetPanel>
      </SheetPopup>
    </Sheet>
  );
};

MarkerModal.open = (args: Args) => {
  return new Promise(resolve => {
    events.emit("open", args);
    events.on("close", data => {
      resolve(data);
    });
  });
};
