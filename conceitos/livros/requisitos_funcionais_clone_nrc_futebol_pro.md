# Requisitos Funcionais — App Atleta (Futebol Pro, Corrida, Caminhada & Calistenia)

Especificação de um app no estilo **Nike Run Club (NRC)** focado em levar o atleta amador ao físico ideal usando apenas um **celular simples**, com arquitetura **local-first / offline-first**:
- **App Mobile (React Native / Expo):** 100% funcional offline na rua, quadra ou em casa. Tudo que depende do PC/Node ou internet entra em uma **fila local** com status de espera.
- **Backend Local (Node.js + SQLite):** Roda no PC (mesma rede Wi-Fi). Responsável pelo processamento pesado, relatórios consolidados, análises de mapa e qualquer recurso que exija internet.
- **Dashboard Web Local:** Interface no navegador do PC para visualizar mapas de calor, evolução física e relatórios.

---

## 1. Arquitetura de Fila e Estados de Sincronização (App ↔ Node.js)

Toda atividade ou solicitação que precise do backend Node.js ou de internet **nunca bloqueia o usuário**: é salva localmente e gerenciada por uma fila com os seguintes status:

- `LOCAL_OFFLINE` — Dados salvos apenas no celular; ainda não houve tentativa de envio.
- `PENDENTE_SYNC` — Na fila aguardando o PC/Node ficar acessível na rede Wi-Fi.
- `AGUARDANDO_PROCESSAMENTO` — Enviado ao Node.js; aguardando o retorno das métricas pesadas, mapa de calor, simplificação de rota ou relatório da "IA Fake".
- `CONCLUIDO` — Processado pelo backend e informações de volta já atualizadas no celular.
- `ERRO_TENTAR_NOVAMENTE` — Falha temporária (rede caiu no meio do envio); o app mantém os dados seguros e reenvia depois.

---

## 2. Perfil Físico e Meta de Atleta

- [ ] **RF01 — Cadastro físico inicial:** Registrar peso (`kg`), altura (`cm`), idade e objetivo principal (*definição/emagrecimento*, *resistência para futebol*, *velocidade e explosão*).
- [ ] **RF02 — Cálculo local de indicadores base:** Calcular IMC e gasto calórico estimado por atividade usando a fórmula de MET ($\text{Calorias} = \text{MET} \times \text{Peso} \times \text{Duração em horas}$).
- [ ] **RF03 — Registro de evolução de peso:** Permitir lançar o peso periodicamente (ex.: 1x por semana) para cruzar com o volume de treinos. *(Salvo offline e enviado na fila para o gráfico no PC).*

---

## 3. Modo Futebol Pro (Quadra, Society e Campo)

- [ ] **RF04 — Tipo de espaço:** Permitir selecionar **Quadra (Futsal)**, **Society (Fut 7)** ou **Campo (Fut 11)**, ajustando automaticamente as faixas de velocidade e dimensões de referência.
- [ ] **RF05 — Calibração fácil dos 4 cantos:**
  - *Modo Caminhando:* ir até cada uma das 4 quinas e tocar em "Marcar Canto" (o app lê 3 segundos de GPS e tira a média para reduzir erro).
  - *Modo Satélite (opcional / requer internet ou cache de mapa):* arrastar 4 pinos sobre a imagem de satélite das linhas do campo/quadra.
- [ ] **RF06 — Reuso automático de locais salvos:** Salvar cada quadra/campo como template no SQLite. Ao abrir o app a menos de `~100m` de um local salvo, sugerir automaticamente usar aquela calibração.
- [ ] **RF07 — Coleta de alta frequência + Acelerômetro:** Gravar GPS (`~1s / 2m`, descartando `accuracy > 15m`) e dados do acelerômetro (`expo-sensors`) para captar arrancadas curtas, freadas e mudanças bruscas de direção.
- [ ] **RF08 — Controles de partida:** Iniciar, pausar, retomar e finalizar marcando períodos (1º tempo / intervalo / 2º tempo).

---

## 4. Modos Corrida e Caminhada (Estilo Nike Run Club)

- [ ] **RF09 — Modo Corrida (`run`):** Gravação GPS (`~1–2s / 5m`) com cálculo em tempo real de pace atual, pace médio, distância, elevação e **splits por km**.
- [ ] **RF10 — Modo Caminhada (`walk`):** Gravação econômica (`~4s / 8m`) com filtro para descartar ruído quando parado, focada em distância, tempo ativo, calorias e elevação.
- [ ] **RF11 — Marcadores manuais (Caminhada):** Permitir adicionar pontos de interesse rápidos (nota curta) nas coordenadas atuais durante o trajeto.
- [ ] **RF12 — Tela de resumo pós-treino (Offline):** Exibir card estilo NRC com distância, tempo, pace/velocidade, calorias e status da fila (`Aguardando backend para gerar rota otimizada e relatório`).

---

## 5. Rotina de Exercícios em Casa (Peso do Corpo / Calistenia)

- [ ] **RF13 — Biblioteca offline de treinos sem equipamento:** Rotinas prontas divididas por foco:
  - *Core e Estabilidade* (prancha, canoinha, elevação de pernas);
  - *Força de Pernas e Explosão* (agachamento, afundo, salto, panturrilha);
  - *Superiores e Resistência* (flexões, mergulho em cadeira/banco);
  - *Mobilidade e Recuperação Pós-Jogo* (alongamentos dinâmicos e estáticos).
- [ ] **RF14 — Execução guiada:** Cronômetro/timer integrado de execução e descanso com checklist de séries e progresso de nível (*Iniciante → Intermediário → Atleta*).
- [ ] **RF15 — Registro de esforço:** Ao finalizar, salvar percepção de esforço (`Fácil / Médio / Difícil`) e adicionar o treino na fila como atividade (`mode: 'workout'`).

---

## 6. "IA Fake" — Motor de Regras, Notificações e Relatórios

- [ ] **RF16 — Avisos em tempo real (Offline / Texto ou Voz via `expo-speech`):**
  - *Corrida:* *"Quilômetro 2 concluído em 5:12. Você está 8s mais rápido que o anterior!"*
  - *Caminhada:* *"30 minutos ativos e cerca de 180 kcal queimadas."*
  - *Futebol (intervalo):* *"1º tempo finalizado: 2,4 km rodados e 6 sprints. Hora de hidratar!"*
- [ ] **RF17 — Feedback pós-treino (comparativo rápido):** Regras locais no app comparando o treino atual com a média recente (ou sinalizando que o relatório completo chegará após sincronizar com o Node).
- [ ] **RF18 — Relatório Semanal Inteligente (Processado no Node.js):** Ao sincronizar, o backend gera e devolve ao app o diagnóstico completo: volume total, balanço calórico, evolução do físico e equilíbrio entre cardio/futebol e calistenia.

---

## 7. Checklist de Responsabilidades (O que fica no App vs. Backend Node.js / Internet)

Use este checklist para saber exatamente onde cada função "legal" deve rodar:

### ✅ Roda 100% no App (Offline, na hora)
- [ ] Gravação de GPS em segundo plano + acelerômetro (Futebol, Corrida, Caminhada).
- [ ] Calibração dos 4 cantos no modo **Caminhando** e reuso de campos salvos.
- [ ] Execução de rotinas de calistenia com timer e checklist.
- [ ] Cálculo básico de distância, tempo, pace, IMC e calorias estimadas (MET).
- [ ] Notificações de voz/texto simples durante o treino ("IA Fake" básica).
- [ ] Gerenciamento da **fila local (SQLite)** com status de espera (`PENDENTE_SYNC`, `AGUARDANDO_PROCESSAMENTO`).

### 🖥️ Fica sempre no Backend Node.js (App envia para a fila e aguarda retorno)
- [ ] **Processamento pesado de Futebol:** suavização de ruído do GPS (média móvel / filtro de Kalman), contagem precisa de sprints, zonas de velocidade (Z1–Z5), metros por minuto (`m/min`) e projeção geométrica 2D (homografia) nos 4 cantos para gerar o **Mapa de Calor** e a **Posição Média**.
- [ ] **Análise de fadiga:** comparação de rendimento entre os primeiros 15 min e os últimos 15 min de jogo (e 1º vs. 2º tempo).
- [ ] **Simplificação de rotas (Corrida/Caminhada):** aplicação do algoritmo Douglas-Peucker (`@turf/simplify`) para renderização leve.
- [ ] **Mapa acumulado da cidade ("Ruas exploradas"):** sobreposição de todas as caminhadas e corridas registradas.
- [ ] **Relatórios consolidados da "IA Fake":** comparação histórica profunda, análise de evolução de peso vs. treinos e recomendações semanais.
- [ ] **Exportação de arquivos:** geração de `.gpx` e `.json` para backup ou uso externo.

### 🌐 Recursos que exigem Internet (Centralizados no Backend Node.js)
- [ ] **Download/cache de imagens de satélite e mapas** (ex.: tiles do OpenStreetMap / satélite) para o modo de calibração por mapa e visualização de rotas.
- [ ] **Geocodificação reversa (nome da rua/bairro):** descobrir automaticamente o nome do bairro/rua onde foi a corrida ou caminhada usando as coordenadas GPS.
- [ ] **Dados de clima históricos (opcional):** consultar temperatura/umidade no momento do treino para cruzar com a queda de rendimento.
- [ ] **Backup em nuvem (opcional no futuro):** enviar um snapshot do SQLite do PC para o Google Drive/S3 apenas quando o PC estiver online.

---

## 8. Dica de Rede Local
- Configure um **IP estático (reserva DHCP)** no roteador para o PC, ou faça o terminal do Node.js imprimir um **QR Code** com `http://<ip-local>:<porta>` para o app conectar sem precisar digitar IP.