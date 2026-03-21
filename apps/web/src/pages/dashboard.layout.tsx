import { cn } from "@/lib/utils";
import { paths } from "@/paths";
import {
  Map,
  MessagesSquare,
  Shield,
  Users,
  ClipboardList,
  Helicopter,
} from "lucide-react";
import type React from "react";
import { type PropsWithChildren } from "react";
import { Link, useLocation } from "react-router-dom";

type DashboardLayoutProps = PropsWithChildren<{
  children: React.ReactNode;
  header?: React.ReactNode;
}>;

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  header = <DefaultHeader />,
}) => {
  const pathname = useLocation().pathname;

  return (
    <div className="w-screen h-screen bg-[#FDFDFD]">
      <header className="h-header border-b flex items-center px-4">
        {header}
      </header>
      <div className="flex *:h-[calc(100vh-var(--height-header))]">
        <nav className="w-sidebar border-r h-full shrink-0 flex flex-col items-center py-2 gap-4">
          <NavButton
            icon={<Map />}
            title="Bản đồ"
            active={pathname === paths.home()}
            path={paths.home()}
          />
          <NavButton
            icon={<Users />}
            title="Nạn nhân"
            active={pathname.startsWith(paths.victims())}
            path={paths.victims()}
          />
          <NavButton
            icon={<Shield />}
            title="Cứu hộ"
            active={pathname.startsWith(paths.rescuers())}
            path={paths.rescuers()}
          />
          <NavButton
            icon={<Helicopter />}
            title="Ph Tiện"
            active={pathname.startsWith(paths.vehicles())}
            path={paths.vehicles()}
          />
          <NavButton
            icon={<ClipboardList />}
            title="Kế hoạch"
            active={pathname.startsWith(paths.rescuePlans())}
            path={paths.rescuePlans()}
          />
          <NavButton
            icon={<MessagesSquare />}
            title="Cuộc gọi"
            active={pathname.startsWith(paths.conversations())}
            path={paths.conversations()}
          />
        </nav>
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
};

const DefaultHeader: React.FC<PropsWithChildren<{}>> = props => {
  return (
    <>
      <div className="flex items-center gap-2">
        <img src="/icon.svg" alt="" className="h-6" />
        <div className="font-bold text-lg italic">SOSNOW</div>
      </div>
    </>
  );
};

const NavButton: React.FC<
  PropsWithChildren<{
    icon: React.ReactNode;
    title: string;
    active: boolean;
    path: string;
  }>
> = ({ icon, title, active, path }) => {
  return (
    <Link
      to={path}
      type="button"
      className="flex cursor-pointer flex-col duration-150 group items-center"
    >
      <div
        className={cn(
          "[&>svg]:size-5 p-2 duration-150 rounded-lg",
          active ? "bg-neutral-900 text-white" : "group-hover:bg-accent ",
        )}
      >
        {icon}
      </div>
      <div className="text-xs mt-1">{title}</div>
    </Link>
  );
};
