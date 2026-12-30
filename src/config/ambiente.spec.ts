import { validarAmbiente } from './ambiente';

const base = {
  DIRECT_URL: 'postgresql://localhost/teste',
  JWT_SECRET: 's'.repeat(32),
};
it('usa porta padrão e não libera origens externas por padrão', () => {
  expect(validarAmbiente(base)).toMatchObject({
    PORT: 3000,
    CORS_PERMITIDAS: [],
  });
});
it('aceita porta e lista de origens explícitas', () => {
  expect(
    validarAmbiente({
      ...base,
      PORT: '3101',
      CORS_ORIGINS: 'https://a.example, http://localhost:8080/',
    }),
  ).toMatchObject({
    PORT: 3101,
    CORS_PERMITIDAS: ['https://a.example', 'http://localhost:8080'],
  });
});
it.each([
  ['PORT', '65536'],
  ['PORT', '1e3'],
  ['PORT', '0'],
  ['DIRECT_URL', 'https://example.com'],
  ['DIRECT_URL', ''],
  ['JWT_SECRET', ''],
  ['CORS_ORIGINS', '*'],
  ['CORS_ORIGINS', 'https://example.com/path'],
])('recusa %s inválida', (key, value) => {
  expect(() => validarAmbiente({ ...base, [key]: value })).toThrow(key);
});
