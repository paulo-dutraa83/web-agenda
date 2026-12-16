import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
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

interface Pagina<T> {
  content: T[];
  empty: boolean;
  first: boolean;
  last: boolean;
  number: number;
  numberOfElements: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

interface UsuarioSessao {
  accessToken?: string;
}

@Component({
  imports: [CommonModule, Navbar, ReactiveFormsModule],
  selector: 'app-consultar-tarefa',
  styleUrl: './consultar-tarefa.css',
  templateUrl: './consultar-tarefa.html',
})
export class ConsultarTarefa {
  private http = inject(HttpClient);
  private router = inject(Router);

  resultado = signal<Pagina<Tarefa> | null>(null);
  carregando = signal(false);
  pesquisou = signal(false);
  mensagemSucesso = signal('');
  mensagemErro = signal('');
  deletandoId = signal<string | null>(null);
  alterandoStatusId = signal<string | null>(null);
  private readonly tamanhoPagina = 10;
  private filtrosConsultados: { dataInicio: string; dataFim: string } | null = null;

  formConsulta = new FormGroup({
    dataInicio: new FormControl('', Validators.required),
    dataFim: new FormControl('', Validators.required),
  });

  consultarTarefas() {
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    this.filtrosConsultados = null;

    if (this.formConsulta.invalid) {
      this.formConsulta.markAllAsTouched();
      this.resultado.set(null);
      this.pesquisou.set(false);
      return;
    }

    const { dataInicio, dataFim } = this.formConsulta.getRawValue();
    if (!dataInicio || !dataFim) {
      this.formConsulta.markAllAsTouched();
      this.resultado.set(null);
      this.pesquisou.set(false);
      return;
    }

    if (dataInicio > dataFim) {
      this.mensagemErro.set('A data de início deve ser anterior ou igual à data de fim.');
      this.resultado.set(null);
      this.pesquisou.set(false);
      return;
    }

    this.buscarTarefas(dataInicio, dataFim, 0);
  }

  consultarPagina(pagina: number) {
    if (!this.filtrosConsultados || pagina < 0) {
      return;
    }

    this.buscarTarefas(
      this.filtrosConsultados.dataInicio,
      this.filtrosConsultados.dataFim,
      pagina,
    );
  }

  editarTarefa(tarefa: Tarefa) {
    this.router.navigate(['/editar-tarefa'], { state: { tarefa } });
  }

  excluirTarefa(tarefa: Tarefa) {
    if (this.deletandoId() || this.alterandoStatusId() || !window.confirm(`Deseja excluir a tarefa "${tarefa.nome}"?`)) {
      return;
    }

    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    const headers = this.obterHeadersAutenticacao();
    if (!headers) {
      return;
    }

    this.deletandoId.set(tarefa.id);
    this.http.delete<void>(
      `http://localhost:8083/api/v1/tarefas/${encodeURIComponent(tarefa.id)}`,
      { headers },
    ).subscribe({
      next: () => {
        this.mensagemSucesso.set('Tarefa excluída com sucesso.');
        this.deletandoId.set(null);

        if (this.filtrosConsultados) {
          this.consultarPagina(this.resultado()?.number ?? 0);
        }
      },
      error: () => {
        this.mensagemErro.set('Erro ao excluir tarefa. Tente novamente.');
        this.deletandoId.set(null);
      },
    });
  }

  alterarStatusTarefa(tarefa: Tarefa) {
    if (this.alterandoStatusId() || this.deletandoId()) {
      return;
    }

    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    const headers = this.obterHeadersAutenticacao();
    if (!headers) {
      return;
    }

    const finalizado = !tarefa.finalizado;
    this.alterandoStatusId.set(tarefa.id);
    this.http.patch<void>(
      `http://localhost:8083/api/v1/tarefas/${encodeURIComponent(tarefa.id)}`,
      finalizado,
      {
        headers: headers
          .set('Content-Type', 'application/json')
          .set('Accept', '*/*'),
      },
    ).subscribe({
      next: () => {
        this.mensagemSucesso.set(
          finalizado ? 'Tarefa finalizada com sucesso.' : 'Tarefa marcada como pendente.',
        );
        this.alterandoStatusId.set(null);

        if (this.filtrosConsultados) {
          this.consultarPagina(this.resultado()?.number ?? 0);
        }
      },
      error: () => {
        this.mensagemErro.set('Erro ao alterar o status da tarefa. Tente novamente.');
        this.alterandoStatusId.set(null);
      },
    });
  }

  private buscarTarefas(dataInicio: string, dataFim: string, pagina: number) {
    this.mensagemErro.set('');

    const headers = this.obterHeadersAutenticacao();
    if (!headers) {
      this.resultado.set(null);
      this.pesquisou.set(false);
      return;
    }

    const params = new HttpParams()
      .set('dataInicio', dataInicio)
      .set('dataFim', dataFim)
      .set('pagina', pagina)
      .set('tamanho', this.tamanhoPagina);

    this.filtrosConsultados = { dataInicio, dataFim };
    this.carregando.set(true);
    this.pesquisou.set(true);

    this.http.get<Pagina<Tarefa>>('http://localhost:8083/api/v1/tarefas', { headers, params })
      .subscribe({
        next: (resultado) => {
          if (pagina > 0 && resultado.totalPages > 0 && pagina >= resultado.totalPages) {
            this.consultarPagina(resultado.totalPages - 1);
            return;
          }

          this.resultado.set(resultado);
          this.carregando.set(false);
        },
        error: () => {
          this.mensagemErro.set('Erro ao consultar tarefas. Tente novamente.');
          this.carregando.set(false);
        },
      });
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
