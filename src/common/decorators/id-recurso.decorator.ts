import { Matches } from 'class-validator';

export const IsIdRecurso = () =>
  Matches(
    /^(?:[A-Za-z0-9_-]{21}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i,
    { message: 'ID de recurso inválido' },
  );
