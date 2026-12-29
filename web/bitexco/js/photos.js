// Photos of real materials for the inside of the floors (CC0, where they come from is in textures/NGUON.md).
// Furniture keeps its own colours: its photos only say where a material is lighter, darker or uneven.
// Until a photo has arrived, or if it never does, the material is simply plain.

import * as THREE from "three";
import { MAT } from "../../js/batch.js";

const FOLDER = new URL("../textures/", import.meta.url);

// ---- Furniture ----
// metres: width of the photo. contrast: how much of its light and dark is kept. relief: how uneven the surface is.
const SURFACES = {
  fabric:   { metres: 0.55, contrast: 0.7,  relief: 0.9 },
  leather:  { metres: 0.6,  contrast: 0.7,  relief: 1.6 },
  wood:     { metres: 1.1,  contrast: 1.25, relief: 1.6 },
  metal:    { metres: 0.8,  contrast: 1.3,  relief: 1.4 },
  plaster:  { metres: 1.8,  contrast: 0.8,  relief: 0.9 },
  concrete: { metres: 2.2,  contrast: 1.3,  relief: 0.9 },
  stone:    { metres: 1.4,  contrast: 0.32, relief: 0 },
};
const NAMES = Object.keys(SURFACES);
export const surfaceList = Object.values(SURFACES);

// Which of the named materials of batch.js is made of what
const MADE_OF = {
  fabric: `fabric fabricDark m3Felt m3Piping m3FeltSeat m3Linen m3LinenSoft m3Charcoal m3Ink m3InkSeat m3InkPillow m3FeltBlue m3FeltSage
    m3FeltTeal m3FeltWine m3Cloth`,
  leather: "m3Leather",
  wood: "wood woodDark woodLight m3Walnut m3Oak1 m3Oak2 m3Oak3 m3Espresso m3OakLight m3Teak m3Ebony",
  metal: "metal darkMetal m3Steel m3SteelDark m3SteelLight m3Brushed m3Brass m3Inox m3Duct m3Panel m3Fin m3Copper",
  plaster: "wall m3Laminate m3White",
  concrete: "slab m3Concrete m3Slate m3Terracotta",
  stone: "m3Stone m3Granite",
};
const byName = new Map(Object.entries(MADE_OF).flatMap(([surface, names]) => names.split(/\s+/).map((name) => [name, surface])));
const byMaterial = new Map();

// { number, metres } of the photo that belongs to a material, or null. The first one in the list has number 1.
export function surfaceOf(material) {
  if (!byMaterial.has(material)) {
    const name = Object.keys(MAT).find((key) => MAT[key] === material) ?? "";
    const dull = name.startsWith("m3Paint_") && material.roughness >= 0.9 && material.metalness < 0.05; // clothes, velvet
    const surface = byName.get(name) ?? (dull ? "fabric" : null);
    byMaterial.set(material, surface && { number: NAMES.indexOf(surface) + 1, metres: SURFACES[surface].metres });
  }
  return byMaterial.get(material);
}

// All photos of furniture on top of each other, so that one material can use every one of them.
// Red: brightness against the average, which is 0.5. Green and blue: slope of the surface, 0.5 is flat.
const SIZE = 512;
export const surfacePhotos = new THREE.DataArrayTexture(new Uint8Array(SIZE * SIZE * 4 * NAMES.length).fill(128), SIZE, SIZE, NAMES.length);
Object.assign(surfacePhotos, {
  wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter,
  generateMipmaps: true, anisotropy: 4, needsUpdate: true,
});

// ---- Floors ----
// Average colour and roughness stand in for the two photos of a floor until they are there
const FLOOR_PHOTOS = { marble: 0xd1c4b0, terrazzo: 0xdad5cf, planks: 0x9c8163, screed: 0xb8b8b8, carpet: 0x3d434f, slab: 0x565655 };
const single = (r, g, b, srgb) => {
  const texture = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
};
export const floorPhotos = Object.fromEntries(Object.entries(FLOOR_PHOTOS).map(([name, hex]) => [name, {
  color: { value: single(hex >> 16, (hex >> 8) & 255, hex & 255, true) }, relief: { value: single(128, 128, 128, false) },
}]));

// ---- Loading ----
async function picture(name) {
  const image = new Image();
  image.src = new URL(`${name}.jpg`, FOLDER);
  await image.decode();
  return image;
}

export async function loadPhotos() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const jobs = NAMES.map(async (name, i) => {
    const image = await picture(name);
    ctx.drawImage(image, 0, 0, SIZE, SIZE);
    surfacePhotos.image.data.set(ctx.getImageData(0, 0, SIZE, SIZE).data, i * SIZE * SIZE * 4);
    surfacePhotos.needsUpdate = true;
  });
  for (const [name, { color, relief }] of Object.entries(floorPhotos)) {
    for (const [uniform, file, srgb] of [[color, `floor_${name}`, true], [relief, `floor_${name}_relief`, false]]) {
      jobs.push(picture(file).then((image) => {
        const texture = new THREE.Texture(image);
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = 8;
        if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        uniform.value = texture;
      }));
    }
  }
  const lost = (await Promise.allSettled(jobs)).filter(({ status }) => status === "rejected").length;
  if (lost) console.warn(`photos.js: ${lost} photos of materials are missing in web/bitexco/textures`);
}
