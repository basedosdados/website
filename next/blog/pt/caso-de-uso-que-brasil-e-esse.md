---
title: "Caso de uso: o projeto Que Brasil é esse?"
description: Conheça o projeto de Miguel Nunes Ferreira que usa LLMs e os dados da BD para transformar perguntas em linguagem natural em consultas SQL
date:
  created: '2026-12-02'
authors:
  - name: Giovane Caruso
    role: Texto e Entrevista
    social: https://www.linkedin.com/in/GiovaneCaruso/
thumbnail: /blog/caso-de-uso-que-brasil-e-esse/thumbnail.webp
categories: [institucional]
medium_slug:
published: true
---

E se qualquer pessoa pudesse fazer uma pergunta sobre o Brasil, em português, e receber a resposta direto dos dados públicos oficiais? Foi essa a ideia que o engenheiro de dados Miguel Nunes Ferreira transformou em projeto: o **Que Brasil é esse?**, uma aplicação web que traduz perguntas em linguagem natural para consultas SQL sobre os dados da Base dos Dados.

Miguel trabalha há cerca de cinco anos com engenharia de dados, montando pipelines e datalakes em startups no Brasil e nos Estados Unidos. Formado em Engenharia Elétrica pela Escola Politécnica da USP, com ênfase em computação, ele desenvolveu o projeto como trabalho final de uma pós-graduação em engenharia de dados e big data. Conversamos com ele sobre como a ideia surgiu e como ela funciona na prática.

## Dados públicos sem barreira técnica

O objetivo do projeto é permitir que alguém que nunca escreveu uma linha de código explore os dados do país. “A ideia dos dados governamentais abertos é a transparência, o escrutínio coletivo”, explica Miguel. Para isso, ele buscou uma solução que corta a barreira técnica de saber SQL ou uma linguagem de programação.

Segundo Miguel, o projeto só foi possível porque os dados da BD já estão tratados, padronizados e com metadados bem estruturados. Os metadados descrevem as colunas e os tipos de dados, e as categorias filtram as tabelas antes da busca. Assim, a LLM entende os dados sem precisar ler as tabelas inteiras, o que reduz o custo da consulta. “Eu só consegui fazer isso porque tinha os dados da Base dos Dados bem estruturados, com os metadados bem estruturados”, resume.

Em uma página de comparação do próprio app, Miguel também confrontou as respostas da aplicação com as de LLMs de uso geral com busca na internet. Para um dado único, como o PIB de um município, todos se saíram bem. Já nos rankings, como os gastos com cartão de pagamento do governo federal, os modelos de uso geral trocaram itens da lista e às vezes usaram reportagens como fonte. A aplicação, por consultar a tabela completa na fonte oficial, devolveu o resultado igual ao de referência.

Você pode acessar o projeto por [aqui](https://e-edb-018-2026-monografia.vercel.app/) ou assistir à conversa inteira abaixo.

## Assista à conversa completa

Na entrevista, Miguel conta como surgiu a ideia e mostra a ferramenta funcionando, do começo ao fim.

<Embed>
<iframe width="1905" height="772" src="https://www.youtube.com/embed/hu_3lwvb_sg" title="Caso de uso – Que Brasil é esse?" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen></iframe>
</Embed>

No [site do projeto](https://e-edb-018-2026-monografia.vercel.app/), também está a monografia completa, com as referências sobre dados abertos, text-to-SQL e LLMs.

## Faça você também a sua pergunta

Quer explorar os dados públicos sem escrever SQL? O chatbot da BD segue a mesma ideia: você pergunta em português e ele monta a consulta e a análise, com o SQL à mostra para conferir cada passo.

[Teste o chatbot da BD](https://basedosdados.org/chatbot-lp?utm_source=blog&utm_campaign=dez26_caso_uso_que_brasil)
