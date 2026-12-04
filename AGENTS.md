# RULES

- Código, identificadores, contratos, JSON e exemplos de integração são escritos em inglês; documentação dentro de `docs/` e avisos ao usuário são escritos em português; o `README.md` é escrito em inglês.
- Siga SRP, DRY, YAGNI e Clean Code; mantenha o código legível e com espaçamento consistente. Corpos de fluxo de controle em linhas separadas, com chaves.
- Declarações de tipo e constantes ficam separadas da implementação; não declare tipos de objeto inline na implementação. Constantes, textos, números mágicos, literais de identificação e schemas nunca ficam na implementação: cada um vive no seu arquivo. Schemas de validação ficam em `schemas.ts`, que contém apenas schemas, e nunca em `constants.ts`.
- Não misture funções isoladas com classes no mesmo arquivo.
- No unnecessary function: a trivial type guard, a trivial predicate, a function that only returns a text or template, a method that only forwards the call.
- Combine type and value imports from the same module into one declaration using inline `type`.
- Não declare funções dentro de outras funções; mantenha responsabilidades separadas.
- Use ternários apenas para expressões muito pequenas; prefira condicionais explícitos quando melhorarem a leitura.
- Pastas têm uma responsabilidade coesa e explícita. Tipos, constantes e helpers vivem na pasta da capacidade que os usa; não crie pastas compartilhadas agrupadas por categoria técnica.
- Imports e barrels nunca incluem extensão de arquivo nem `index`. Dentro do mesmo diretório use `./arquivo`; para diretório filho ou irmão use `./componente` ou `../componente`; nunca `../../`. Para imports mais distantes, use o barrel de diretório mais alto que não reexporte o consumidor. Nunca importe arquivos individuais entre áreas.
- Todo diretório de código deve conter um barrel chamado `index.ts`, contendo apenas declarações `export * from` ou `export { default as Name } from`. Exceção: diretórios `tests/`, que contêm apenas arquivos de teste.
- O nome da pasta diz o que ela contém; nomeie pelo que ela faz, não pelo substantivo de domínio que serve.
- Não use `any`, `unknown`, `Record`, index signatures, type assertions, casts, `as const` ou `satisfies`, nem qualquer contorno para eles.
- Comentários no código, valores padrão e fallbacks sem justificativa, `biome-ignore`, `@ts-ignore`, `@ts-expect-error` e `@ts-nocheck` são proibidos.
- O plugin não escreve em disco, não inicia subprocessos e não lê banco de dados. O estado vive em memória; após reload ou restart nada é rearmado.
- Testes são reais: sem mocks, fakes, spies, `vi.fn`, `vi.mock` ou fake timers. Testes do core exercitam funções reais; o aceite exercita o pacote instalado em um servidor privado. Toda verificação inclui uma entrada que deve ser rejeitada, não apenas entradas que devem funcionar.
- Testes usam Vitest com `expect`: um cenário por teste, fixtures compartilhadas nos módulos de suporte.
- Alterar `AGENTS.md`, `biome.json`, `tsconfig.json` ou os workflows para fazer o código caber é decisão do dono.
