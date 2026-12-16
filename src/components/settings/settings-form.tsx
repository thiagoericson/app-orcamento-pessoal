"use client";

import { useState, useTransition } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Loader2, LogOut } from "lucide-react";
import { signOutAction } from "@/actions/auth";
import { updateProfileAction } from "@/actions/profile";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { ThemePreference } from "@/types/database";

interface SettingsFormProps {
  initialName: string;
  email: string;
  initialTheme: ThemePreference;
}

export function SettingsForm({
  initialName,
  email,
  initialTheme,
}: SettingsFormProps) {
  const { setTheme } = useTheme();
  const [fullName, setFullName] = useState(initialName);
  const [themePreference, setThemePreference] =
    useState<ThemePreference>(initialTheme);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await updateProfileAction({
        fullName,
        themePreference,
      });

      if (result.error) {
        toast.error(result.error);
        return;
      }

      setTheme(themePreference);
      toast.success(result.success ?? "Configurações salvas.");
    });
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Configurações</h1>
        <p className="text-sm text-muted-foreground">
          Gerencie seu perfil e preferências de aparência.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Perfil e Aparência</CardTitle>
          <CardDescription>
            Atualize seu nome de exibição e o tema padrão do aplicativo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="settings-email">E-mail</Label>
              <Input id="settings-email" value={email} disabled />
            </div>

            <div className="space-y-2">
              <Label htmlFor="settings-name">Nome completo</Label>
              <Input
                id="settings-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="settings-theme">Tema</Label>
              <Select
                id="settings-theme"
                value={themePreference}
                onChange={(e) => {
                  const nextTheme = e.target.value as ThemePreference;
                  setThemePreference(nextTheme);
                  setTheme(nextTheme);
                }}
              >
                <option value="system">Automático (Sistema)</option>
                <option value="light">Claro</option>
                <option value="dark">Escuro</option>
              </Select>
            </div>

            <div className="pt-2">
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Salvar alterações
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sessão</CardTitle>
          <CardDescription>
            Encerre sua sessão atual neste dispositivo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={signOutAction}>
            <Button type="submit" variant="destructive">
              <LogOut className="h-4 w-4" />
              Sair da conta
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
