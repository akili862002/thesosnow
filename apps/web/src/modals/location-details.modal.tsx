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
  Clock,
  AlertCircle,
  AlertTriangle,
  Info,
  Users,
  Copy,
  Check,
} from "lucide-react";
import { api } from "@/trpc/react";
import { capitalize } from "@/lib/text";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const events = new EventEmitter();

export type Args = {
  locationId: string;
};

const emergencyConfig = {
  critical: {
    label: "Critical",
    icon: AlertCircle,
    badge: "destructive" as const,
    accent: "border-red-200 bg-red-50",
    text: "text-red-700",
  },
  high: {
    label: "High",
    icon: AlertTriangle,
    badge: "warning" as const,
    accent: "border-amber-200 bg-amber-50",
    text: "text-amber-700",
  },
  medium: {
    label: "Medium",
    icon: Info,
    badge: "info" as const,
    accent: "border-blue-200 bg-blue-50",
    text: "text-blue-700",
  },
} as const;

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

  const emergency = location?.emergencyLevel
    ? emergencyConfig[location.emergencyLevel]
    : null;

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
        <SheetPanel className="space-y-4">
          {locationQuery.isLoading ? (
            <div className="flex justify-center py-12 text-sm text-muted-foreground">
              Loading...
            </div>
          ) : !location ? (
            <div className="flex justify-center py-12 text-sm text-muted-foreground">
              Location not found.
            </div>
          ) : (
            <>
              {/* Emergency level + header */}
              {emergency && (
                <div className={`rounded-lg border p-3 ${emergency.accent}`}>
                  <div className="flex items-center gap-2">
                    <emergency.icon className={`size-4 ${emergency.text}`} />
                    <Badge variant={emergency.badge} size="sm">
                      {emergency.label}
                    </Badge>
                  </div>
                  {location.summary && (
                    <p
                      className={`mt-1.5 text-sm font-medium ${emergency.text}`}
                    >
                      {location.summary}
                    </p>
                  )}
                </div>
              )}

              {/* Location info */}
              <div className="space-y-2.5">
                {location.address && (
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="size-4 mt-0.5 shrink-0 text-slate-400" />
                    <span className="text-slate-700">{location.address}</span>
                  </div>
                )}
                <CoordinateRow lat={location.lat} lng={location.lng} />
                {location.note && (
                  <div className="flex items-start gap-2 text-sm">
                    <MessageSquare className="size-4 mt-0.5 shrink-0 text-slate-400" />
                    <span className="text-slate-600 whitespace-pre-wrap">
                      {location.note}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Clock className="size-3.5" />
                  Created{" "}
                  {new Date(location.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>

              <Separator />

              {/* Victims section */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Users className="size-4 text-slate-500" />
                  <h3 className="text-sm font-semibold text-slate-700">
                    Victims ({victims.length})
                  </h3>
                </div>

                {victims.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    No victims recorded for this location.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {victims.map((victim, index) => (
                      <VictimCard
                        key={victim.id}
                        victim={victim}
                        index={index}
                      />
                    ))}
                  </div>
                )}
              </div>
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

const CoordinateRow: React.FC<{ lat: number; lng: number }> = ({
  lat,
  lng,
}) => {
  const [copied, setCopied] = useState(false);
  const coords = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(coords);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex items-center gap-2 text-sm">
      <MapPin className="size-4 shrink-0 text-slate-400" />
      <span className="font-mono text-xs text-slate-500">{coords}</span>
      <button
        type="button"
        onClick={handleCopy}
        className="text-slate-400 hover:text-slate-600 transition-colors"
      >
        {copied ? (
          <Check className="size-3.5 text-green-500" />
        ) : (
          <Copy className="size-3.5" />
        )}
      </button>
    </div>
  );
};

type VictimData = {
  id: string;
  fullname: string;
  phone?: string | null;
  phone2?: string | null;
  email?: string | null;
  age?: number | null;
  gender?: string | null;
  addressText?: string | null;
  facebookURL?: string | null;
  note?: string | null;
  tags?: string[];
};

const VictimCard: React.FC<{ victim: VictimData; index: number }> = ({
  victim,
  index,
}) => {
  return (
    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
      {/* Card header */}
      <div className="flex items-center gap-2.5 px-3 py-2.5 bg-slate-50 border-b border-slate-100">
        <div className="flex items-center justify-center size-6 rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
          {index + 1}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-800 truncate">
            {victim.fullname}
          </p>
        </div>
        {victim.gender && (
          <Badge variant="outline" size="sm">
            {capitalize(victim.gender)}
          </Badge>
        )}
        {victim.age && (
          <Badge variant="outline" size="sm">
            {victim.age} yrs
          </Badge>
        )}
      </div>

      {/* Card body - only show fields with values */}
      <div className="px-3 py-2 space-y-0.5">
        {victim.tags && victim.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 py-1.5">
            {victim.tags.map(tag => (
              <Badge key={tag} variant="secondary" size="sm">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        {victim.phone && (
          <DetailRow icon={<Phone />} label="Phone" value={victim.phone} />
        )}
        {victim.phone2 && (
          <DetailRow icon={<Phone />} label="Phone 2" value={victim.phone2} />
        )}
        {victim.email && (
          <DetailRow icon={<Mail />} label="Email" value={victim.email} />
        )}
        {victim.addressText && (
          <DetailRow
            icon={<MapPin />}
            label="Address"
            value={victim.addressText}
          />
        )}
        {victim.facebookURL && (
          <DetailRow
            icon={<ExternalLink />}
            label="Facebook"
            value={victim.facebookURL}
            href={victim.facebookURL}
          />
        )}
        {victim.note && (
          <DetailRow
            icon={<MessageSquare />}
            label="Note"
            value={victim.note}
          />
        )}

        {/* Show a fallback if no contact info at all */}
        {!victim.phone &&
          !victim.phone2 &&
          !victim.email &&
          !victim.addressText &&
          !victim.facebookURL &&
          !victim.note && (
            <p className="text-xs text-muted-foreground italic py-2">
              No additional details provided.
            </p>
          )}
      </div>
    </div>
  );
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
      className="text-blue-600 hover:underline inline-flex items-center gap-1 break-all"
    >
      {value}
      <ExternalLink className="size-3 shrink-0" />
    </a>
  ) : (
    <span className="text-slate-700">{value}</span>
  );

  return (
    <div className="flex items-start gap-2.5 py-1.5">
      <span className="text-slate-400 mt-0.5 [&>svg]:size-3.5 shrink-0">
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider leading-none mb-0.5">
          {label}
        </p>
        <p className="text-sm wrap-break-word">{content}</p>
      </div>
    </div>
  );
};
