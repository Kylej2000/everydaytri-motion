import {getStaticFiles, staticFile} from 'remotion';
import {LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, Texture} from 'three';

/** Real screenshots of the website and dashboard, in public/product. They are loaded once, before the first frame is drawn. */
const FOLDER = 'product/';
const pictures = new Map<string, Texture>();
let ready: Promise<void> | null = null;

export const asTexture = (image: HTMLImageElement | HTMLCanvasElement): Texture => {
  const t = new Texture(image);
  t.colorSpace = SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};

export const readyPictures = () =>
  (ready ??= Promise.all([
    document.fonts.ready,
    ...getStaticFiles()
      .filter((f) => f.name.startsWith(FOLDER) && /\.(png|jpe?g|webp)$/.test(f.name))
      .map(async (f) => {
        const image = new Image();
        image.src = staticFile(f.name);
        await image.decode();
        pictures.set(f.name.slice(FOLDER.length).replace(/\.\w+$/, ''), asTexture(image));
      }),
  ]).then(() => undefined));

/** A screenshot by its file name, without the ending. Missing ones stop the render: a screen is never invented. */
export const product = (name: string): Texture => {
  const t = pictures.get(name);
  if (!t) throw new Error(`There is no product picture called "${name}" in public/product`);
  return t;
};
