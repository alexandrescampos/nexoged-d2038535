import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/hooks/useAuth";
import { useSystemSettings } from "@/hooks/useSystemSettings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, FileText, ArrowLeft, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TermsDialog } from "@/components/TermsDialog";
import { getRecoveryDestination, hasRecoveryCredentials } from "@/utils/auth-recovery";

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
});

type LoginForm = z.infer<typeof loginSchema>;

const forgotSchema = z.object({
  email: z.string().trim().email("Email inválido"),
});

type ForgotForm = z.infer<typeof forgotSchema>;

export default function Auth() {
  const [isLoading, setIsLoading] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showTermsDialog, setShowTermsDialog] = useState(false);
  const [showPrivacyDialog, setShowPrivacyDialog] = useState(false);
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);
  const { signIn, user, roles, profile, isLoading: authLoading } = useAuth();
  const { data: systemSettings, isLoading: settingsLoading } = useSystemSettings();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Alguns links podem retornar à raiz ou ao login quando nenhum destino foi
  // informado no envio. Encaminha o token sem descartá-lo nesses casos.
  useEffect(() => {
    const { search, hash } = window.location;
    if (!hasRecoveryCredentials(search, hash)) return;

    navigate(getRecoveryDestination(search, hash), { replace: true });
  }, [navigate]);
  
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errorParam = params.get("error");
    
    if (errorParam === "account_disabled") {
      toast({
        variant: "destructive",
        title: "Conta inativa",
        description: "Sua conta de usuário está inativa. Entre em contato com o administrador.",
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (errorParam === "no_roles") {
      toast({
        variant: "destructive",
        title: "Acesso negado",
        description: "Seu usuário não possui permissões atribuídas. Entre em contato com o administrador.",
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [toast]);

  const systemLogo = systemSettings?.system_logo;

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const forgotForm = useForm<ForgotForm>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  const openForgot = () => {
    forgotForm.reset({ email: loginForm.getValues("email") });
    setResetSentTo(null);
    setMode("forgot");
  };

  const backToLogin = () => {
    setResetSentTo(null);
    setMode("login");
  };

  // Mensagem sempre neutra: não revela se o e-mail está cadastrado.
  const onForgot = async (data: ForgotForm) => {
    setIsSendingReset(true);
    const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setIsSendingReset(false);

    if (error && (error.status === 429 || /rate limit/i.test(error.message))) {
      toast({
        variant: "destructive",
        title: "Muitas solicitações",
        description: "Aguarde alguns minutos antes de pedir um novo link.",
      });
      return;
    }
    if (error) console.error("resetPasswordForEmail:", error.status);
    setResetSentTo(data.email);
  };

  // Redirect based on role after login
  useEffect(() => {
    if (!authLoading && user && roles.length > 0 && profile !== null) {
      setIsTransitioning(true);

      const timer = setTimeout(() => {
        if (profile?.must_reset_password) {
          navigate("/reset-password");
          return;
        }

        // Preserva o destino solicitado (ex.: tela de consentimento OAuth).
        const nextParam = new URLSearchParams(window.location.search).get("next");
        if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
          navigate(nextParam, { replace: true });
          return;
        }

        if (roles.includes("super_admin")) {
          navigate("/super-admin");
        } else if (roles.includes("org_admin") || roles.includes("user")) {
          navigate("/dashboard");
        } else {
          navigate("/");
        }
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [user, roles, profile, authLoading, navigate]);


  const onLogin = async (data: LoginForm) => {
    setIsLoading(true);
    const { error } = await signIn(data.email, data.password);

    if (error) {
      setIsLoading(false);
      let errorMessage = "Email ou senha incorretos";
      
      if (error.message.includes("Invalid login credentials")) {
        errorMessage = "Email ou senha incorretos";
      } else if (error.message.includes("locked")) {
        errorMessage = "Conta bloqueada por múltiplas tentativas. Tente novamente em alguns minutos.";
      } else {
        errorMessage = error.message;
      }

      toast({
        variant: "destructive",
        title: "Erro ao entrar",
        description: errorMessage,
      });
    }
  };

  if (authLoading || settingsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isTransitioning || (user && isLoading)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse">Carregando seu ambiente...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md animate-fade-in">
        {/* Logo/Brand */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6 w-full px-4">
            {systemLogo ? (
              <img src={systemLogo} alt="Logo do Sistema" className="w-full max-h-[160px] md:max-h-[240px] object-contain" />
            ) : (
              <div className="h-32 w-32 md:h-48 md:w-48 rounded-2xl bg-primary/10 flex items-center justify-center">
                <FileText className="h-16 w-16 md:h-24 md:w-24 text-primary" />
              </div>
            )}
          </div>
          <p className="text-muted-foreground font-medium uppercase tracking-widest text-sm">Nexo GED</p>
        </div>

        <Card className="border-border shadow-lg">
          {mode === "login" ? (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl text-center">Acesse sua conta</CardTitle>
                <CardDescription className="text-center">Nexo GED - Gestão Inteligente</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                    <FormField
                      control={loginForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input placeholder="seu@email.com" type="email" autoComplete="username" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={loginForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center justify-between">
                            <FormLabel>Senha</FormLabel>
                            <button
                              type="button"
                              onClick={openForgot}
                              className="text-sm text-primary hover:underline"
                            >
                              Esqueci minha senha
                            </button>
                          </div>
                          <FormControl>
                            <Input placeholder="••••••••" type="password" autoComplete="current-password" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Autenticando...
                        </>
                      ) : (
                        "Acessar Nexo GED"
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl text-center">Recuperar senha</CardTitle>
                <CardDescription className="text-center">
                  Informe seu e-mail para receber um link de redefinição.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {resetSentTo ? (
                  <div className="flex flex-col items-center gap-3 text-center" role="status">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                      <MailCheck className="h-6 w-6 text-primary" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Se <span className="font-medium text-foreground break-all">{resetSentTo}</span> estiver
                      cadastrado, você receberá em instantes um e-mail com o link para criar uma nova senha.
                      Verifique também a caixa de spam.
                    </p>
                  </div>
                ) : (
                  <Form {...forgotForm}>
                    <form onSubmit={forgotForm.handleSubmit(onForgot)} className="space-y-4">
                      <FormField
                        control={forgotForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input placeholder="seu@email.com" type="email" autoComplete="email" autoFocus {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" className="w-full" disabled={isSendingReset}>
                        {isSendingReset ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Enviando...
                          </>
                        ) : (
                          "Enviar link de redefinição"
                        )}
                      </Button>
                    </form>
                  </Form>
                )}
                <Button type="button" variant="ghost" className="w-full" onClick={backToLogin}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Voltar para o login
                </Button>
              </CardContent>
            </>
          )}
        </Card>

        <div className="text-center mt-6 space-y-2">
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <button onClick={() => setShowTermsDialog(true)} className="hover:text-foreground underline">
              Termos de Uso
            </button>
            <span>|</span>
            <button onClick={() => setShowPrivacyDialog(true)} className="hover:text-foreground underline">
              Política de Privacidade
            </button>
          </div>
          <p className="text-sm text-muted-foreground">© 2026 Nexo GED. Todos os direitos reservados.</p>
        </div>
      </div>

      <TermsDialog type="terms" open={showTermsDialog} onOpenChange={setShowTermsDialog} />
      <TermsDialog type="privacy" open={showPrivacyDialog} onOpenChange={setShowPrivacyDialog} />
    </div>
  );
}
