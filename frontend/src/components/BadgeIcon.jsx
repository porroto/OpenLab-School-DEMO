import React from "react";
import {
  Wallet, Beaker, ShieldCheck, Users, GraduationCap, Code2, Award, FolderHeart,
} from "lucide-react";

const MAP = {
  Wallet, Beaker, ShieldCheck, Users, GraduationCap, Code2, Award, FolderHeart,
};

export const BadgeIcon = ({ name, className = "w-6 h-6", strokeWidth = 2 }) => {
  const Icon = MAP[name] || Award;
  return <Icon className={className} strokeWidth={strokeWidth} />;
};

export default BadgeIcon;
