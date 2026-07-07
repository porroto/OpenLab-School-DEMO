import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Sparkles, ArrowLeft, LogOut } from "lucide-react";
import RoleSwitcher from "@/components/RoleSwitcher";
import TeacherView from "@/components/TeacherView";
import StudentView from "@/components/StudentView";
import AdminView from "@/components/AdminView";
import FamilyView from "@/components/FamilyView";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [role, setRole] = useState(user?.role || "teacher");
  const [activeStudentId, setActiveStudentId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (user?.role) setRole(user.role);
  }, [user]);

  // When a badge is issued, both views should refresh
  const onBadgeIssued = (badge) => {
    setRefreshKey((k) => k + 1);
    setActiveStudentId(badge.student_id);
    setTimeout(() => setRole("student"), 800);
  };

  useEffect(() => {
    document.title = "OpenLab · Dashboard";
  }, []);

  return (
    <div data-testid="dashboard-page" className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 h-16 gap-4 flex-wrap">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              data-testid="dashboard-brand"
              className="flex items-center gap-2"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 text-white">
                <Sparkles className="w-4 h-4" />
              </span>
              <span className="font-display font-bold text-lg tracking-tight text-slate-900">
                OpenLab
              </span>
              <span className="hidden sm:inline text-xs text-slate-500 ml-1">
                Dashboard
              </span>
            </Link>
            <Link
              to="/"
              data-testid="dashboard-back-home"
              className="hidden md:inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" /> Back to site
            </Link>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <RoleSwitcher role={role} setRole={setRole} />
            {user && (
              <div
                data-testid="user-chip"
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white pl-1 pr-3 py-1"
              >
                {user.picture ? (
                  <img src={user.picture} alt="" className="w-6 h-6 rounded-full" />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs flex items-center justify-center font-bold">
                    {(user.name || user.email)[0].toUpperCase()}
                  </span>
                )}
                <span className="text-sm text-slate-800 max-w-[140px] truncate">
                  {user.name || user.email}
                </span>
                <Button
                  data-testid="logout-btn"
                  size="sm"
                  variant="ghost"
                  onClick={logout}
                  className="h-7 px-2"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        {role === "teacher" && (
          <TeacherView
            key={`t-${refreshKey}`}
            onBadgeIssued={onBadgeIssued}
          />
        )}
        {role === "student" && (
          <StudentView
            key={`s-${refreshKey}`}
            initialStudentId={activeStudentId}
          />
        )}
        {role === "admin" && <AdminView key={`a-${refreshKey}`} />}
        {role === "family" && <FamilyView key={`f-${refreshKey}`} />}
      </main>
    </div>
  );
}
