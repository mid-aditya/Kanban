"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

export function Tabs({ defaultValue, children, className }: { defaultValue: string; children: React.ReactNode; className?: string }) {
  const [active, setActive] = React.useState(defaultValue);
  return <div className={cn(className)} data-active={active}>{React.Children.map(children, (child: any) => React.cloneElement(child, { active, setActive }))}</div>;
}
export function TabsList({ children, active, setActive }: any) {
  return <div className="flex gap-1 p-1 bg-[#F1F2F4] rounded-full w-fit">{React.Children.map(children, (c: any) => React.cloneElement(c, { active, setActive, isTrigger: true }))}</div>;
}
export function TabsTrigger({ value, children, active, setActive }: any) {
  const isActive = active === value;
  return <button onClick={() => setActive(value)} className={cn("px-3 py-1.5 rounded-full text-xs font-medium transition", isActive ? "bg-[#0A0A0A] text-white" : "text-[#626F86] hover:text-[#0A0A0A]")}>{children}</button>;
}
export function TabsContent({ value, children, active }: any) {
  if (active !== value) return null;
  return <div>{children}</div>;
}
