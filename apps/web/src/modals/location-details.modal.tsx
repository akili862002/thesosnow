import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetPanel,
} from "@/components/ui/sheet";
import { useEffect, useState } from "react";
import { EventEmitter } from "events";
import {
  User,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  Calendar,
  MessageSquare,
} from "lucide-react";
import { Location } from "../pages/home/app.context";
import { api } from "@/trpc/react";
import { capitalize } from "@/lib/text";

const events = new EventEmitter();

export type Args = {
  locationId: string;
};

export type VictimDetailLocation = Location & { type: "victim" };

export const LocationDetailModal = () => {
  const [open, setOpen] = useState(false);
  const [args, setArgs] = useState<Args | null>(null);

  useEffect(() => {
    const onOpen = (args: Args) => {
      setArgs(args);
      setOpen(true);
    };
    events.on("open", onOpen);
    events.on("close", () => setOpen(false));
    return () => {
      events.off("open", onOpen);
    };
  }, []);

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) setArgs(null);
  };

  const locationQuery = api.location.findById.useQuery(
    { id: args?.locationId || "" },
    {
      enabled: !!args?.locationId,
    },
  );
  const location = locationQuery.data;
  const victims = location?.victims || [];

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <User className="size-5 text-slate-500" />
            Chi tiết vị trí
          </SheetTitle>
          <SheetDescription>
            Xem thông tin vị trí và các nạn nhân liên quan.
          </SheetDescription>
        </SheetHeader>
        <SheetPanel className="space-y-1">
          <div>
            {location && (
              <div className="py-4">
                <div>
                  {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                </div>
                <div className="mt-2">
                  {capitalize(location.emergencyLevel || "")}
                </div>
              </div>
            )}
          </div>
          {victims?.length > 0 && (
            <>
              {victims.map(victim => (
                <div className="py-1">
                  <DetailRow
                    icon={<User />}
                    label="Họ tên"
                    value={victim.fullname}
                  />
                  <DetailRow
                    icon={<Phone />}
                    label="Điện thoại"
                    value={victim.phone}
                  />
                  <DetailRow
                    icon={<Phone />}
                    label="Điện thoại phụ"
                    value={victim.phone2}
                  />
                  <DetailRow
                    icon={<Mail />}
                    label="Email"
                    value={victim.email}
                  />
                  <DetailRow
                    icon={<Calendar />}
                    label="Tuổi"
                    value={victim.age}
                  />
                  <DetailRow
                    icon={<User />}
                    label="Giới tính"
                    value={victim.gender}
                  />
                  <DetailRow
                    icon={<MapPin />}
                    label="Địa chỉ"
                    value={victim.addressText}
                  />
                  <DetailRow
                    icon={<ExternalLink />}
                    label="Facebook"
                    value={victim.facebookURL}
                    href={victim.facebookURL || undefined}
                  />
                  <DetailRow
                    icon={<MessageSquare />}
                    label="Ghi chú"
                    value={victim.note}
                  />
                </div>
              ))}
            </>
          )}
        </SheetPanel>
      </SheetContent>
    </Sheet>
  );
};

LocationDetailModal.open = (args: Args) => {
  events.emit("open", args);
};

const DetailRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  value?: string | number | null;
  href?: string;
}> = ({ icon, label, value, href }) => {
  const content = href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary hover:underline inline-flex items-center gap-1"
    >
      {value}
      <ExternalLink className="size-3.5" />
    </a>
  ) : (
    <span className="text-slate-800">{value}</span>
  );
  return (
    <div className="flex gap-3 py-2 border-b border-slate-100 last:border-0">
      <span className="text-slate-400 mt-0.5 [&>svg]:size-4">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
          {label}
        </p>
        <p className="text-sm mt-0.5 wrap-break-word">{content}</p>
      </div>
    </div>
  );
};
