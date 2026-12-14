import { Component, inject, signal } from '@angular/core';
import { Navbar } from '../../shared/navbar/navbar';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Component({
  imports: [
    Navbar,
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
  ],
  selector: 'app-cadastrar-tarefa',
  styleUrl: './cadastrar-tarefa.css',
  templateUrl: './cadastrar-tarefa.html',
})
export class CadastrarTarefa {

  //Injeção de dependência da biblioteca HttpClient
  private http = inject(HttpClient);

  //Exibição de mensagens
  mensagemSucesso = signal('');
  mensagemErro = signal('');

  //Criando um formulário reativo do Angular
  formCadastro = new FormGroup({
    nome : new FormControl('', [Validators.required]),
    data : new FormControl('', [Validators.required]),
    hora : new FormControl('', [Validators.required]),
    categoria : new FormControl('', [Validators.required]),
    prioridade : new FormControl('', [Validators.required]),
    usuario : new FormControl(''),
  });

  //Função de submit do formulario
  cadastrarTarefa() {

    //Capturando o usuario autenticado na sessão
    const usuario = JSON.parse(sessionStorage.getItem('usuario')!);
    //Preenchendo o email do usuario na requisição
    this.formCadastro.get('usuario')?.setValue(usuario.email);

    //Configurando o envio do TOKEN JWT (autenticação)
    const headers = new HttpHeaders({
      'Authorization': 'Bearer ' + usuario.accessToken 
    })

    //Limpando mensagens de sucesso e erro
    this.mensagemSucesso.set('');
    this.mensagemErro.set('');

    //Enviando uma requisição para cadastrar tarefa no backend
    this.http.post('http://localhost:8083/api/v1/tarefas', this.formCadastro.value, { headers })
    .subscribe({
      next: (response) => { //Capturando resposta de sucesso
        this.mensagemSucesso.set('Tarefa cadastrada com sucesso na agenda!');
        this.formCadastro.reset();
      },
      error: (e) => { //Capturando resposta de erro
        this.mensagemErro.set('Erro ao cadastrar tarefa.');
      }
    });

  }
}
