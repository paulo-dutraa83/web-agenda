import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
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

interface UsuarioSessao {
  accessToken?: string;
}

@Component({
  imports: [CommonModule, Navbar, ReactiveFormsModule],
  selector: 'app-editar-tarefa',
  styleUrl: './editar-tarefa.css',
  templateUrl: './editar-tarefa.html',
})
export class EditarTarefa {
  private http = inject(HttpClient);
  private tarefaId: string | null = null;

  tarefaCarregada = signal(false);
  carregando = signal(false);
  mensagemSucesso = signal('');
  mensagemErro = signal('');

  formEdicao = new FormGroup({
    nome: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    data: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    hora: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    categoria: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    prioridade: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    usuario: new FormControl('', { nonNullable: true }),
    finalizado: new FormControl(false, { nonNullable: true }),
  });

  constructor() {
    const tarefa = (history.state as { tarefa?: Tarefa }).tarefa;
    if (!tarefa?.id) {
      this.mensagemErro.set('Tarefa não selecionada. Volte à consulta e escolha uma tarefa para editar.');
      return;
    }

    this.tarefaId = tarefa.id;
    this.formEdicao.patchValue({
      nome: tarefa.nome,
      data: tarefa.data,
      hora: tarefa.hora.slice(0, 5),
      categoria: tarefa.categoria,
      prioridade: tarefa.prioridade,
      usuario: tarefa.usuario,
      finalizado: tarefa.finalizado,
    });
    this.tarefaCarregada.set(true);
  }

  atualizarTarefa() {
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');

    if (!this.tarefaId) {
      this.mensagemErro.set('Não foi possível identificar a tarefa que será atualizada.');
      return;
    }

    if (this.formEdicao.invalid) {
      this.formEdicao.markAllAsTouched();
      return;
    }

    const dadosSessao = sessionStorage.getItem('usuario');
    if (!dadosSessao) {
      this.mensagemErro.set('Sessão não encontrada. Entre novamente para editar tarefas.');
      return;
    }

    let usuario: UsuarioSessao;
    try {
      usuario = JSON.parse(dadosSessao) as UsuarioSessao;
    } catch {
      this.mensagemErro.set('Não foi possível validar sua sessão. Entre novamente.');
      return;
    }

    if (!usuario.accessToken) {
      this.mensagemErro.set('Token de acesso não encontrado. Entre novamente para editar tarefas.');
      return;
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${usuario.accessToken}`,
    });

    this.carregando.set(true);
    this.http.put<void>(
      `http://localhost:8083/api/v1/tarefas/${encodeURIComponent(this.tarefaId)}`,
      this.formEdicao.getRawValue(),
      { headers },
    ).subscribe({
      next: () => {
        this.mensagemSucesso.set('Tarefa atualizada com sucesso.');
        this.carregando.set(false);
      },
      error: () => {
        this.mensagemErro.set('Erro ao atualizar tarefa. Tente novamente.');
        this.carregando.set(false);
      },
    });
  }
}
