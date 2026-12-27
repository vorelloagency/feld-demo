import type { ReactNode } from "react";
import { WidthMark } from "@/components/media/WidthMark";
import s from "./scale-row.module.css";

interface FigureProps {
  widthCm?: number;
  children: ReactNode;
}

/** Un monitor y, debajo, la cota con su ancho. */
export function Figure({ widthCm, children }: FigureProps) {
  return (
    <div className={s.figure}>
      {children}
      {widthCm !== undefined && <WidthMark widthCm={widthCm} />}
    </div>
  );
}
