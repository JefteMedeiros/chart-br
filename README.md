## chart-br ##

Chart BR é um projeto pensado em utilizar a distribuição gratuita de cartas da plataforma AISWEB para uso em simuladores de voo. O objetivo é que dentro do próprio simulador, o usuário tenha acesso as cartas e informações meteorológicas necessárias para o voo, sem a necessidade de acesso ao navegador fora do simulador.

Outras funcionalidades deverão existir no escopo deste projeto, como a localização da aeronave aparecendo em tempo real nas cartas, com base em informações do SDK do simulador e referenciamento nas próprias cartas.

## Credenciais da AISWEB

Este repositório não inclui credenciais de acesso à AISWEB. Para executar sua própria cópia, você precisa obter sua própria chave de API junto à AISWEB e configurar as variáveis `AiswebOptions__ApiKey` e `AiswebOptions__ApiPass` (veja `apps/backend/.env.example`).

As cartas e informações meteorológicas são fornecidas pela AISWEB e estão sujeitas aos termos dela. A licença deste projeto cobre apenas o código.

## Licença

Este projeto é distribuído sob a [PolyForm Noncommercial License 1.0.0](LICENSE). Você pode usar, clonar, modificar e compartilhar o código para fins não comerciais. O uso comercial não é permitido, mesmo que a sua chave da AISWEB autorize uso comercial dos dados.

O código-fonte é aberto para consulta e modificação, mas, por causa da restrição de uso comercial, esta não é uma licença "open source" segundo a definição da OSI.
