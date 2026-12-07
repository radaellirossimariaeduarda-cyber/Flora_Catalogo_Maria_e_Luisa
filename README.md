# Flora 

Catálogo digital de espécies vegetais desenvolvido como trabalho prático da disciplina de Desenvolvimento Web I.

## Sobre o projeto

O Flora permite pesquisar espécies vegetais na base de dados pública GBIF, consultar nomes científicos e famílias botânicas, visualizar registros fotográficos disponíveis e salvar espécies favoritas no navegador.

## Tecnologias utilizadas

- HTML5 semântico
- CSS3 (Flexbox, Grid e Media Queries)
- JavaScript (Fetch API, async/await e manipulação do DOM)
- localStorage
- GBIF API

## API utilizada

A aplicação utiliza a API pública da GBIF (Global Biodiversity Information Facility).

- Documentação: https://techdocs.gbif.org/en/openapi/
- Pesquisa de espécies: `https://api.gbif.org/v1/species/search`
- Pesquisa de ocorrências com imagens: `https://api.gbif.org/v1/occurrence/search`

As consultas públicas GET utilizadas pelo projeto não precisam de chave de API.

## Funcionalidades

- Pesquisa de espécies vegetais pelo nome.
- Consulta de registros fotográficos associados às espécies.
- Exibição de nome científico e família.
- Mensagens de carregamento, erro e pesquisa sem resultados.
- Favoritos salvos no `localStorage`.
- Histórico de pesquisas salvo no `localStorage`.
- Ordenação alfabética crescente e decrescente.
- Paginação com botões anterior e próximo.
- Layout responsivo.

## Como executar localmente

1. Baixe ou clone este repositório.
2. Abra a pasta `flora` no Visual Studio Code.
3. Abra o arquivo `index.html` com a extensão Live Server (recomendado).
4. Faça uma pesquisa por nomes como `Rosa`, `Tulipa`, `Helianthus` ou `Orchidaceae`.

Também é possível abrir o `index.html` diretamente no navegador. O Live Server é recomendado durante o desenvolvimento.

## Estrutura de pastas

```text
flora/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── script.js
├── README.md
└── .gitignore
```

## Observações sobre os dados e imagens

A GBIF reúne registros de biodiversidade enviados por diferentes instituições e observadores. Nem toda espécie possui fotografia disponível. Por isso, quando não há imagem associada, o cartão apresenta um espaço ilustrado.

As imagens podem possuir licenças diferentes. O projeto mantém o link para o registro de origem da imagem na GBIF. Antes de reutilizar imagens fora deste trabalho, consulte a licença e as informações de atribuição do registro.

A pesquisa é limitada ao reino Plantae e ao nível taxonômico de espécie. Isso significa que o catálogo pode retornar plantas que não são flores ornamentais.

## Créditos

Dados de biodiversidade: GBIF - https://www.gbif.org/

Projeto acadêmico desenvolvido para a disciplina de Desenvolvimento Web I.
