# Life image sources

Drop images here (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.avif`, `.tif`, `.tiff`).

Convert them into compile-time Game of Life grid bitmaps:

```bash
npm run life:generate
```

`npm run dev` and `npm run build` also run the generator automatically. The output is written to `src/lib/game-of-life/generated-patterns.ts`; the browser only reads those boolean rows, never the source image.
