import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  const dadosUsuario = sessionStorage.getItem('usuario');

  if (!dadosUsuario) {
    return router.createUrlTree(['/autenticar-usuario']);
  }

  let usuario: unknown;
  try {
    usuario = JSON.parse(dadosUsuario);
  } catch {
    return router.createUrlTree(['/autenticar-usuario']);
  }

  if (
    typeof usuario !== 'object' ||
    usuario === null ||
    !('accessToken' in usuario) ||
    typeof usuario.accessToken !== 'string' ||
    !hasValidAccessToken(usuario.accessToken)
  ) {
    return router.createUrlTree(['/autenticar-usuario']);
  }

  return true;
};

function hasValidAccessToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) {
    return false;
  }

  try {
    const encodedPayload = parts[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    const paddedPayload = encodedPayload.padEnd(
      Math.ceil(encodedPayload.length / 4) * 4,
      '=',
    );
    const claims: unknown = JSON.parse(atob(paddedPayload));

    return (
      typeof claims === 'object' &&
      claims !== null &&
      'exp' in claims &&
      typeof claims.exp === 'number' &&
      Number.isFinite(claims.exp) &&
      claims.exp > Date.now() / 1000
    );
  } catch {
    return false;
  }
}