# 🎵 Sistema de Áudio - GemCave

Este documento descreve o sistema de áudio implementado no **GemCave**. Todo o áudio é **gerado proceduralmente via Web Audio API** — nenhum arquivo externo é necessário.

---

## ⚙️ Arquitetura

O sistema vive em `src/game/SoundManager.ts` e é um **singleton estático** acessível de qualquer parte do projeto:

```ts
import { SoundManager } from '../game/SoundManager'

SoundManager.init()           // inicializa o AudioContext
SoundManager.playGameMusic()  // toca a música do jogo
SoundManager.playStep()       // toca o SFX de passo
```

### Como funciona internamente
- **Web Audio API (`AudioContext`)** gera todos os sons em tempo real via osciladores e buffers de ruído
- **`ChiptunePlayer`** agenda sequências de notas musicais em loop usando `OscillatorNode` + `setTimeout`
- **Howler.js** (já instalado) é usado para gerenciar o volume global de SFX
- Nenhum arquivo de áudio em disco — tudo é sintetizado no código

> O `AudioContext` é inicializado de forma lazy na primeira interação do usuário, respeitando a política de autoplay dos navegadores.

---

## 🎼 Músicas

| Método | Descrição | Duração / Loop |
| :--- | :--- | :--- |
| `playMenuMusic()` | Tema do menu — aventura animada, mi maior | ~8s, loop infinito |
| `playGameMusic()` | Tema da fase — caverna tensa, lá menor | ~10s, loop infinito |
| `playGameOverMusic()` | Game Over — sequência descendente dramática | reprodução única |
| `playLevelCompleteMusic()` | Vitória — fanfarra em dó maior | reprodução única |
| `stopMusic()` | Para toda música imediatamente | — |

### Onde cada música toca

| Tela / Evento | Música |
| :--- | :--- |
| Menu, Seleção de Personagem/Dificuldade | `playMenuMusic()` |
| Início da fase (GameScene) | `playGameMusic()` |
| Overlay de Game Over | `playGameOverMusic()` |
| Overlay de Level Complete | `playLevelCompleteMusic()` |
| Retorno ao menu a partir de qualquer overlay | `playMenuMusic()` |

---

## � Efeitos Sonoros (SFX)

### Movimentação e mineração

| Método | Trigger | Descrição |
| :--- | :--- | :--- |
| `playStep()` | Andar (throttle 150ms) | Passo suave no chão |
| `playMineDirt()` | Escavar terra | Escavação de terra |
| `playPickaxe()` | Usar picareta dourada | Impacto metálico |
| `playBreakRock()` | Quebrar rocha | Estalo de pedra |
| `playPushRock()` | Empurrar pedra | Rolamento de pedra |
| `playRockFall()` | Pedra caindo (throttle 100ms) | Impacto pesado |

### Coleta de itens

| Método | Trigger | Descrição |
| :--- | :--- | :--- |
| `playCollectDiamond()` | Coletar diamante | Tinido cristalino agudo |
| `playCollectEmerald()` | Coletar esmeralda | Tinido suave médio |
| `playCollectRuby()` | Coletar rubi | Tinido grave |
| `playCollectLife()` | Coletar vida extra | Jingle positivo de 3 notas |
| `playCollectDynamite()` | Coletar dinamite | Tom grave de alerta |
| `playCollectGoldenPickaxe()` | Coletar picareta dourada | Fanfarra de 2 notas |
| `playExitOpen()` | Saída da fase aberta | Sequência mágica ascendente |

### Combate e perigos

| Método | Trigger | Descrição |
| :--- | :--- | :--- |
| `playDynamitePlace()` | Colocar dinamite | Tom de beep grave |
| `playExplosion()` | Explosão (80ms delay) | Ruído de explosão filtrado |
| `playPlayerDeath()` | Jogador esmagado | Descida dramática + ruído |
| `playMonsterSpawn()` | Monstro ativado / sai da gaiola | Tom sinistro |
| `playMonsterNearby()` | Monstro a ≤8 tiles do jogador | Pulso de alerta |

### Interface

| Método | Trigger | Descrição |
| :--- | :--- | :--- |
| `playMenuClick()` | Botões secundários / voltar | Clique leve |
| `playMenuSelect()` | Confirmação / iniciar fase | Clique mais alto |
| `playTimerWarning()` | Timer ≤ 10 segundos | Bip de urgência |
| `playPause()` | Pausar jogo | Tom descendente |
| `playResume()` | Retomar jogo | Tom ascendente |

---

## 🔧 API de Volume

```ts
SoundManager.setMusicVolume(0.5)  // 0.0 a 1.0
SoundManager.setSfxVolume(0.8)    // 0.0 a 1.0
SoundManager.setMuted(true)       // muta tudo
SoundManager.getMusicVolume()     // retorna volume atual da música
```

---

## 📑 Arquivos modificados

| Arquivo | Alteração |
| :--- | :--- |
| `src/game/SoundManager.ts` | **NOVO** — sistema completo de áudio |
| `src/game/scenes/GameScene.ts` | Import + 20+ chamadas de SFX/música |
| `src/components/MenuScreen.tsx` | Import + música do menu + sons dos botões |
| `src/components/Overlays.tsx` | Import + músicas de game over/vitória + sons dos botões |

> Nenhuma lógica de jogo foi alterada — apenas chamadas de áudio foram adicionadas.
