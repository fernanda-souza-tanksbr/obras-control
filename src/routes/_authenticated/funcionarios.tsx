import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CalendarClock,
  History,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserMinus,
} from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { PageHeader } from "@/components/PageHeader";
import { SupervisorCentroCustoDialog } from "@/components/SupervisorCentroCustoDialog";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { tipoCategoria, useCategorias } from "@/lib/categorias";
import {
  canDeactivateEmployee,
  canEditEmployeeTerminationDate,
  canReactivateEmployee,
} from "@/lib/access-control";
import { useAuth } from "@/hooks/use-auth";
import {
  funcionariosSegurosOptions,
  invalidateFuncionarios,
  obrasMinimasOptions,
} from "@/lib/reference-data";
import { calcularCusto, ENCARGOS_PCT, fmtBRL, useBeneficios, useSegurosVida } from "@/lib/custos";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MARCO_INICIAL_REGIMES, vigenciaInicialOuMudanca } from "@/lib/regimes";
import { SUPERVISOR_CC_VIGENCIAS_ATIVAS, categoriaEhSupervisor } from "@/lib/supervisor-cc";
import {
  alocacoesCurrentKey,
  filtrarFuncionariosCandidatosAlocacao,
  idsCanonicosFuncionarios,
  nomeObraDaAlocacao,
  nomesObrasPorId,
  ultimasAlocacoesPorFuncionario,
} from "@/lib/funcionarios-alocacoes-current";

export const Route = createFileRoute("/_authenticated/funcionarios")({
  component: FuncionariosPage,
});

const PAGE_SIZE = 10;
type StatusFilter = "all" | "ativo" | "inativo" | "excluido";

const funcSchema = z.object({
  nome: z.string().trim().min(3, "Mínimo 3 caracteres").max(120),
  categoria_mo: z.string().min(1, "Categoria obrigatória"),
  salario: z.coerce.number().nonnegative("Salário inválido"),
  data_admissao: z.string(),
  regime: z.enum(["", "local", "alojado"]),
  regime_vigencia_inicio: z.string(),
});
type FuncForm = z.infer<typeof funcSchema>;
type FuncionarioInsert = Database["public"]["Tables"]["funcionarios"]["Insert"];
type FuncionarioUpdate = Database["public"]["Tables"]["funcionarios"]["Update"];
type Funcionario = {
  id: string;
  nome: string;
  categoria_mo: string;
  ativo: boolean;
  created_at: string;
  salario: number | null;
  encargos: number | null;
  data_admissao: string | null;
  data_desligamento: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  visivel_obras_control: boolean | null;
  regime: "local" | "alojado" | null;
  regime_vigencia_inicio: string | null;
};

type Regime = "local" | "alojado";
type RegimeVigencia = Database["public"]["Tables"]["funcionario_regime_vigencias"]["Row"];

const hojeISO = () => new Date().toISOString().slice(0, 10);
const regimeLabel = (regime: Regime | null) =>
  regime === "local" ? "Local" : regime === "alojado" ? "Alojado" : "Não informado";

function Row({ label, value, bold }: { label: string; value: number; bold?: boolean }) {
  return (
    <div
      className={`flex items-center justify-between ${bold ? "font-semibold text-foreground" : "text-muted-foreground"}`}
    >
      <span>{label}</span>
      <span className={bold ? "text-foreground" : "text-foreground"}>{fmtBRL(value)}</span>
    </div>
  );
}

function databaseError(error: unknown) {
  if (typeof error !== "object" || error === null) return { message: "", code: "" };
  const candidate = error as { message?: unknown; code?: unknown };
  return {
    message: typeof candidate.message === "string" ? candidate.message : "",
    code: typeof candidate.code === "string" ? candidate.code : "",
  };
}

function FuncionariosPage() {
  const qc = useQueryClient();
  const { isManagerOrAbove, role, user } = useAuth();
  const canSeeSalario = isManagerOrAbove;
  const [search, setSearch] = useState("");
  const [tipoFilter, setTipoFilter] = useState<"all" | "MOI" | "MOD">("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ativo");
  const [obraFilter, setObraFilter] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Funcionario | null>(null);
  const [deleting, setDeleting] = useState<Funcionario | null>(null);
  const [deactivating, setDeactivating] = useState<Funcionario | null>(null);
  const [terminationDate, setTerminationDate] = useState("");
  const [reactivating, setReactivating] = useState<Funcionario | null>(null);
  const restoring = Boolean(reactivating?.deleted_at);
  const [reactivationReason, setReactivationReason] = useState("");
  const [salarioDirty, setSalarioDirty] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkRegime, setBulkRegime] = useState<Regime>("local");
  const [bulkVigencia, setBulkVigencia] = useState(hojeISO());
  const [historyEmployee, setHistoryEmployee] = useState<Funcionario | null>(null);

  const { data: categorias } = useCategorias();
  const moi = useMemo(() => (categorias ?? []).filter((c) => c.tipo === "MOI"), [categorias]);
  const mod = useMemo(() => (categorias ?? []).filter((c) => c.tipo === "MOD"), [categorias]);

  const {
    data: funcionarios,
    isLoading,
    error: funcionariosError,
  } = useQuery(funcionariosSegurosOptions(user?.id));

  const { data: tabelaSalarios } = useQuery({
    queryKey: ["categoria_salarios"],
    enabled: canSeeSalario,
    queryFn: async () => {
      const { data, error } = await supabase.from("categoria_salarios").select("*");
      if (error) throw error;
      const map = new Map<string, { salario: number; encargos: number }>();
      for (const r of data ?? [])
        map.set(r.categoria, { salario: Number(r.salario), encargos: Number(r.encargos) });
      return map;
    },
  });

  const { data: obrasTodas } = useQuery(obrasMinimasOptions(user?.id));
  const obras = useMemo(
    () => obrasTodas?.filter((obra) => obra.visivel_obras_control !== false),
    [obrasTodas],
  );
  const nomesObras = useMemo(() => nomesObrasPorId(obrasTodas), [obrasTodas]);

  const funcionariosElegiveisAlocacao = useMemo(
    () =>
      (funcionarios ?? []).filter((f) => f.deleted_at === null && f.visivel_obras_control === true),
    [funcionarios],
  );
  const funcionariosCandidatosIds = useMemo(
    () => idsCanonicosFuncionarios(funcionariosElegiveisAlocacao),
    [funcionariosElegiveisAlocacao],
  );

  const funcionariosCandidatos = useMemo(() => {
    if (statusFilter !== "excluido") {
      return filtrarFuncionariosCandidatosAlocacao(
        funcionarios ?? [],
        { status: statusFilter, tipo: tipoFilter, busca: search },
        (categoria) => tipoCategoria(categoria, categorias),
      );
    }

    if (!isManagerOrAbove) return [];
    const termo = search.trim().toLocaleLowerCase("pt-BR");
    return (funcionarios ?? []).filter(
      (f) =>
        f.deleted_at !== null &&
        f.visivel_obras_control === true &&
        (tipoFilter === "all" || tipoCategoria(f.categoria_mo, categorias) === tipoFilter) &&
        f.nome.toLocaleLowerCase("pt-BR").includes(termo),
    );
  }, [funcionarios, statusFilter, tipoFilter, search, categorias, isManagerOrAbove]);

  const { data: currentAlocs } = useQuery({
    queryKey: alocacoesCurrentKey(user?.id ?? "sem-usuario", funcionariosCandidatosIds),
    enabled:
      Boolean(user?.id) && funcionarios !== undefined && funcionariosCandidatosIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("alocacoes")
        .select("funcionario_id, obra_id, data")
        .in("funcionario_id", funcionariosCandidatosIds)
        .order("data", { ascending: false });
      if (error) throw error;
      return ultimasAlocacoesPorFuncionario(data ?? []);
    },
  });

  const filtered = useMemo(() => {
    const porCentroCusto =
      obraFilter === "all"
        ? funcionariosCandidatos
        : funcionariosCandidatos.filter((f) => currentAlocs?.get(f.id)?.obra_id === obraFilter);

    return porCentroCusto;
  }, [funcionariosCandidatos, obraFilter, currentAlocs]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  useEffect(() => {
    if (page >= totalPages) setPage(totalPages - 1);
  }, [page, totalPages]);

  const { data: beneficios } = useBeneficios();
  const { data: segurosVida } = useSegurosVida({ enabled: canSeeSalario });

  const form = useForm<FuncForm>({
    resolver: zodResolver(funcSchema),
    defaultValues: {
      nome: "",
      salario: 0,
      categoria_mo: "",
      data_admissao: "",
      regime: "",
      regime_vigencia_inicio: "",
    },
  });

  const watchedCategoria = form.watch("categoria_mo");
  const watchedSalario = form.watch("salario");
  const watchedRegime = form.watch("regime");
  const exigeDataMudancaRegime = Boolean(
    editing?.regime && watchedRegime && watchedRegime !== editing.regime,
  );
  const selecionados = useMemo(
    () => (funcionarios ?? []).filter((funcionario) => selectedIds.has(funcionario.id)),
    [funcionarios, selectedIds],
  );
  const exigeDataMudancaLote = selecionados.some(
    (funcionario) => funcionario.regime && funcionario.regime !== bulkRegime,
  );
  useEffect(() => {
    if (!open || !watchedCategoria || !tabelaSalarios) return;
    if (editing) return;
    if (salarioDirty) return;
    const padrao = tabelaSalarios.get(watchedCategoria);
    if (padrao && canSeeSalario) {
      form.setValue("salario", padrao.salario);
    }
  }, [watchedCategoria, tabelaSalarios, open, editing, salarioDirty, canSeeSalario, form]);

  const seguroAtual = segurosVida?.get(watchedCategoria) ?? 0;
  const breakdown = useMemo(
    () => calcularCusto(Number(watchedSalario) || 0, beneficios ?? null, seguroAtual),
    [watchedSalario, beneficios, seguroAtual],
  );

  function openCreate() {
    setEditing(null);
    setSalarioDirty(false);
    form.reset({
      nome: "",
      salario: 0,
      categoria_mo: "",
      data_admissao: "",
      regime: "",
      regime_vigencia_inicio: "",
    });
    setOpen(true);
  }

  function openEdit(f: Funcionario) {
    setEditing(f);
    setSalarioDirty(false);
    form.reset({
      nome: f.nome,
      categoria_mo: f.categoria_mo,
      salario: f.salario != null ? Number(f.salario) : 0,
      data_admissao: f.data_admissao ?? "",
      regime: f.regime ?? "",
      regime_vigencia_inicio: "",
    });
    setOpen(true);
  }

  const saveMutation = useMutation({
    mutationFn: async (values: FuncForm) => {
      if (canSeeSalario && values.salario <= 0) {
        throw new Error("Informe um salário válido para a função selecionada.");
      }
      let funcionarioId = editing?.id;
      if (editing) {
        const patch: FuncionarioUpdate = {
          ...(values.nome !== editing.nome ? { nome: values.nome } : {}),
          categoria_mo: values.categoria_mo,
          data_admissao: values.data_admissao || null,
        };
        if (canSeeSalario) {
          patch.salario = values.salario;
          patch.encargos = Number(values.salario) * ENCARGOS_PCT;
        }
        const { error } = await supabase.from("funcionarios").update(patch).eq("id", editing.id);
        if (error) throw error;
      } else {
        const payload: FuncionarioInsert = {
          nome: values.nome,
          categoria_mo: values.categoria_mo,
          data_admissao: values.data_admissao || null,
          ativo: true,
          visivel_obras_control: true,
        };
        if (canSeeSalario) {
          payload.salario = values.salario;
          payload.encargos = Number(values.salario) * ENCARGOS_PCT;
        }
        const { data, error } = await supabase
          .from("funcionarios")
          .insert(payload)
          .select("id")
          .single();
        if (error) throw error;
        funcionarioId = data.id;
      }
      const regimeMudou = Boolean(values.regime && values.regime !== editing?.regime);
      if (regimeMudou && editing?.regime && !values.regime_vigencia_inicio) {
        throw new Error("Informe a data efetiva da mudança de regime.");
      }
      if (values.regime && regimeMudou && funcionarioId) {
        const { error } = await supabase.rpc("definir_regime_funcionarios", {
          p_funcionario_ids: [funcionarioId],
          p_regime: values.regime,
          p_vigencia_inicio: vigenciaInicialOuMudanca(
            editing?.regime ?? null,
            values.regime_vigencia_inicio,
          ),
          p_origem: editing ? "edicao" : "cadastro",
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "Funcionário atualizado" : "Funcionário cadastrado");
      qc.invalidateQueries({ queryKey: ["funcionarios-cadastro"] });
      invalidateFuncionarios(qc);
      setOpen(false);
      setEditing(null);
      form.reset();
    },
    onError: (error: unknown) => {
      const { message, code } = databaseError(error);
      if (message.includes("FUNCIONARIO_DUPLICADO_EXCLUIDO")) {
        toast.error(
          isManagerOrAbove
            ? "Existe um cadastro excluído com este nome. Consulte o filtro Excluídos para revisar a restauração."
            : "Existe um cadastro excluído com este nome. Peça a um gerente ou diretor para revisar o cadastro.",
        );
      } else if (message.includes("FUNCIONARIO_DUPLICADO_CADASTRADO") || code === "23505") {
        toast.error(
          "Já existe um funcionário cadastrado com este nome. Verifique o cadastro antes de adicionar novamente.",
        );
      } else toast.error(message || "Erro ao salvar");
    },
  });

  const bulkRegimeMutation = useMutation({
    mutationFn: async () => {
      if (!selectedIds.size) throw new Error("Selecione ao menos um funcionário.");
      const iniciais = selecionados.filter((funcionario) => !funcionario.regime);
      const alteracoes = selecionados.filter(
        (funcionario) => funcionario.regime && funcionario.regime !== bulkRegime,
      );
      if (alteracoes.length && !bulkVigencia)
        throw new Error("Informe a data efetiva da mudança de regime.");
      if (alteracoes.length) {
        const { error } = await supabase.rpc("definir_regime_funcionarios", {
          p_funcionario_ids: alteracoes.map((funcionario) => funcionario.id),
          p_regime: bulkRegime,
          p_vigencia_inicio: bulkVigencia,
          p_origem: "lote",
        });
        if (error) throw error;
      }
      if (iniciais.length) {
        const { error } = await supabase.rpc("definir_regime_funcionarios", {
          p_funcionario_ids: iniciais.map((funcionario) => funcionario.id),
          p_regime: bulkRegime,
          p_vigencia_inicio: MARCO_INICIAL_REGIMES,
          p_origem: "lote",
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(`Regime definido para ${selectedIds.size} funcionário(s).`);
      setSelectedIds(new Set());
      setBulkOpen(false);
      qc.invalidateQueries({ queryKey: ["funcionarios-cadastro"] });
      invalidateFuncionarios(qc);
    },
    onError: (error: unknown) =>
      toast.error(databaseError(error).message || "Erro ao definir regime em lote"),
  });

  const { data: regimeHistory = [], isLoading: regimeHistoryLoading } = useQuery({
    queryKey: ["funcionario-regime-historico", historyEmployee?.id],
    enabled: Boolean(historyEmployee),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("funcionario_regime_vigencias")
        .select("*")
        .eq("funcionario_id", historyEmployee!.id)
        .order("vigencia_inicio", { ascending: false });
      if (error) throw error;
      return data satisfies RegimeVigencia[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (funcionario: Funcionario) => {
      const { error } = await supabase
        .from("funcionarios")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", funcionario.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Funcionário excluído. O histórico foi preservado.");
      setDeleting(null);
      qc.invalidateQueries({ queryKey: ["funcionarios-cadastro"] });
      invalidateFuncionarios(qc);
      qc.invalidateQueries({ queryKey: ["funcionarios-min-all"] });
    },
    onError: (error: unknown) =>
      toast.error(databaseError(error).message || "Erro ao excluir funcionário"),
  });

  const deactivateMutation = useMutation({
    mutationFn: async ({ funcionario, date }: { funcionario: Funcionario; date: string }) => {
      if (!date) throw new Error("Informe a data real de desligamento.");
      if (funcionario.data_admissao && date < funcionario.data_admissao) {
        throw new Error("A data de desligamento não pode ser anterior à data de admissão.");
      }
      const { data: ultimaAlocacao, error: alocacaoError } = await supabase
        .from("alocacoes")
        .select("data")
        .eq("funcionario_id", funcionario.id)
        .order("data", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (alocacaoError) throw alocacaoError;
      if (ultimaAlocacao?.data && date < ultimaAlocacao.data) {
        const dataFormatada = new Date(ultimaAlocacao.data + "T00:00:00").toLocaleDateString(
          "pt-BR",
        );
        throw new Error(
          `Este funcionário possui alocações até ${dataFormatada}. A data de desligamento não pode ser anterior à última alocação registrada.`,
        );
      }
      const { error } = await supabase
        .from("funcionarios")
        .update({ ativo: false, data_desligamento: date, deleted_at: null, deleted_by: null })
        .eq("id", funcionario.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(
        deactivating?.ativo
          ? "Funcionário desligado. O histórico foi preservado."
          : "Data de desligamento atualizada. O histórico foi preservado.",
      );
      setDeactivating(null);
      setTerminationDate("");
      qc.invalidateQueries({ queryKey: ["funcionarios-cadastro"] });
      invalidateFuncionarios(qc);
      qc.invalidateQueries({ queryKey: ["funcionarios-min-all"] });
    },
    onError: (error: unknown) => {
      const message = databaseError(error).message;
      if (message.includes("DATA_DESLIGAMENTO_ANTERIOR_ADMISSAO")) {
        toast.error("A data de desligamento não pode ser anterior à data de admissão.");
      } else if (message.includes("ULTIMA_ALOCACAO_FUNCIONARIO:")) {
        const data = message.split("ULTIMA_ALOCACAO_FUNCIONARIO:")[1]?.split(/[\s\n]/)[0];
        toast.error(
          `Este funcionário possui alocações até ${data}. A data de desligamento não pode ser anterior à última alocação registrada.`,
        );
      } else {
        toast.error(message || "Erro ao salvar data de desligamento");
      }
    },
  });

  const reactivateMutation = useMutation({
    mutationFn: async ({ funcionario, motivo }: { funcionario: Funcionario; motivo: string }) => {
      const motivoNormalizado = motivo.trim();
      if (motivoNormalizado.length < 10) {
        throw new Error("Informe um motivo com pelo menos 10 caracteres.");
      }
      const args = { p_funcionario_id: funcionario.id, p_motivo: motivoNormalizado };
      const { error } = funcionario.deleted_at
        ? await supabase.rpc("restaurar_funcionario_excluido", args)
        : await supabase.rpc("reativar_funcionario", args);
      if (error) throw error;
    },
    onSuccess: (_, { funcionario }) => {
      toast.success(
        funcionario.deleted_at
          ? "Cadastro restaurado. O histórico foi preservado."
          : "Funcionário reativado. O histórico anterior foi preservado.",
      );
      setReactivating(null);
      setReactivationReason("");
      qc.invalidateQueries({ queryKey: ["funcionarios-cadastro"] });
      invalidateFuncionarios(qc);
      qc.invalidateQueries({ queryKey: ["funcionarios-min-all"] });
      qc.invalidateQueries({ queryKey: ["funcionarios-alocacao-selecao"] });
      qc.invalidateQueries({ queryKey: ["funcionarios-alocar-periodo-base-segura"] });
      qc.invalidateQueries({ queryKey: ["funcionarios-registros-selecao"] });
      qc.invalidateQueries({ queryKey: ["funcionarios-relatorios"] });
      qc.invalidateQueries({ queryKey: ["relatorio-sem-alocacao"] });
      qc.invalidateQueries({ queryKey: ["relatorio-centros-custo"] });
    },
    onError: (error: unknown) => {
      const { message, code } = databaseError(error);
      if (message.includes("FUNCIONARIO_JA_ATIVO")) {
        toast.error("Este funcionário já está ativo.");
      } else if (message.includes("FUNCIONARIO_DUPLICADO_CADASTRADO") || code === "23505") {
        toast.error(
          "Já existe um cadastro vigente com este nome. Revise os cadastros antes de restaurar.",
        );
      } else if (message.includes("FUNCIONARIO_EXCLUIDO_NAO_ENCONTRADO")) {
        toast.error("O cadastro já foi restaurado ou está indisponível. Atualize a lista.");
        invalidateFuncionarios(qc);
      } else if (message.includes("MOTIVO_RESTAURACAO") || message.includes("MOTIVO_REATIVACAO")) {
        toast.error("Informe um motivo entre 10 e 1000 caracteres.");
      } else if (message.includes("REATIVACAO_RESTRITA")) {
        toast.error("Somente gerentes e diretores podem reativar funcionários.");
      } else if (message.includes("RESTAURACAO_RESTRITA")) {
        toast.error("Somente gerentes e diretores podem restaurar cadastros.");
      } else {
        toast.error(message || "Erro ao reativar funcionário");
      }
    },
  });

  return (
    <div>
      <PageHeader
        title="Funcionários"
        description="Cadastro de colaboradores e categorias de mão de obra."
        actions={
          <Dialog
            open={open}
            onOpenChange={(v) => {
              setOpen(v);
              if (!v) setEditing(null);
            }}
          >
            <DialogTrigger asChild>
              <Button onClick={openCreate}>
                <Plus className="mr-2 h-4 w-4" />
                Novo funcionário
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {editing ? "Editar funcionário" : "Cadastrar funcionário"}
                </DialogTitle>
                <DialogDescription>
                  {editing
                    ? "Atualize os dados do colaborador."
                    : "Preencha os dados do colaborador. Salário e encargos são preenchidos automaticamente conforme a categoria."}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))}
                  className="space-y-4"
                >
                  <FormField
                    control={form.control}
                    name="nome"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome completo</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="João da Silva" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="categoria_mo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Categoria</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {moi.length > 0 && (
                              <SelectGroup>
                                <SelectLabel>MOI – Mão de obra indireta</SelectLabel>
                                {moi.map((c) => (
                                  <SelectItem key={c.nome} value={c.nome}>
                                    {c.nome}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            )}
                            {mod.length > 0 && (
                              <SelectGroup>
                                <SelectLabel>MOD – Mão de obra direta</SelectLabel>
                                {mod.map((c) => (
                                  <SelectItem key={c.nome} value={c.nome}>
                                    {c.nome}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="data_admissao"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data de admissão</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="regime"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Regime</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Não informado" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="local">Local</SelectItem>
                              <SelectItem value="alojado">Alojado</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {exigeDataMudancaRegime ? (
                      <FormField
                        control={form.control}
                        name="regime_vigencia_inicio"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Data efetiva da mudança</FormLabel>
                            <FormControl>
                              <Input type="date" max={hojeISO()} {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ) : watchedRegime && !editing?.regime ? (
                      <div className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">
                        Classificação inicial com vigência oficial em 25/07/2026.
                      </div>
                    ) : null}
                  </div>
                  {editing && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setHistoryEmployee(editing)}
                    >
                      <History className="mr-2 h-4 w-4" />
                      Ver histórico de regime
                    </Button>
                  )}
                  {canSeeSalario && (
                    <>
                      <FormField
                        control={form.control}
                        name="salario"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Salário (R$)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                {...field}
                                onChange={(e) => {
                                  setSalarioDirty(true);
                                  field.onChange(e);
                                }}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="rounded-md border bg-muted/30 p-3 text-sm space-y-1.5">
                        <div className="font-medium text-foreground mb-1">
                          Composição do custo mensal (calculado)
                        </div>
                        <Row
                          label={`Encargos (${(ENCARGOS_PCT * 100).toFixed(1)}%)`}
                          value={breakdown.encargos}
                        />
                        <Row label="Provisão 13º (1/12)" value={breakdown.prov13} />
                        <Row
                          label="Provisão aviso prévio (1/12)"
                          value={breakdown.provAvisoPrevio}
                        />
                        <Row label="Provisão férias + 1/3" value={breakdown.provFerias} />
                        <Row
                          label="Benefícios (médica, odonto, VA, multi)"
                          value={breakdown.beneficios}
                        />
                        <Row label="Seguro de vida (por categoria)" value={breakdown.seguroVida} />
                        <Separator className="my-2" />
                        <Row label="Custo total mensal" value={breakdown.total} bold />
                      </div>
                    </>
                  )}
                  <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={saveMutation.isPending}>
                      {saveMutation.isPending ? "Salvando..." : "Salvar"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        }
      />

      <Card className="mb-4">
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div className="min-w-[200px] flex-1">
            <label className="text-xs text-muted-foreground">Buscar</label>
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-8"
                placeholder="Nome"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Categoria</label>
            <Select
              value={tipoFilter}
              onValueChange={(v) => {
                setTipoFilter(v as "all" | "MOI" | "MOD");
                setPage(0);
              }}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="MOI">MOI</SelectItem>
                <SelectItem value="MOD">MOD</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Status</label>
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v as StatusFilter);
                if (v === "excluido") {
                  setObraFilter("all");
                  setSelectedIds(new Set());
                }
                setPage(0);
              }}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="ativo">Ativo</SelectItem>
                <SelectItem value="inativo">Inativo</SelectItem>
                {isManagerOrAbove && <SelectItem value="excluido">Excluídos</SelectItem>}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Centro de custo atual</label>
            <Select
              value={obraFilter}
              disabled={statusFilter === "excluido"}
              onValueChange={(v) => {
                setObraFilter(v);
                setPage(0);
              }}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {(obras ?? []).map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {selectedIds.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-md border bg-muted/30 p-3">
          <span className="text-sm font-medium">
            {selectedIds.size} funcionário(s) selecionado(s)
          </span>
          <Button size="sm" onClick={() => setBulkOpen(true)}>
            Definir regime
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>
            Limpar seleção
          </Button>
        </div>
      )}

      {funcionariosError ? (
        <Card>
          <CardContent className="py-10 text-center text-destructive">
            Não foi possível carregar os funcionários: {databaseError(funcionariosError).message}
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      aria-label="Selecionar funcionários desta página"
                      disabled={statusFilter === "excluido"}
                      checked={
                        pageItems.length > 0 && pageItems.every((item) => selectedIds.has(item.id))
                      }
                      onCheckedChange={(checked) => {
                        setSelectedIds((current) => {
                          const next = new Set(current);
                          for (const item of pageItems)
                            if (checked) next.add(item.id);
                            else next.delete(item.id);
                          return next;
                        });
                      }}
                    />
                  </TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Centro de custo atual</TableHead>
                  <TableHead>Admissão</TableHead>
                  <TableHead>Regime</TableHead>
                  {canSeeSalario && <TableHead className="text-right">Salário</TableHead>}
                  {canSeeSalario && <TableHead className="text-right">Custo total</TableHead>}
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[60px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={canSeeSalario ? 11 : 9}
                      className="py-10 text-center text-muted-foreground"
                    >
                      Nenhum funcionário encontrado.
                    </TableCell>
                  </TableRow>
                ) : (
                  pageItems.map((f) => {
                    const cur = currentAlocs?.get(f.id);
                    const tipo = tipoCategoria(f.categoria_mo, categorias);
                    const custo = canSeeSalario
                      ? calcularCusto(
                          f.salario,
                          beneficios ?? null,
                          segurosVida?.get(f.categoria_mo) ?? 0,
                        )
                      : null;
                    return (
                      <TableRow key={f.id}>
                        <TableCell>
                          <Checkbox
                            aria-label={`Selecionar ${f.nome}`}
                            disabled={Boolean(f.deleted_at)}
                            checked={selectedIds.has(f.id)}
                            onCheckedChange={(checked) =>
                              setSelectedIds((current) => {
                                const next = new Set(current);
                                if (checked) next.add(f.id);
                                else next.delete(f.id);
                                return next;
                              })
                            }
                          />
                        </TableCell>
                        <TableCell className="font-medium">{f.nome}</TableCell>
                        <TableCell>{f.categoria_mo}</TableCell>
                        <TableCell>{tipo && <Badge variant="outline">{tipo}</Badge>}</TableCell>
                        <TableCell className="text-sm">
                          {!f.deleted_at &&
                          SUPERVISOR_CC_VIGENCIAS_ATIVAS &&
                          categoriaEhSupervisor(f.categoria_mo) ? (
                            <SupervisorCentroCustoDialog
                              funcionario={f}
                              obras={obras ?? []}
                              podeTransferir={
                                role === "coordenador" || role === "gerente" || role === "diretor"
                              }
                            />
                          ) : cur ? (
                            nomeObraDaAlocacao(cur.obra_id, nomesObras)
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          {f.data_admissao
                            ? new Date(f.data_admissao + "T00:00:00").toLocaleDateString("pt-BR")
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <Badge variant={f.regime ? "outline" : "destructive"}>
                            {regimeLabel(f.regime)}
                          </Badge>
                        </TableCell>
                        {canSeeSalario && (
                          <TableCell className="text-right">
                            {f.salario != null ? fmtBRL(Number(f.salario)) : "—"}
                          </TableCell>
                        )}
                        {canSeeSalario && (
                          <TableCell className="text-right font-medium">
                            {custo && f.salario != null ? fmtBRL(custo.total) : "—"}
                          </TableCell>
                        )}
                        <TableCell>
                          <div className="flex flex-col items-start gap-0.5">
                            <Badge variant={!f.deleted_at && f.ativo ? "default" : "secondary"}>
                              {f.deleted_at ? "Excluído" : f.ativo ? "Ativo" : "Desligado"}
                            </Badge>
                            {f.deleted_at && (
                              <span className="text-[10px] text-muted-foreground">
                                em{" "}
                                {new Date(f.deleted_at).toLocaleDateString("pt-BR", {
                                  timeZone: "America/Sao_Paulo",
                                })}
                              </span>
                            )}
                            {!f.deleted_at && !f.ativo && f.data_desligamento && (
                              <span className="text-[10px] text-muted-foreground">
                                desde{" "}
                                {new Date(f.data_desligamento + "T00:00:00").toLocaleDateString(
                                  "pt-BR",
                                )}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex">
                            {!f.deleted_at && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openEdit(f)}
                                aria-label="Editar"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setHistoryEmployee(f)}
                              aria-label="Histórico de regime"
                            >
                              <History className="h-4 w-4" />
                            </Button>
                            {!f.deleted_at && canDeactivateEmployee(role, f.ativo) && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setDeactivating(f);
                                  setTerminationDate("");
                                }}
                                aria-label="Desligar"
                              >
                                <UserMinus className="h-4 w-4" />
                              </Button>
                            )}
                            {!f.deleted_at && canEditEmployeeTerminationDate(role, f.ativo) && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setDeactivating(f);
                                  setTerminationDate(f.data_desligamento ?? "");
                                }}
                                aria-label="Editar data de desligamento"
                              >
                                <CalendarClock className="h-4 w-4" />
                              </Button>
                            )}
                            {(f.deleted_at ? isManagerOrAbove : canReactivateEmployee(role, f)) && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setReactivating(f);
                                  setReactivationReason("");
                                }}
                                aria-label={
                                  f.deleted_at ? "Restaurar cadastro" : "Reativar funcionário"
                                }
                                title={f.deleted_at ? "Restaurar cadastro" : "Reativar funcionário"}
                              >
                                <RotateCcw className="h-4 w-4" />
                              </Button>
                            )}
                            {isManagerOrAbove && !f.deleted_at && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setDeleting(f)}
                                aria-label="Excluir"
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
        <div>{filtered.length} funcionário(s)</div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            Anterior
          </Button>
          <span>
            Página {page + 1} de {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Próxima
          </Button>
        </div>
      </div>
      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(value) => {
          if (!value) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir funcionário</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este funcionário? Use esta opção apenas para cadastro
              incorreto. O funcionário não aparecerá mais na listagem padrão nem ficará disponível
              para novas alocações.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleting && deleteMutation.mutate(deleting)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog
        open={Boolean(deactivating)}
        onOpenChange={(value) => {
          if (!value) {
            setDeactivating(null);
            setTerminationDate("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {deactivating?.ativo ? "Desligar funcionário" : "Editar data de desligamento"}
            </DialogTitle>
            <DialogDescription>
              Informe a data real de desligamento deste funcionário. O histórico será preservado.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <div className="text-sm font-medium">{deactivating?.nome}</div>
            <label className="text-sm font-medium">Data de desligamento</label>
            <Input
              type="date"
              value={terminationDate}
              onChange={(e) => setTerminationDate(e.target.value)}
              required
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeactivating(null)}>
              Cancelar
            </Button>
            <Button
              disabled={!terminationDate || deactivateMutation.isPending}
              onClick={() =>
                deactivating &&
                deactivateMutation.mutate({ funcionario: deactivating, date: terminationDate })
              }
            >
              {deactivateMutation.isPending
                ? "Salvando..."
                : deactivating?.ativo
                  ? "Desligar"
                  : "Salvar data"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(reactivating)}
        onOpenChange={(value) => {
          if (!value && !reactivateMutation.isPending) {
            setReactivating(null);
            setReactivationReason("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{restoring ? "Restaurar cadastro" : "Reativar funcionário"}</DialogTitle>
            <DialogDescription>
              {restoring
                ? "O cadastro voltará à lista com a situação anterior à exclusão. Os vínculos e o histórico serão preservados."
                : "O funcionário voltará a ficar disponível para novas alocações. O histórico anterior será preservado."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-md border bg-muted/30 p-3 text-sm">
              <div className="font-medium">{reactivating?.nome}</div>
              <div className="text-muted-foreground">
                {restoring ? "Excluído em" : "Desligado em"}{" "}
                {reactivating?.deleted_at
                  ? new Date(reactivating.deleted_at).toLocaleDateString("pt-BR", {
                      timeZone: "America/Sao_Paulo",
                    })
                  : reactivating?.data_desligamento
                    ? new Date(`${reactivating.data_desligamento}T00:00:00`).toLocaleDateString(
                        "pt-BR",
                      )
                    : "—"}
              </div>
            </div>
            <div className="space-y-2">
              <label htmlFor="reactivation-reason" className="text-sm font-medium">
                {restoring ? "Motivo da restauração" : "Motivo da reativação"}
              </label>
              <Textarea
                id="reactivation-reason"
                value={reactivationReason}
                onChange={(event) => setReactivationReason(event.target.value)}
                placeholder={
                  restoring
                    ? "Ex.: Cadastro excluído por engano"
                    : "Ex.: Desligamento lançado por engano"
                }
                maxLength={1000}
                disabled={reactivateMutation.isPending}
                required
              />
              <p className="text-xs text-muted-foreground">Mínimo de 10 caracteres.</p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              disabled={reactivateMutation.isPending}
              onClick={() => {
                setReactivating(null);
                setReactivationReason("");
              }}
            >
              Cancelar
            </Button>
            <Button
              disabled={reactivationReason.trim().length < 10 || reactivateMutation.isPending}
              onClick={() =>
                reactivating &&
                reactivateMutation.mutate({
                  funcionario: reactivating,
                  motivo: reactivationReason,
                })
              }
            >
              {reactivateMutation.isPending
                ? "Salvando..."
                : restoring
                  ? "Restaurar cadastro"
                  : "Reativar funcionário"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Definir regime em lote</DialogTitle>
            <DialogDescription>
              A nova vigência será registrada para {selectedIds.size} funcionário(s), preservando o
              histórico anterior.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Regime</label>
              <Select value={bulkRegime} onValueChange={(value: Regime) => setBulkRegime(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="local">Local</SelectItem>
                  <SelectItem value="alojado">Alojado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {exigeDataMudancaLote ? (
              <div className="space-y-2">
                <label className="text-sm font-medium">Data efetiva da mudança</label>
                <Input
                  type="date"
                  max={hojeISO()}
                  value={bulkVigencia}
                  onChange={(event) => setBulkVigencia(event.target.value)}
                />
              </div>
            ) : (
              <div className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">
                Funcionários ainda não classificados terão vigência oficial em 25/07/2026.
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setBulkOpen(false)}>
              Cancelar
            </Button>
            <Button
              disabled={(exigeDataMudancaLote && !bulkVigencia) || bulkRegimeMutation.isPending}
              onClick={() => bulkRegimeMutation.mutate()}
            >
              {bulkRegimeMutation.isPending ? "Salvando..." : "Salvar regime"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(historyEmployee)}
        onOpenChange={(value) => {
          if (!value) setHistoryEmployee(null);
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Histórico de regime</DialogTitle>
            <DialogDescription>{historyEmployee?.nome}</DialogDescription>
          </DialogHeader>
          {regimeHistoryLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : regimeHistory.length === 0 ? (
            <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              Regime não informado.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Regime</TableHead>
                  <TableHead>Início</TableHead>
                  <TableHead>Fim</TableHead>
                  <TableHead>Origem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {regimeHistory.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{regimeLabel(item.regime)}</TableCell>
                    <TableCell>
                      {new Date(`${item.vigencia_inicio}T00:00:00`).toLocaleDateString("pt-BR")}
                    </TableCell>
                    <TableCell>
                      {item.vigencia_fim
                        ? new Date(`${item.vigencia_fim}T00:00:00`).toLocaleDateString("pt-BR")
                        : "Atual"}
                    </TableCell>
                    <TableCell className="capitalize">{item.origem}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
