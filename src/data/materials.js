export const MATERIALS = [
  { id: "copper", name: "Cobre", conductivity: 401, specificHeat: 385 },
  { id: "aluminum", name: "Alumínio", conductivity: 237, specificHeat: 900 },
  { id: "steel", name: "Aço", conductivity: 54, specificHeat: 460 },
  { id: "concrete", name: "Concreto", conductivity: 1.4, specificHeat: 880 },
  { id: "glass", name: "Vidro", conductivity: 1, specificHeat: 840 },
  { id: "brick", name: "Tijolo", conductivity: 0.72, specificHeat: 840 },
  { id: "water", name: "Água", conductivity: 0.6, specificHeat: 4186 },
  { id: "wood", name: "Madeira", conductivity: 0.13, specificHeat: 1700 },
  { id: "wool", name: "Lã mineral", conductivity: 0.04, specificHeat: 840 },
];

export const BODY_MATERIALS = MATERIALS.filter(({ id }) =>
  [
    "copper",
    "aluminum",
    "steel",
    "concrete",
    "glass",
    "water",
    "wood",
  ].includes(id),
);

export function getMaterial(id) {
  const material = MATERIALS.find((item) => item.id === id);
  if (!material) throw new RangeError("Selecione um material da lista.");
  return material;
}
