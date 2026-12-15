---
title: "Caso de uso: Projeto O dinheiro e o Território"
description: Conheça o projeto de Vinícius Buri que cruza os dados do Sicor e do CAR para mostrar onde o crédito rural chega no território
date:
  created: '2026-12-09'
authors:
  - name: Giovane Caruso
    role: Texto e Entrevista
    social: https://www.linkedin.com/in/GiovaneCaruso/
thumbnail: /blog/caso-de-uso-o-dinheiro-e-o-territorio/thumbnail.webp
categories: [institucional]
medium_slug:
published: true
---

Para onde vai o crédito rural público do Brasil? Foi essa a pergunta que guiou o **O dinheiro e o Território**, projeto de Vinícius Buri que cruza os dados do Sistema de Operações do Crédito Rural e do Proagro (Sicor), do Banco Central, com os do Cadastro Ambiental Rural (CAR) para mostrar onde o crédito chega de fato.

Vinícius é de Salvador (BA) e trabalha na interseção entre ciência e engenharia de dados, explorando dados públicos com o apoio de inteligência artificial em todas as etapas. Conversamos com ele sobre como o projeto nasceu, o que ele revela e o que vem pela frente.

## Da curiosidade ao cruzamento de dados

O projeto não começou com um problema pronto. “Eu não parti de um problema. Eu parti de um desafio: será que é possível fazer isso?”, conta Vinícius. O desafio era cruzar mais de um conjunto de dados disponível na BD. Com os dados já tratados e a IA ajudando na exploração, ele juntou informações de território e de crédito e começou a enxergar números que não aparecem quando cada conjunto de dados é analisado isoladamente.

O resultado são R$ 112 bilhões em operações de crédito rural de 2023 localizados pelos imóveis rurais onde o crédito é aplicado, e não pelo município onde o contrato foi registrado. O projeto traz um mapa interativo, com filtros por estado e por faixa de valor, um ranking dos municípios que mais receberam crédito, liderado por São Desidério e Formosa do Rio Preto, ambos na Bahia, e uma seção de metodologia que explica de onde vem cada número.

## Um conjunto de dados aberto para reuso

Além do mapa, os dados cruzados estão disponíveis para download e foram publicados como conjunto de dados no Zenodo, o que permite que pesquisadores reutilizem e citem o trabalho. “Cada exploração dessa pode gerar um ativo que outras pessoas podem utilizar depois”, diz Vinícius.

Entre os usos possíveis, ele lista: municípios podem comparar o crédito registrado na cidade com o que chegou aos imóveis rurais; pesquisadores podem estudar o destino do crédito subsidiado; e jornalistas, gestores públicos e bancos podem ver onde o recurso de fato aterrissa no território, inclusive onde há crédito registrado sem imóvel vinculado. Para Vinícius, esses casos são pontos de partida para investigar, não acusações: “É sobre reconstruir toda essa trajetória, ao invés de simplesmente falar de um dado solto.”

## Antes e depois da BD

O primeiro contato de Vinícius com dados públicos foi pelo Portal Nacional de Contratações Públicas (PNCP), e o caminho foi bem mais difícil: uma API instável, extração, limpeza e padronização antes de começar qualquer análise. “Existe uma era antes da BD e uma era pós-BD”, resume.

Com os dados estruturados e o chatbot da BD, ele avalia que a barreira técnica deixou de ser o principal obstáculo. Agora, segundo ele, “o gargalo se torna você ter o mínimo de curiosidade e critério para saber fazer as perguntas”. Vinícius também destaca a rastreabilidade: como cada resposta vem de dados de fonte confiável, dá para reconstruir o caminho até cada número.

## Próximos passos

Vinícius toca o **Quem Pagou**, canal no YouTube e perfil no Instagram em que transforma análises de dados públicos em vídeos curtos. Ele já tem várias ideias na fila, como explorar dados de educação e saúde e criar ferramentas a partir dos dados de contratações públicas, e faz um convite a quem quiser colaborar, especialmente na parte de comunicação e produção de vídeos.

Você pode acessar o projeto por [aqui](https://viniburilux.github.io/dinheiro-e-territorio/#mapa) ou assistir à conversa completa abaixo.

## Assista à conversa completa

Na entrevista, Vinícius conta como surgiu a ideia e mostra o mapa e o ranking funcionando.

<Embed>
<iframe width="1905" height="772" src="https://www.youtube.com/embed/1a33oM-7KJI" title="Caso de uso – O dinheiro e o Território" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen></iframe>
</Embed>

Quer entender melhor os dados do Sicor? Veja também nosso artigo sobre [como explorar e analisar os dados de crédito rural no Brasil](/blog/analisando-credito-rural-no-brasil).

## Faça você também a sua pergunta

Quer explorar os dados públicos sem escrever SQL? Com o chatbot da BD, você pergunta em português e ele monta a consulta e a análise, com o SQL à mostra para conferir cada passo.

[Teste o chatbot da BD](https://basedosdados.org/chatbot-lp?utm_source=blog&utm_campaign=dez26_caso_uso_dinheiro_territorio)
