import { PropsWithChildren, useEffect } from "react";
import { parseAsString, useQueryState } from "nuqs";
import { provinceOptions } from "./data";
import { useMapContext } from "./map/map.context";
import {
  Select,
  SelectContent,
  SelectValue,
  SelectTrigger,
  SelectItem,
} from "@/components/ui/select";
import { useSocket } from "@/context/socket.context";
import { Button } from "@/components/ui/button";
import { MessageCircleIcon, MoreVerticalIcon, PhoneIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { paths } from "@/paths";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/menu";

export const Header: React.FC<PropsWithChildren<{}>> = props => {
  const [location, setLocation] = useQueryState(
    "location",
    parseAsString.withDefault(provinceOptions[0].label),
  );
  const { flyToLocation, map } = useMapContext();
  useEffect(() => {
    if (location && map) {
      const latlng = provinceOptions.find(l => l.label === location)?.latlng;
      if (latlng) {
        flyToLocation({ lat: latlng[0], lng: latlng[1] }, 10, 0);
      }
    }
  }, [location, map]);

  return (
    <div className="flex items-center gap-2 w-full">
      <img src="/icon.svg" alt="" className="h-6" />
      <div className="font-bold text-lg italic">SOSNOW</div>
      <div className="ml-2">
        <Select
          value={location ?? undefined}
          onValueChange={value =>
            setLocation(value as (typeof provinceOptions)[number]["label"])
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Chọn tỉnh thành" />
          </SelectTrigger>
          <SelectContent>
            {provinceOptions.map(location => (
              <SelectItem key={location.label} value={location.label}>
                {location.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <ConnectionStatus />
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button className="" variant="outline" size="icon">
              <MoreVerticalIcon className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => openInNewTab(paths.call())}>
              <PhoneIcon className="w-4 h-4" />
              Gọi điện
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openInNewTab(paths.chat())}>
              <MessageCircleIcon className="w-4 h-4" />
              Nhắn tin
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

const openInNewTab = (path: string) => {
  window.open(path, "_blank");
};

const ConnectionStatus: React.FC<PropsWithChildren<{}>> = props => {
  const { loading, isConnected } = useSocket();

  if (loading)
    return (
      <div className="ml-4 text-orange-600 rounded-full px-2 text-xs flex gap-1 items-center">
        <div className="size-2 animate-pulse rounded-full bg-orange-600"></div>
        Đang kết nối...
      </div>
    );

  if (isConnected)
    return (
      <div className="ml-4 text-green-600 rounded-full px-2 text-xs flex gap-1 items-center">
        <div className="size-2 animate-pulse rounded-full bg-green-600"></div>
        Đã kết nối
      </div>
    );

  return (
    <div className="ml-4 text-red-600 rounded-full px-2 text-xs flex gap-1 items-center">
      <div className="size-2 animate-pulse rounded-full bg-red-600"></div>
      Mất kết nối
    </div>
  );
};
