export type AccountType =
  | "checking"
  | "wallet"
  | "savings"
  | "credit_card"
  | "other";

export type CategoryType = "income" | "expense";

export type TransactionType = "income" | "expense" | "transfer";

export type TransactionStatus = "paid" | "pending";

export type ThemePreference = "light" | "dark" | "system";

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  theme_preference: ThemePreference;
  created_at: string;
  updated_at: string;
}

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  initial_balance_cents: number;
  color: string;
  icon: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface AccountWithBalance extends Account {
  current_balance_cents: number;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount_cents: number;
  date: string; // YYYY-MM-DD
  description: string;
  notes: string | null;
  status: TransactionStatus;
  account_id: string;
  destination_account_id: string | null;
  category_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface TransactionWithRelations extends Transaction {
  account: Pick<Account, "id" | "name" | "type" | "color" | "icon"> | null;
  destination_account: Pick<
    Account,
    "id" | "name" | "type" | "color" | "icon"
  > | null;
  category: Pick<Category, "id" | "name" | "type" | "color" | "icon"> | null;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  year: number;
  month: number;
  limit_cents: number;
  created_at: string;
  updated_at: string;
}

export interface BudgetWithCategory extends Budget {
  category: Pick<Category, "id" | "name" | "type" | "color" | "icon"> | null;
}
