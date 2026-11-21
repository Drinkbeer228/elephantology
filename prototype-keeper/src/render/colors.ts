/**
 * Цветовая палитра рендера (числовые RGB для Phaser).
 * Базовые цвета ТЗ:
 * фон #E8E4DA, плашки #F4F1EA, контур #2C302E,
 * шалфей #2E5A44, терракота #C86D51, акцент Слоновника #A96B3B.
 */
export const COL = {
  SAND: 0xe8e4da,
  CREAM: 0xf4f1ea,
  INK: 0x2c302e,
  SAGE: 0x2e5a44,
  TERRACOTTA: 0xc86d51,
  OCHRE: 0xa96b3b,

  // Земля, трава, помещения
  GRASS_BASE: 0xc8cfa8,
  GRASS_PATCH: 0xb9c497,
  EARTH_PATH: 0xd9cbb4,
  DUST_PIT: 0xc9b18f,
  DUST_RIM: 0xb59a74,
  WATER_DEEP: 0x5c8984,
  WATER_SHALLOW: 0x7ba59e,
  WATER_FOAM: 0xe2efe9,
  BARN_FLOOR: 0xdad5ca,
  BEDDING: 0xdccaa4,
  BEDDING_STRAW: 0xcab281,
  TILE_FLOOR: 0xe7e3da,
  CONCRETE_FLOOR: 0xcfcac0,
  SCREED_FLOOR: 0xd7d2c8,
  GRAVEL_FLOOR: 0xd4ccbe,

  // Архитектура (3/4 фасады и крыша)
  WALL_TOP: 0xebe6dc,
  WALL_FACE: 0xc7bfb1,
  WALL_SHADOW: 0x9e978b,
  FENCE_POST: 0x6f5741,
  FENCE_RAIL: 0x8f7257,
  STEEL_STALL: 0x5d6764,
  STEEL_LIGHT: 0x86928e,
  GATE_OPEN: 0x2e5a44,
  GATE_CLOSED: 0xa96b3b,
  ROOF_MAIN: 0x8c5633,
  ROOF_RIDGE: 0xa96b3b,
  ROOF_TRIM: 0x5c3923,

  // Предметы и природа
  WOOD: 0x8a613c,
  WOOD_DARK: 0x654529,
  HAY: 0xd9b86c,
  HAY_DARK: 0xb89347,
  DUNG: 0x66503c,
  TREE_CANOPY: 0x467255,
  TREE_LIGHT: 0x628f6c,
  APPLE: 0xc86d51,

  // Слониха Одри
  ELEPHANT_HIDE: 0x7a7e7b,
  ELEPHANT_DARK: 0x5e6260,
  ELEPHANT_LIGHT: 0x969a96,
  ELEPHANT_DUST: 0xb59e80,
  ELEPHANT_EAR_INNER: 0x9b8982,

  // Люди
  SKIN: 0xe9c4a6,
  PLAYER_SHIRT: 0x2e5a44,
  TARANIN_SHIRT: 0xa96b3b,
  KEEPER_SHIRT: 0x587265,
  VERA_COAT: 0xf4f1ea,
  PANTS: 0x464b49,
  CAT: 0xc87d4b,
} as const;
