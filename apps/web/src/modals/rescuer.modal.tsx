import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetPanel,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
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
import { RescuerAvatar } from "@/components/rescuer-avatar";
import { uploadAvatar } from "@/lib/cloudinary";
import { Camera, Check, Loader2, X } from "lucide-react";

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
  { label: "Y tá / Cứu thương", value: "medic" },
  { label: "Thợ lặn", value: "diver" },
  { label: "Lính cứu hỏa", value: "firefighter" },
  { label: "Cứu hộ núi", value: "mountain_rescue" },
  { label: "Hậu cần", value: "logistics" },
  { label: "Điều phối viên", value: "coordinator" },
] as const;

const statusOptions = [
  { label: "Sẵn sàng", value: "available" },
  { label: "Đang làm nhiệm vụ", value: "on_mission" },
  { label: "Nghỉ phép", value: "off_duty" },
  { label: "Bị thương", value: "injured" },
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

  // avatar upload state (edit only)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const utils = api.useUtils();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: emptyDefaults,
  });

  const createMutation = api.rescuer.create.useMutation({
    onSuccess: () => {
      toastManager.add({ title: "Đã thêm cứu hộ viên", type: "success" });
      utils.rescuer.findMany.invalidate();
      setOpen(false);
    },
  });

  const updateMutation = api.rescuer.update.useMutation({
    onSuccess: () => {
      toastManager.add({ title: "Đã cập nhật cứu hộ viên", type: "success" });
      utils.rescuer.findMany.invalidate();
      setOpen(false);
    },
  });

  const avatarUpdateMutation = api.rescuer.update.useMutation({
    onSuccess: () => {
      utils.rescuer.findMany.invalidate();
      toastManager.add({ title: "Đã cập nhật ảnh đại diện", type: "success" });
    },
  });

  const clearAvatarState = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPendingFile(null);
  };

  useEffect(() => {
    const onOpen = (openArgs?: OpenArgs) => {
      setOpen(true);
      setArgs(openArgs || null);
      clearAvatarState();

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
    if (!isOpen) {
      setArgs(null);
      clearAvatarState();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toastManager.add({ title: "Vui lòng chọn file hình ảnh", type: "error" });
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setPendingFile(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const confirmAvatarUpload = async () => {
    if (!pendingFile || !args?.rescuer?.id) return;
    setAvatarUploading(true);
    try {
      const url = await uploadAvatar(pendingFile);
      await avatarUpdateMutation.mutateAsync({ id: args.rescuer.id, data: { avatarUrl: url } });
      // update local args so avatar stays correct if sheet stays open
      setArgs(prev => prev?.rescuer
        ? { ...prev, rescuer: { ...prev.rescuer, avatarUrl: url } }
        : prev
      );
      clearAvatarState();
    } catch (err: any) {
      toastManager.add({
        title: "Tải lên thất bại",
        description: err?.message ?? "Lỗi không xác định",
        type: "error",
      });
    } finally {
      setAvatarUploading(false);
    }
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
          <SheetTitle>{isEdit ? "Chỉnh sửa cứu hộ viên" : "Thêm cứu hộ viên"}</SheetTitle>
          <SheetDescription>
            {isEdit ? "Cập nhật thông tin cứu hộ viên." : "Nhập thông tin cứu hộ viên mới."}
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={form.handleSubmit(handleSubmit)}>
          <SheetPanel className="space-y-4">
            {(createMutation.isError || updateMutation.isError) && (
              <Alert variant="destructive">
                <AlertTitle>Đã xảy ra lỗi</AlertTitle>
                <AlertDescription>
                  {(createMutation.error ?? updateMutation.error)?.message}
                </AlertDescription>
              </Alert>
            )}

            {/* ── Avatar upload (edit only) ── */}
            {isEdit && args?.rescuer && (
              <div className="flex items-center gap-4 p-4 rounded-xl border bg-muted/30">
                {/* Avatar / preview */}
                <div className="relative shrink-0">
                  {previewUrl ? (
                    <div className="size-16 rounded-full overflow-hidden ring-2 ring-white shadow">
                      <img src={previewUrl} alt="preview" className="size-full object-cover" />
                    </div>
                  ) : (
                    <RescuerAvatar
                      id={args.rescuer.id}
                      name={args.rescuer.fullName}
                      avatarUrl={args.rescuer.avatarUrl}
                      size="lg"
                    />
                  )}
                </div>

                {/* Right side */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-none mb-0.5">Ảnh đại diện</p>
                  <p className="text-xs text-muted-foreground mb-2.5">
                    JPG, PNG hoặc GIF · Khuyến nghị 400×400px
                  </p>

                  {previewUrl ? (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={confirmAvatarUpload}
                        disabled={avatarUploading}
                        className="h-7 text-xs gap-1.5"
                      >
                        {avatarUploading
                          ? <Loader2 className="size-3 animate-spin" />
                          : <Check className="size-3" />}
                        {avatarUploading ? "Đang tải lên…" : "Lưu"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={clearAvatarState}
                        disabled={avatarUploading}
                        className="h-7 text-xs gap-1.5 text-muted-foreground"
                      >
                        <X className="size-3" />
                        Hủy
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-7 text-xs gap-1.5"
                    >
                      <Camera className="size-3" />
                      Đổi ảnh
                    </Button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>
            )}

            <Controller
              name="fullName"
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
                  <TextField label="Số điện thoại" placeholder="VD: 0901234567" required {...props} />
                )}
              />
              <Controller
                name="secondaryPhone"
                control={form.control}
                render={props => (
                  <TextField label="Số điện thoại phụ" placeholder="VD: 0901234568" {...props} />
                )}
              />
            </div>
            <Controller
              name="email"
              control={form.control}
              render={props => (
                <TextField label="Email" placeholder="VD: example@example.com" {...props} />
              )}
            />
            <Controller
              name="address"
              control={form.control}
              render={props => (
                <TextField label="Địa chỉ" placeholder="VD: 123 Nguyễn Huệ, Q1" {...props} />
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <Controller
                name="role"
                control={form.control}
                render={props => (
                  <SelectField
                    label="Vai trò"
                    placeholder="Chọn vai trò"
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
                    label="Trạng thái"
                    placeholder="Chọn trạng thái"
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
                  label="Khu vực"
                  placeholder="VD: Khu A - Đồng bằng sông Cửu Long"
                  helperText="Khu vực hoạt động được phân công"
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
                  <Textarea placeholder="Ghi chú thêm..." {...field} rows={3} />
                  {fieldState.error?.message && (
                    <p className="text-sm text-destructive">{fieldState.error.message}</p>
                  )}
                </Field>
              )}
            />

            <Button disabled={isPending} type="submit" className="w-full">
              {isEdit ? "Lưu thay đổi" : "Thêm cứu hộ viên"}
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
