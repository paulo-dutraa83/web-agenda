import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Navbar } from '../../shared/navbar/navbar';

interface Tarefa {
  id: string;
  nome: string;
  data: string;
  hora: string;
  categoria: string;
  prioridade: string;
  usuario: string;
  finalizado: boolean;
}

interface PaginaTarefas {
  content: Tarefa[];
  totalPages: number;
}

interface Contagem {
  nome: string;
  quantidade: number;
}

interface ResumoTarefas {
  total: number;
  prioridades: Contagem[];
  finalizadas: number;
  pendentes: number;
  categorias: Contagem[];
}

interface UsuarioSessao {
  accessToken?: string;
}

@Component({
  imports: [CommonModule, Navbar, ReactiveFormsModule],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private http = inject(HttpClient);
  private readonly tamanhoPagina = 25;

  carregando = signal(false);
  resumo = signal<ResumoTarefas | null>(null);
  mensagemErro = signal('');

  formConsulta = new FormGroup({
    dataInicio: new FormControl('', Validators.required),
    dataFim: new FormControl('', Validators.required),
  });

  constructor() {
    const hoje = new Date();
    const primeiroDia = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const ultimoDia = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);

    this.formConsulta.setValue({
      dataInicio: this.formatarData(primeiroDia),
      dataFim: this.formatarData(ultimoDia),
    });
    this.consultarTarefas();
  }

  consultarTarefas() {
    this.mensagemErro.set('');

    if (this.formConsulta.invalid) {
      this.formConsulta.markAllAsTouched();
      this.resumo.set(null);
      return;
    }

    const { dataInicio, dataFim } = this.formConsulta.getRawValue();
    if (!dataInicio || !dataFim) {
      this.formConsulta.markAllAsTouched();
      this.resumo.set(null);
      return;
    }

    if (dataInicio > dataFim) {
      this.mensagemErro.set('A data de início deve ser anterior ou igual à data de fim.');
      this.resumo.set(null);
      return;
    }

    const headers = this.obterHeadersAutenticacao();
    if (!headers) {
      this.resumo.set(null);
      return;
    }

    this.resumo.set(null);
    this.carregando.set(true);
    this.buscarPagina(dataInicio, dataFim, headers, 0, []);
  }

  private buscarPagina(
    dataInicio: string,
    dataFim: string,
    headers: HttpHeaders,
    numeroPagina: number,
    tarefasAcumuladas: Tarefa[],
  ) {
    const params = new HttpParams()
      .set('dataInicio', dataInicio)
      .set('dataFim', dataFim)
      .set('pagina', numeroPagina)
      .set('tamanho', this.tamanhoPagina);

    this.http.get<PaginaTarefas>('http://localhost:8083/api/v1/tarefas', { headers, params })
      .subscribe({
        next: (pagina) => {
          const tarefas = [...tarefasAcumuladas, ...pagina.content];
          if (numeroPagina + 1 < pagina.totalPages) {
            this.buscarPagina(dataInicio, dataFim, headers, numeroPagina + 1, tarefas);
            return;
          }

          this.resumo.set(this.calcularResumo(tarefas));
          this.carregando.set(false);
        },
        error: () => {
          this.mensagemErro.set('Erro ao consultar tarefas. Tente novamente.');
          this.carregando.set(false);
        },
      });
  }

  private calcularResumo(tarefas: Tarefa[]): ResumoTarefas {
    const prioridades = new Map<string, number>([
      ['ALTA', 0],
      ['MEDIA', 0],
      ['BAIXA', 0],
    ]);
    const categorias = new Map<string, number>([
      ['TRABALHO', 0],
      ['ESTUDO', 0],
      ['LAZER', 0],
      ['FAMILIA', 0],
      ['SAUDE', 0],
      ['VIAGENS', 0],
      ['OUTROS', 0],
    ]);
    let finalizadas = 0;

    for (const tarefa of tarefas) {
      prioridades.set(tarefa.prioridade, (prioridades.get(tarefa.prioridade) ?? 0) + 1);
      categorias.set(tarefa.categoria, (categorias.get(tarefa.categoria) ?? 0) + 1);
      if (tarefa.finalizado) {
        finalizadas += 1;
      }
    }

    return {
      total: tarefas.length,
      prioridades: Array.from(prioridades, ([nome, quantidade]) => ({ nome, quantidade })),
      finalizadas,
      pendentes: tarefas.length - finalizadas,
      categorias: Array.from(categorias, ([nome, quantidade]) => ({ nome, quantidade })),
    };
  }

  private formatarData(data: Date): string {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  private obterHeadersAutenticacao(): HttpHeaders | null {
    const dadosSessao = sessionStorage.getItem('usuario');
    if (!dadosSessao) {
      this.mensagemErro.set('Sessão não encontrada. Entre novamente para consultar tarefas.');
      return null;
    }

    let usuario: UsuarioSessao;
    try {
      usuario = JSON.parse(dadosSessao) as UsuarioSessao;
    } catch {
      this.mensagemErro.set('Não foi possível validar sua sessão. Entre novamente.');
      return null;
    }

    if (!usuario.accessToken) {
      this.mensagemErro.set('Token de acesso não encontrado. Entre novamente para consultar tarefas.');
      return null;
    }

    return new HttpHeaders({
      Authorization: `Bearer ${usuario.accessToken}`,
    });
  }
}
