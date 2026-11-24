import {
  FileText,
  KeyRound,
  Monitor,
  Package,
  Shirt,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "./data";

export const categoryIcons: Record<Category, LucideIcon> = {
  Электроника: Monitor,
  Документы: FileText,
  Ключи: KeyRound,
  Одежда: Shirt,
  Аксессуары: Wallet,
  Другое: Package,
};
