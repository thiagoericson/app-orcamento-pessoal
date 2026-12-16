import {
  Briefcase,
  Building2,
  Car,
  CreditCard,
  Gamepad2,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  PiggyBank,
  PlusCircle,
  Repeat,
  ShoppingBag,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export const ICON_MAP: Record<string, LucideIcon> = {
  wallet: Wallet,
  landmark: Landmark,
  "piggy-bank": PiggyBank,
  "credit-card": CreditCard,
  "building-2": Building2,
  briefcase: Briefcase,
  laptop: Laptop,
  "trending-up": TrendingUp,
  "plus-circle": PlusCircle,
  home: Home,
  utensils: Utensils,
  car: Car,
  "heart-pulse": HeartPulse,
  "gamepad-2": Gamepad2,
  "graduation-cap": GraduationCap,
  repeat: Repeat,
  "shopping-bag": ShoppingBag,
  tag: Tag,
};

export const ICON_OPTIONS = [
  { value: "wallet", label: "Carteira" },
  { value: "landmark", label: "Banco" },
  { value: "piggy-bank", label: "Poupança" },
  { value: "credit-card", label: "Cartão" },
  { value: "briefcase", label: "Trabalho" },
  { value: "laptop", label: "Freelance" },
  { value: "trending-up", label: "Investimentos" },
  { value: "home", label: "Moradia" },
  { value: "utensils", label: "Alimentação" },
  { value: "car", label: "Transporte" },
  { value: "heart-pulse", label: "Saúde" },
  { value: "gamepad-2", label: "Lazer" },
  { value: "graduation-cap", label: "Educação" },
  { value: "repeat", label: "Assinaturas" },
  { value: "shopping-bag", label: "Compras" },
  { value: "tag", label: "Geral" },
] as const;

export const COLOR_OPTIONS = [
  "#0f766e",
  "#16a34a",
  "#0284c7",
  "#2563eb",
  "#4f46e5",
  "#7c3aed",
  "#db2777",
  "#dc2626",
  "#ea580c",
  "#ca8a04",
  "#0891b2",
  "#64748b",
] as const;

export const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  checking: "Conta Corrente",
  wallet: "Carteira",
  savings: "Poupança",
  credit_card: "Cartão de Crédito",
  other: "Outros",
};

export function DynamicIcon({
  name,
  className,
}: {
  name?: string | null;
  className?: string;
}) {
  const IconComponent = (name && ICON_MAP[name]) || Tag;
  return <IconComponent className={className} />;
}
