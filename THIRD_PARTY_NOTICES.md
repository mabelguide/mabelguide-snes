# Third-party notices

Parts of this repository may be derived from other projects' source code. Their licences require
the notices below to go with that code, including in the built plugin: the build copies this file
into it.

Code ported from an MIT, BSD or CC0 project gets a section here (the project, its URL, each
derived file by its path and what it follows, then the licence text in a fenced block), and each
derived file starts with `/*! Derived from <repo> (<licence>, <copyright>) */`.
`plugin/notices.test.ts` fails on a file with that header that isn't named here. GPL code, or code
with no licence, is never ported (`.claude/rules/data-licensing.md`).

## monofuel/decompbound

<https://github.com/monofuel/decompbound>, MIT. EarthBound's packing and how its blocks are drawn, rewritten in
TypeScript from its code:

- `plugin/earthbound/unpack.ts`: the unpacker
- `plugin/earthbound/drawings.ts`: how a block is put together from tiles, colours and what is drawn over people
- `plugin/earthbound/figures.ts`: how somebody who walks about is put together from tiles
- `plugin/earthbound/foe-pictures.ts`: how an enemy's picture is put together from the squares the console draws it in

```
The MIT License (MIT)

Copyright (c) 2025 Author

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## verdite-project/super-mario-rpg-disasm

<https://github.com/verdite-project/super-mario-rpg-disasm>, MIT. How the game packs its blocks, draws a room, lays out the ground,
writes its scripts and puts a figure together, written in TypeScript from its documents:

- `plugin/super-mario-rpg/unpack.ts`: the unpacker
- `plugin/super-mario-rpg/graphics.ts`: how a room is put together from tiles, colours and layers
- `plugin/super-mario-rpg/ground.ts`: what a cell of the ground is
- `plugin/super-mario-rpg/scripts.ts`: how long each of the scripts' orders is
- `plugin/super-mario-rpg/sprites.ts`: how somebody is put together from tiles and colours

```
MIT License

Copyright (c) 2026 the tales-of-phantasia-disasm contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Ch1nguya/SecretOfMana_tools

<https://github.com/Ch1nguya/SecretOfMana_tools>, MIT. How the game puts somebody's drawing together from tiles, written in TypeScript after its tools:

- `plugin/secret-of-mana/sprites.ts`: the drawings of enemies and people

```
MIT License

Copyright (c) 2026 Ch1ngu

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
