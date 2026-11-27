# Barbearia Santos — MVP de desenvolvimento

Painel web inicial em React + Vite. A agenda foi evoluída com cálculo de disponibilidade pela duração real dos serviços.

## Rodar localmente

1. Instale Node.js 18 ou superior.
2. No terminal, entre na pasta do projeto.
3. Execute `npm install`.
4. Execute `npm run dev` e abra o endereço local exibido pelo Vite.

## Agenda inteligente incluída

- Seleção de vários serviços no mesmo atendimento; duração e preço são somados.
- Sugestões de início em intervalos de 10 minutos.
- Bloqueio de sobreposição com atendimentos e bloqueios manuais.
- Expediente configurável (abertura, fechamento, intervalo e dias de funcionamento).
- Folga por data e bloqueios por horário com motivo.
- Cancelamento libera novamente o horário.
- Os dados desta versão ficam no `localStorage` do navegador.

## Testar o motor de horários

Execute `node test-scheduler.mjs`. O teste cobre conversão de horário, conflito, intervalo, fechamento e busca de horários livres.

## Limitações importantes

Esta ainda é uma versão local de desenvolvimento, sem login, sincronização entre dispositivos, banco de dados ou publicação. Não use como agenda oficial até conectarmos o backend e validarmos o fluxo em produção. Os preços e durações iniciais são exemplos editáveis e devem ser conferidos pelo proprietário.
