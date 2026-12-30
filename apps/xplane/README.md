# Chart BR para X-Plane

Plugin nativo em C++ para X-Plane 11 e 12. Esta primeira versão só abre uma janela com latitude, longitude e proa verdadeira da aeronave.

## Preparar o Mac

```bash
xcode-select --install   # dispensável se o Xcode já estiver instalado
brew install cmake ninja
```

O SDK do X-Plane e as bibliotecas da interface são baixados pelo CMake na primeira configuração.

## Compilar e testar

```bash
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build
ctest --test-dir build --output-on-failure
```

## Ver a janela no Mac, sem o X-Plane

```bash
open "dist/Chart BR Preview.app"
```

O app mostra o ADC de SBGR com um avião simulado percorrendo as pistas. A carta é uma cópia fixa de exemplo (AIRAC 2605A1), só para simulação. A interface fica em `assets/ui/` (RML e RCSS, parecidos com HTML e CSS); depois de editar, rode `cmake --build build` e abra de novo. Esta interface ainda não faz parte do plugin, que por enquanto usa o texto padrão do X-Plane.

## Instalar no X-Plane

1. Copie a pasta `dist/ChartBR` para `X-Plane/Resources/plugins/`.
2. Abra o simulador e carregue um voo.
3. Use o menu **Plugins → Chart BR → Mostrar/ocultar janela**.

O build feito no Mac só funciona no X-Plane para Mac. Windows e Linux precisam de um build próprio. Se o plugin não aparecer, procure por `Chart BR` no `Log.txt`, na pasta do X-Plane.
