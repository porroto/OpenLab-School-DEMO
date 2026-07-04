import React from "react";
import { GraduationCap, User, Shield, Home } from "lucide-react";
import { cn } from "@/lib/utils";

const ROLES = [
  { key: "teacher", label: "Teacher", Icon: GraduationCap, enabled: true },
  { key: "student", label: "Student", Icon: User, enabled: true },
  { key: "admin", label: "Admin", Icon: Shield, enabled: false },
  { key: "family", label: "Family", Icon: Home, enabled: false },
];

export const RoleSwitcher = ({ role, setRole }) => {
  return (
    <div
      data-testid="role-switcher"
      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-sm"
    >
      {ROLES.map(({ key, label, Icon, enabled }) => {
        const active = role === key;
        return (
          <button
            key={key}
            data-testid={`role-btn-${key}`}
            disabled={!enabled}
            onClick={() => enabled && setRole(key)}
            className={cn(
              "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium transition-all",
              active
                ? "bg-slate-900 text-white shadow"
                : enabled
                ? "text-slate-600 hover:text-slate-900"
                : "text-slate-300 cursor-not-allowed"
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
            {!enabled && (
              <span className="ml-1 text-[9px] tracking-widest uppercase text-slate-400">
                Soon
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default RoleSwitcher;
