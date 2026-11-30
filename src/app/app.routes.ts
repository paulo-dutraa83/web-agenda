import { Routes } from '@angular/router';
import { AutenticarUsuario } from './components/pages/autenticar-usuario/autenticar-usuario';
import { CriarUsuario } from './components/pages/criar-usuario/criar-usuario';

export const routes: Routes = [
    {
        path: 'autenticar-usuario', //rota de navegação
        component: AutenticarUsuario //componente
    },
    {
        path: 'criar-usuario', //rota de navegação
        component: CriarUsuario //componente
    },
    {
        //Mapeamento da página / rota inicial do projeto
        path: '', pathMatch: 'full',
        redirectTo: '/autenticar-usuario'
    }
];
