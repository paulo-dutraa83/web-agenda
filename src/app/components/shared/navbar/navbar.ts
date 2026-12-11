import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';

@Component({
  imports: [
    CommonModule
  ],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {

  nomeUsuario = signal('');
  emailUsuario = signal('');
  perfilUsuario = signal('');

  //Evento executado ao abrir a pagina
  ngOnInit() {
    //Lendo os dados do usario salvo na sessão do navegador
    const dados = sessionStorage.getItem('usuario') as string;
    //COnvertendo os dados do usuario em um JSON
    const usuario = JSON.parse(dados);

    //Capturando os dados do usuario
    this.nomeUsuario.set(usuario.nome);
    this.emailUsuario.set(usuario.email);
    this.perfilUsuario.set(usuario.perfil);
  }

  //Evento de logout do usuario
  logout() {
    if(confirm('Deseja realmente sair do sistema?')) {
      //Removendo os dados do usuario da sessão do navegador
      sessionStorage.removeItem('usuario');
      //Redirecionando o usuario para a pagina de login
      location.href = '/';
    }
  }

}
