# UI kit

Small components built on [Radix UI](https://www.radix-ui.com) primitives or on
adapted [ReactBits](https://reactbits.dev) components. The Radix ones' styling is
adapted from [Tailus UI React](https://github.com/Tailus-UI/ui.tailus.io), ported
from Tailwind v3 and `@tailus/themer` to Tailwind v4. Everything is themed with the
tokens in `src/index.css`. Use these tokens (`bg-surface`, `text-title`,
`border-line`, …) rather than raw colours, so light and dark mode keep working.

Tailus UI React is MIT licensed:

    MIT License
    Copyright (c) 2024 Tailus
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

## ReactBits

`reactbits/` holds adapted copies from [ReactBits](https://github.com/DavidHDev/react-bits)
by David Haz. They are under MIT + Commons Clause, not this repo's MIT license: see
`reactbits/LICENSE.md`. Each file's header lists its source and our changes.

Use the wrappers in this folder, not the copies. Pass tokens, not raw colours.
Anything that draws on a canvas gets its colours from `useResolvedColors`. Every
copy must respect reduced motion by itself, because the rule in `src/index.css`
only covers CSS.
