import { Home, Compass, PlusCircle, User, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate, useLocation } from "react-router-dom";

const NAV_ITEMS = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Compass, label: "Explore", path: "/" },
  { icon: PlusCircle, label: "Create", path: "/editor", highlight: true },
  { icon: Video, label: "My Videos", path: "/jobs" },
  { icon: User, label: "Profile", path: "/profile" },
];

export const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden">
      <div className="bg-card/80 backdrop-blur-xl border-t border-border/50">
        <div className="flex items-center justify-around px-4 py-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.label}
                onClick={() => navigate(item.path)}
                className={cn(
                  "flex flex-col items-center gap-1 py-2 px-3 rounded-lg transition-all duration-300",
                  isActive && "text-primary",
                  !isActive && "text-muted-foreground hover:text-foreground",
                  item.highlight && "relative"
                )}
              >
                {item.highlight && (
                  <div className="absolute -top-1 -right-1 w-2 h-2 bg-primary rounded-full animate-pulse" />
                )}
                <Icon className={cn(
                  "w-6 h-6 transition-transform",
                  isActive && "scale-110",
                  item.highlight && "text-primary"
                )} />
                <span className="text-xs font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
