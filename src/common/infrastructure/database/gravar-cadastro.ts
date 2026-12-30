import { ConflictException, NotFoundException } from '@nestjs/common';

// Mutações com RETURNING. Um ID de outro restaurante equivale a um ID ausente.
export async function gravarCadastro<T>(
  operacao: Promise<{ rows: T[] }>,
): Promise<T> {
  try {
    const { rows } = await operacao;
    if (!rows[0]) throw new NotFoundException('Cadastro não encontrado');
    return rows[0];
  } catch (erro: unknown) {
    if (erro && typeof erro === 'object' && 'code' in erro) {
      if (erro.code === '23505') {
        throw new ConflictException('Cadastro duplicado');
      }
      if (erro.code === '23503') {
        throw new ConflictException(
          'Operação incompatível com cadastros vinculados',
        );
      }
    }
    throw erro;
  }
}
