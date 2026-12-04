import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule
  ],
  selector: 'app-criar-usuario',
  styleUrl: './criar-usuario.css',
  templateUrl: './criar-usuario.html',
})
export class CriarUsuario {

  //Injeção de dependencias
  private http = inject(HttpClient);

  //Mensagens
  mensagemSucesso = signal('');
  mensagemErro = signal('');

  //Criando um formulario reativo
  formCriarUsuario = new FormGroup({
    nome : new FormControl('', [
      Validators.required,
      Validators.minLength(6),
    ]),
    email : new FormControl('', [
      Validators.required,
      Validators.email,
    ]),
    senha : new FormControl('', [
      Validators.required,
      Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/),
    ]),
  });

  //Função para executar chamadas na API
  criarUsuario() {
    //Limpando as mensagens
    this.mensagemSucesso.set('');
    this.mensagemErro.set('');

    //Enviando uma requisição POST para a API
    this.http.post<any>('http://localhost:8082/api/v1/usuario/criar', this.formCriarUsuario.value)
      .subscribe({
        next: (resposta) => { //Capturando resposta de sucesso
        //Exibindo o atributo "mensagem" da resposta da API
        this.mensagemSucesso.set(resposta.mensagem);
        //Limpando o formulário
        this.formCriarUsuario.reset();
      },
      error: (e) => { //Capturando resposta de erro
        //Exibindo o atributo "mensagem" da resposta da API
        this.mensagemErro.set(e.error.mensagem);
        }
    });
  }
}
