# 🎵 Guia de Áudio - GemCave

Este documento descreve toda a estrutura de áudio necessária para o **GemCave**. Atualmente, o motor do jogo (Phaser) está configurado apenas para a parte visual, então você precisará providenciar os arquivos abaixo para dar vida ao jogo.

---

## 📂 Onde colocar os arquivos?

Para que o jogo encontre os sons facilmente, crie a seguinte pasta no seu projeto:
`public/assets/audio/`

> [!NOTE]
> Usar a pasta `public` permite que o Phaser carregue os arquivos diretamente via URL, o que é o padrão mais estável para desenvolvimento web.

---

## 📑 Listagem de Sons Necessários

### 1. Trilhas Sonoras (Músicas)
Recomendado usar formato `.mp3` com bitrate de 128kbps ou 192kbps.

| Nome do Arquivo | Descrição | Onde toca? |
| :--- | :--- | :--- |
| `music_menu.mp3` | Uma música misteriosa e convidativa. | Telas de Menu, Seleção de Personagem e Dificuldade. |
| `music_game.mp3` | Uma trilha rítmica e tensa de exploração. | Durante a partida (gameplay). |
| `music_victory.mp3` | Uma fanfarra curta de sucesso. | Tela de "Level Complete". |

### 2. Efeitos Sonoros (SFX)
Recomendado usar formatos `.wav` (curtos) ou `.mp3`.

#### Movimentação e Escavação
*   `sfx_walk.mp3`: Som de passos abafados na terra.
*   `sfx_dig.mp3`: Som de terra sendo cavada ou removida.

#### Física e Perigos
*   `sfx_rock_fall.mp3`: Um som de deslizamento ou início de queda.
*   `sfx_rock_thud.mp3`: Impacto pesado da pedra no chão.
*   `sfx_explosion.mp3`: Explosão da dinamite ou monstro morrendo.

#### Coleta e Itens
*   `sfx_collect_gem.mp3`: Um "plim" agudo e satisfatório para as joias.
*   `sfx_collect_item.mp3`: Som de power-up (vida ou picareta).
*   `sfx_exit_open.mp3`: Som de porta de pedra se abrindo (quando coleta as joias necessárias).

#### Estado do Jogador
*   `sfx_death.mp3`: Som de esmagamento seguido por um efeito de "derrota".
*   `sfx_time_low.mp3`: Um bipe de alerta quando faltam 30 segundos.

---

## 🛠️ Como configurar no Código (Resumo para o Desenvolvedor)

Quando você tiver os arquivos, a implementação seguirá este padrão no Phaser:

### Passo 1: Carregamento (`BootScene.ts`)
```typescript
this.load.audio('gem_collect', 'assets/audio/sfx_collect_gem.mp3');
this.load.audio('theme', 'assets/audio/music_game.mp3');
```

### Passo 2: Execução (`GameScene.ts`)
```typescript
this.sound.play('gem_collect', { volume: 0.5 });
```

---

## 💡 Dicas de Formato
*   **Web-Ready**: Sempre que possível, forneça os arquivos tanto em `.mp3` quanto em `.ogg`. O Phaser consegue escolher o melhor formato baseado no navegador do jogador automaticamente.
*   **Loops**: Para as músicas, garanta que o arquivo termine de uma forma que reinicie suavemente.
*   **Volume**: Tente normalizar o volume de todos os efeitos sonoros para que um não fique muito mais alto que o outro.

---

> [!TIP]
> Existem sites como o **ZapSplat** ou **OpenGameArt** onde você pode encontrar sons de "8-bit excavation", "boulder crash" ou "gem pick up" gratuitamente para testar!
