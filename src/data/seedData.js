/**
 * Datos semilla reales de Casa Aura Café.
 * Incluye el menú completo (77 productos), modificadores rápidos, mesas,
 * inventario inicial, roles por PIN y métricas base para el Dashboard Gerencial.
 */

export const ROLES = {
  MESERO: {
    id: 'MESERO',
    pin: '1111',
    nombre: 'Mesero',
    usuario: 'Mesero en Turno',
    descripcion: 'Mapa de Mesas y Toma de Pedidos',
    permisos: ['mesas', 'pedidos'],
    defaultTab: 'mesas',
    color: 'bg-[#2B5B84]',
    badge: 'bg-[#2B5B84]/12 text-[#2B5B84]',
  },
  GERENCIA: {
    id: 'GERENCIA',
    pin: '2222',
    nombre: 'Gerencia',
    usuario: 'Gerencia General',
    descripcion: 'Dashboard, Inventario y Mapa de Mesas',
    permisos: ['dashboard', 'inventario', 'mesas', 'pedidos'],
    defaultTab: 'dashboard',
    color: 'bg-[#2E7D5B]',
    badge: 'bg-[#2E7D5B]/12 text-[#2E7D5B]',
  },
  MASTER: {
    id: 'MASTER',
    pin: '3333',
    nombre: 'Admin / Master',
    usuario: 'Administrador Master',
    descripcion: 'Acceso Total y Gestión de Menú',
    permisos: ['dashboard', 'mesas', 'pedidos', 'cocina', 'barra', 'caja', 'inventario', 'menu'],
    defaultTab: 'dashboard',
    color: 'bg-[#B86B3B]',
    badge: 'bg-[#B86B3B]/15 text-[#9A5328]',
  },
  COCINA: {
    id: 'COCINA',
    pin: '4444',
    nombre: 'Cocina',
    usuario: 'Monitor Cocina',
    descripcion: 'KDS Exclusivo de Cocina',
    permisos: ['cocina'],
    defaultTab: 'cocina',
    color: 'bg-[#C53030]',
    badge: 'bg-[#C53030]/12 text-[#C53030]',
  },
  BARRA: {
    id: 'BARRA',
    pin: '5555',
    nombre: 'Barra',
    usuario: 'Monitor Barra',
    descripcion: 'KDS Exclusivo de Barra',
    permisos: ['barra'],
    defaultTab: 'barra',
    color: 'bg-[#5B4B8A]',
    badge: 'bg-[#5B4B8A]/12 text-[#5B4B8A]',
  },
  CAJA: {
    id: 'CAJA',
    pin: '6666',
    nombre: 'Caja',
    usuario: 'Cajero en Turno',
    descripcion: 'Módulo de Caja y Cobro',
    permisos: ['caja'],
    defaultTab: 'caja',
    color: 'bg-[#1F1915]',
    badge: 'bg-[#1F1915]/10 text-[#1F1915]',
  },
};

export const PIN_TO_ROLE = Object.values(ROLES).reduce((acc, role) => {
  acc[role.pin] = role;
  return acc;
}, {});

/**
 * Perfiles individuales del equipo de Casa Aura Café.
 * Permite asignar nombre real, rol, turno (mañana/tarde/ambos) y PIN único de 4 dígitos.
 * Editable por el rol MASTER desde "Menú y Precios -> Equipo / PINs".
 */
export const INITIAL_USERS = [
  // Meseros turno Mañana (2)
  { id: 'u-m1', nombre: 'Sofía (Mesera)', rol: 'MESERO', turno: 'mañana', pin: '1111', activo: true },
  { id: 'u-m2', nombre: 'Mateo (Mesero)', rol: 'MESERO', turno: 'mañana', pin: '1112', activo: true },
  // Meseros turno Tarde (3)
  { id: 'u-t1', nombre: 'Valeria (Mesera)', rol: 'MESERO', turno: 'tarde', pin: '1113', activo: true },
  { id: 'u-t2', nombre: 'Diego (Mesero)', rol: 'MESERO', turno: 'tarde', pin: '1114', activo: true },
  { id: 'u-t3', nombre: 'Camila (Mesera)', rol: 'MESERO', turno: 'tarde', pin: '1115', activo: true },
  // Otros roles
  { id: 'u-ger', nombre: 'Gerencia General', rol: 'GERENCIA', turno: 'ambos', pin: '2222', activo: true },
  { id: 'u-mas', nombre: 'Administrador Master', rol: 'MASTER', turno: 'ambos', pin: '3333', activo: true },
  { id: 'u-coc', nombre: 'Monitor Cocina', rol: 'COCINA', turno: 'ambos', pin: '4444', activo: true },
  { id: 'u-bar', nombre: 'Monitor Barra', rol: 'BARRA', turno: 'ambos', pin: '5555', activo: true },
  { id: 'u-caj', nombre: 'Cajero en Turno', rol: 'CAJA', turno: 'ambos', pin: '6666', activo: true },
];

export const BUTTON_COLOR_PRESETS = [
  { id: 'amber', label: 'Ámbar', bg: '#FDF3E7', border: '#E8C391', accent: '#B86B3B' },
  { id: 'sage', label: 'Salvia', bg: '#EDF6F1', border: '#A7D3BA', accent: '#2E7D5B' },
  { id: 'slate', label: 'Azul Pizarra', bg: '#EEF4FA', border: '#ABC7DF', accent: '#2B5B84' },
  { id: 'rose', label: 'Rosa Suave', bg: '#FCEFF1', border: '#E8BAC2', accent: '#B0465A' },
  { id: 'plum', label: 'Ciruela', bg: '#F4F0FA', border: '#C9BBE0', accent: '#5B4B8A' },
  { id: 'espresso', label: 'Espresso', bg: '#F3EEE9', border: '#C9B9AA', accent: '#4A382C' },
  { id: 'honey', label: 'Miel', bg: '#FEF8E6', border: '#EBD185', accent: '#A67911' },
  { id: 'terracotta', label: 'Terracota', bg: '#FBEFE9', border: '#E5B6A0', accent: '#A94F2A' },
  { id: 'teal', label: 'Turquesa', bg: '#EBF6F7', border: '#A2CFD4', accent: '#1F6F78' },
  { id: 'berry', label: 'Frutos Rojos', bg: '#F9EDF4', border: '#DFB3CE', accent: '#8F366A' },
];

export const CATEGORY_COLORS = {
  'Para Empezar': 'amber',
  'Huevos': 'honey',
  "Pa' Que Amarre": 'terracotta',
  'Sándwiches y Tortas': 'espresso',
  'Ensaladas': 'sage',
  'Crepas Dulces': 'rose',
  'Crepas Saladas': 'slate',
  'Waffles': 'amber',
  'Café': 'espresso',
  'Chocolates y Tés': 'honey',
  'Especialidades': 'plum',
  'Fríos y Frappés': 'teal',
  'Jugoterapia y Aguas': 'sage',
  'Postres': 'berry',
};

export function getColorStyle(colorId) {
  return (
    BUTTON_COLOR_PRESETS.find((c) => c.id === colorId) || BUTTON_COLOR_PRESETS[0]
  );
}

const p = (id, nombre, precio, categoria, horario, area, extra = {}) => ({
  id,
  nombre,
  precio,
  categoria,
  horario, // 'mañana' | 'tarde' | 'ambos'
  area, // 'COCINA' | 'BARRA' | 'SIN_IMPRESION'
  color: extra.color || CATEGORY_COLORS[categoria] || 'amber',
  activo: extra.activo !== undefined ? extra.activo : true,
  costoEstimado: extra.costoEstimado ?? Math.round(precio * 0.34),
});

export const INITIAL_MENU = [
  // ================= MAÑANA (COCINA) =================
  // Para Empezar
  p('m-pe-1', 'Bowl de Fruta', 65, 'Para Empezar', 'mañana', 'COCINA', { costoEstimado: 24 }),
  p('m-pe-2', 'Pan Francés', 70, 'Para Empezar', 'mañana', 'COCINA', { costoEstimado: 22 }),
  p('m-pe-3', 'Toast Aura', 105, 'Para Empezar', 'mañana', 'COCINA', { costoEstimado: 36 }),
  p('m-pe-4', 'Chía Pudding', 60, 'Para Empezar', 'mañana', 'COCINA', { costoEstimado: 20 }),
  p('m-pe-5', 'Hot Cakes o Waffles', 95, 'Para Empezar', 'mañana', 'COCINA', { costoEstimado: 30 }),
  p('m-pe-6', 'Pan Tradicional', 16, 'Para Empezar', 'mañana', 'COCINA', { costoEstimado: 6 }),

  // Huevos
  p('m-hu-1', 'Huevos Revueltos', 90, 'Huevos', 'mañana', 'COCINA', { costoEstimado: 28 }),
  p('m-hu-2', 'Huevos Rancheros', 105, 'Huevos', 'mañana', 'COCINA', { costoEstimado: 34 }),
  p('m-hu-3', 'Desayuno Americano', 155, 'Huevos', 'mañana', 'COCINA', { costoEstimado: 58 }),

  // Pa' Que Amarre
  p('m-pq-1', 'Enchiladas de Jitomate', 100, "Pa' Que Amarre", 'mañana', 'COCINA', { costoEstimado: 32 }),
  p('m-pq-2', 'Enchiladas Verdes', 100, "Pa' Que Amarre", 'mañana', 'COCINA', { costoEstimado: 33 }),
  p('m-pq-3', 'Enchiladas Aura Pollo', 120, "Pa' Que Amarre", 'mañana', 'COCINA', { costoEstimado: 42 }),
  p('m-pq-4', 'Enchiladas Aura Cecina', 135, "Pa' Que Amarre", 'mañana', 'COCINA', { costoEstimado: 59 }),
  p('m-pq-5', 'Enchiladas Suizas', 135, "Pa' Que Amarre", 'mañana', 'COCINA', { costoEstimado: 52 }),
  p('m-pq-6', 'Chilaquiles de Jitomate', 100, "Pa' Que Amarre", 'mañana', 'COCINA', { costoEstimado: 31 }),
  p('m-pq-7', 'Chilaquiles Verdes', 100, "Pa' Que Amarre", 'mañana', 'COCINA', { costoEstimado: 32 }),
  p('m-pq-8', 'Burrito Aura', 90, "Pa' Que Amarre", 'mañana', 'COCINA', { costoEstimado: 30 }),
  p('m-pq-9', 'Burrito de Choriqueso', 110, "Pa' Que Amarre", 'mañana', 'COCINA', { costoEstimado: 41 }),
  p('m-pq-10', 'Molletes', 95, "Pa' Que Amarre", 'mañana', 'COCINA', { costoEstimado: 29 }),

  // Sándwiches y Tortas
  p('m-st-1', 'Sándwich Pollo y Pimiento', 125, 'Sándwiches y Tortas', 'mañana', 'COCINA', { costoEstimado: 44 }),
  p('m-st-2', 'Breakfast Sándwich', 115, 'Sándwiches y Tortas', 'mañana', 'COCINA', { costoEstimado: 40 }),
  p('m-st-3', 'Club Sándwich', 120, 'Sándwiches y Tortas', 'mañana', 'COCINA', { costoEstimado: 42 }),
  p('m-st-4', 'Torta de Milanesa', 125, 'Sándwiches y Tortas', 'mañana', 'COCINA', { costoEstimado: 46 }),
  p('m-st-5', 'Torta Jamón y Salchicha', 110, 'Sándwiches y Tortas', 'mañana', 'COCINA', { costoEstimado: 38 }),
  p('m-st-6', 'Torta Cubana', 145, 'Sándwiches y Tortas', 'mañana', 'COCINA', { costoEstimado: 63 }),

  // Ensaladas
  p('m-en-1', 'Ensalada César', 135, 'Ensaladas', 'mañana', 'COCINA', { costoEstimado: 46 }),
  p('m-en-2', 'Ensalada Panela', 125, 'Ensaladas', 'mañana', 'COCINA', { costoEstimado: 44 }),
  p('m-en-3', 'Ensalada Cabra', 155, 'Ensaladas', 'mañana', 'COCINA', { costoEstimado: 68 }),

  // ================= TARDE (COCINA) =================
  // Crepas Dulces
  p('t-cd-1', 'Crepa Frutos del Bosque', 75, 'Crepas Dulces', 'tarde', 'COCINA', { costoEstimado: 28 }),
  p('t-cd-2', 'Crepa Nutella Lovers', 85, 'Crepas Dulces', 'tarde', 'COCINA', { costoEstimado: 32 }),
  p('t-cd-3', 'Crepa Dulce Antojo', 75, 'Crepas Dulces', 'tarde', 'COCINA', { costoEstimado: 25 }),
  p('t-cd-4', 'Crepa Dulce Fantasía', 95, 'Crepas Dulces', 'tarde', 'COCINA', { costoEstimado: 35 }),

  // Crepas Saladas
  p('t-cs-1', 'Crepa Deli Chipotle', 115, 'Crepas Saladas', 'tarde', 'COCINA', { costoEstimado: 41 }),
  p('t-cs-2', 'Crepa Tres Quesos Clásica', 115, 'Crepas Saladas', 'tarde', 'COCINA', { costoEstimado: 44 }),
  p('t-cs-3', 'Crepa Italiana Especial', 135, 'Crepas Saladas', 'tarde', 'COCINA', { costoEstimado: 54 }),
  p('t-cs-4', 'Crepa Mexicana', 125, 'Crepas Saladas', 'tarde', 'COCINA', { costoEstimado: 45 }),

  // Waffles
  p('t-wa-1', 'Waffles con Helado', 115, 'Waffles', 'tarde', 'COCINA', { costoEstimado: 38 }),

  // ================= TODO EL DÍA (BARRA) =================
  // Café
  p('b-ca-1', 'Expreso Sencillo', 35, 'Café', 'ambos', 'BARRA', { costoEstimado: 8 }),
  p('b-ca-2', 'Expreso Doble', 45, 'Café', 'ambos', 'BARRA', { costoEstimado: 12 }),
  p('b-ca-3', 'Cortado', 40, 'Café', 'ambos', 'BARRA', { costoEstimado: 11 }),
  p('b-ca-4', 'Bombón', 50, 'Café', 'ambos', 'BARRA', { costoEstimado: 15 }),
  p('b-ca-5', 'Cappuccino Clásico', 50, 'Café', 'ambos', 'BARRA', { costoEstimado: 14 }),
  p('b-ca-6', 'Cappuccino de Sabor', 60, 'Café', 'ambos', 'BARRA', { costoEstimado: 19 }),
  p('b-ca-7', 'Latte Clásico', 60, 'Café', 'ambos', 'BARRA', { costoEstimado: 17 }),
  p('b-ca-8', 'Latte de Sabor', 70, 'Café', 'ambos', 'BARRA', { costoEstimado: 22 }),
  p('b-ca-9', 'Americano Sencillo', 45, 'Café', 'ambos', 'BARRA', { costoEstimado: 9 }),
  p('b-ca-10', 'Americano Doble', 50, 'Café', 'ambos', 'BARRA', { costoEstimado: 13 }),
  p('b-ca-11', 'Café de Refil', 40, 'Café', 'ambos', 'BARRA', { costoEstimado: 14 }),

  // Chocolates y Tés
  p('b-ct-1', 'Chocolate Amargo', 55, 'Chocolates y Tés', 'ambos', 'BARRA', { costoEstimado: 18 }),
  p('b-ct-2', 'Chocolate Abuelita', 60, 'Chocolates y Tés', 'ambos', 'BARRA', { costoEstimado: 20 }),
  p('b-ct-3', 'Tés Herbales', 25, 'Chocolates y Tés', 'ambos', 'BARRA', { costoEstimado: 7 }),
  p('b-ct-4', 'Tisanas Frutales', 55, 'Chocolates y Tés', 'ambos', 'BARRA', { costoEstimado: 19 }),

  // Especialidades
  p('b-es-1', 'Matcha Latte', 70, 'Especialidades', 'ambos', 'BARRA', { costoEstimado: 28 }),
  p('b-es-2', 'Chai Latte', 65, 'Especialidades', 'ambos', 'BARRA', { costoEstimado: 24 }),
  p('b-es-3', 'Chai Sucio', 75, 'Especialidades', 'ambos', 'BARRA', { costoEstimado: 27 }),
  p('b-es-4', 'Taro', 70, 'Especialidades', 'ambos', 'BARRA', { costoEstimado: 25 }),
  p('b-es-5', 'Red Velvet', 70, 'Especialidades', 'ambos', 'BARRA', { costoEstimado: 25 }),

  // Fríos y Frappés
  p('b-ff-1', 'Malteada', 70, 'Fríos y Frappés', 'ambos', 'BARRA', { costoEstimado: 26 }),
  p('b-ff-2', 'Smoothie', 75, 'Fríos y Frappés', 'ambos', 'BARRA', { costoEstimado: 28 }),
  p('b-ff-3', 'Soda Italiana', 65, 'Fríos y Frappés', 'ambos', 'BARRA', { costoEstimado: 18 }),
  p('b-ff-4', 'Frappé Cappuccino/Moka/Caramel', 75, 'Fríos y Frappés', 'ambos', 'BARRA', { costoEstimado: 26 }),
  p('b-ff-5', 'Frappé Taro/Matcha/Red Velvet', 80, 'Fríos y Frappés', 'ambos', 'BARRA', { costoEstimado: 31 }),
  p('b-ff-6', 'Frappé Chai Sucio', 85, 'Fríos y Frappés', 'ambos', 'BARRA', { costoEstimado: 32 }),
  p('b-ff-7', 'Café Tonic', 65, 'Fríos y Frappés', 'ambos', 'BARRA', { costoEstimado: 22 }),

  // Jugoterapia y Aguas
  p('b-ja-1', 'Jugo de Naranja', 55, 'Jugoterapia y Aguas', 'ambos', 'BARRA', { costoEstimado: 21 }),
  p('b-ja-2', 'Jugo Verde', 65, 'Jugoterapia y Aguas', 'ambos', 'BARRA', { costoEstimado: 23 }),
  p('b-ja-3', 'Agua de Jamaica Vaso', 45, 'Jugoterapia y Aguas', 'ambos', 'BARRA', { costoEstimado: 11 }),
  p('b-ja-4', 'Limonada/Naranjada Vaso', 55, 'Jugoterapia y Aguas', 'ambos', 'BARRA', { costoEstimado: 15 }),
  p('b-ja-5', 'Agua Natural', 25, 'Jugoterapia y Aguas', 'ambos', 'BARRA', { costoEstimado: 6 }),
  p('b-ja-6', 'Coca Cola', 35, 'Jugoterapia y Aguas', 'ambos', 'BARRA', { costoEstimado: 16 }),

  // ================= POSTRES (COCINA / AMBOS) =================
  p('p-po-1', 'Tarta de Fresas', 95, 'Postres', 'ambos', 'COCINA', { costoEstimado: 38 }),
  p('p-po-2', 'Flan Napolitano', 80, 'Postres', 'ambos', 'COCINA', { costoEstimado: 26 }),
  p('p-po-3', 'Cheesecake Tortuga', 90, 'Postres', 'ambos', 'COCINA', { costoEstimado: 36 }),
  p('p-po-4', 'Pastel de Zanahoria', 80, 'Postres', 'ambos', 'COCINA', { costoEstimado: 28 }),
  p('p-po-5', 'Pastel de Chocolate', 80, 'Postres', 'ambos', 'COCINA', { costoEstimado: 29 }),
  p('p-po-6', 'Brownie con Helado', 65, 'Postres', 'ambos', 'COCINA', { costoEstimado: 23 }),
  p('p-po-7', 'Copa de Helado', 45, 'Postres', 'ambos', 'COCINA', { costoEstimado: 16 }),
];

export const INITIAL_MODIFIERS = [
  { id: 'mod-deslac', nombre: 'Leche Deslactosada', precio: 15, tipo: 'BARRA', activo: true },
  { id: 'mod-almendra', nombre: 'Leche Almendra', precio: 15, tipo: 'BARRA', activo: true },
  { id: 'mod-coco', nombre: 'Leche Coco', precio: 15, tipo: 'BARRA', activo: true },
  { id: 'mod-pollo', nombre: 'Extra Pollo', precio: 30, tipo: 'COCINA', activo: true },
  { id: 'mod-cecina', nombre: 'Extra Cecina', precio: 45, tipo: 'COCINA', activo: true },
  { id: 'mod-huevo', nombre: 'Extra Huevo', precio: 15, tipo: 'COCINA', activo: true },
  { id: 'mod-topping', nombre: 'Topping Extra', precio: 10, tipo: 'AMBOS', activo: true },
  { id: 'mod-helado', nombre: 'Bola de Helado', precio: 20, tipo: 'COCINA', activo: true },
  { id: 'mod-sincebolla', nombre: 'Sin cebolla', precio: 0, tipo: 'COCINA', activo: true },
  { id: 'mod-llevar', nombre: 'Para llevar', precio: 0, tipo: 'AMBOS', activo: true },
];

export const INITIAL_TABLES = [
  { id: 'M1', nombre: 'Mesa 1', zona: 'Salón', capacidad: 2, estado: 'LIBRE', mesero: '', abiertaEn: null, items: [] },
  {
    id: 'M2',
    nombre: 'Mesa 2',
    zona: 'Salón',
    capacidad: 4,
    estado: 'OCUPADA',
    mesero: 'Sofía',
    abiertaEn: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    items: [
      {
        lineId: 'seed-l1',
        productoId: 'm-pq-3',
        nombre: 'Enchiladas Aura Pollo',
        precioBase: 120,
        cantidad: 1,
        area: 'COCINA',
        categoria: "Pa' Que Amarre",
        modificadores: [{ id: 'mod-sincebolla', nombre: 'Sin cebolla', precio: 0 }],
        enviado: true,
      },
      {
        lineId: 'seed-l2',
        productoId: 'b-ca-5',
        nombre: 'Cappuccino Clásico',
        precioBase: 50,
        cantidad: 2,
        area: 'BARRA',
        categoria: 'Café',
        modificadores: [{ id: 'mod-almendra', nombre: 'Leche Almendra', precio: 15 }],
        enviado: true,
      },
    ],
  },
  { id: 'M3', nombre: 'Mesa 3', zona: 'Salón', capacidad: 4, estado: 'LIBRE', mesero: '', abiertaEn: null, items: [] },
  {
    id: 'M4',
    nombre: 'Mesa 4',
    zona: 'Salón',
    capacidad: 6,
    estado: 'POR_COBRAR',
    mesero: 'Mateo',
    abiertaEn: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
    items: [
      {
        lineId: 'seed-l3',
        productoId: 'm-hu-3',
        nombre: 'Desayuno Americano',
        precioBase: 155,
        cantidad: 2,
        area: 'COCINA',
        categoria: 'Huevos',
        modificadores: [],
        enviado: true,
      },
      {
        lineId: 'seed-l4',
        productoId: 'b-ja-1',
        nombre: 'Jugo de Naranja',
        precioBase: 55,
        cantidad: 2,
        area: 'BARRA',
        categoria: 'Jugoterapia y Aguas',
        modificadores: [],
        enviado: true,
      },
      {
        lineId: 'seed-l5',
        productoId: 'p-po-1',
        nombre: 'Tarta de Fresas',
        precioBase: 95,
        cantidad: 1,
        area: 'COCINA',
        categoria: 'Postres',
        modificadores: [],
        enviado: true,
      },
    ],
  },
  { id: 'M5', nombre: 'Mesa 5', zona: 'Terraza', capacidad: 2, estado: 'SUCIA', mesero: '', abiertaEn: null, items: [] },
  { id: 'M6', nombre: 'Mesa 6', zona: 'Terraza', capacidad: 4, estado: 'LIBRE', mesero: '', abiertaEn: null, items: [] },
  { id: 'M7', nombre: 'Mesa 7', zona: 'Terraza', capacidad: 4, estado: 'LIBRE', mesero: '', abiertaEn: null, items: [] },
  {
    id: 'M8',
    nombre: 'Mesa 8',
    zona: 'Terraza',
    capacidad: 6,
    estado: 'OCUPADA',
    mesero: 'Sofía',
    abiertaEn: new Date(Date.now() - 7 * 60 * 1000).toISOString(),
    items: [
      {
        lineId: 'seed-l6',
        productoId: 'm-pe-3',
        nombre: 'Toast Aura',
        precioBase: 105,
        cantidad: 1,
        area: 'COCINA',
        categoria: 'Para Empezar',
        modificadores: [{ id: 'mod-huevo', nombre: 'Extra Huevo', precio: 15 }],
        enviado: true,
      },
      {
        lineId: 'seed-l7',
        productoId: 'b-es-1',
        nombre: 'Matcha Latte',
        precioBase: 70,
        cantidad: 1,
        area: 'BARRA',
        categoria: 'Especialidades',
        modificadores: [{ id: 'mod-coco', nombre: 'Leche Coco', precio: 15 }],
        enviado: true,
      },
    ],
  },
  { id: 'M9', nombre: 'Mesa 9', zona: 'Barra Alta', capacidad: 2, estado: 'LIBRE', mesero: '', abiertaEn: null, items: [] },
  { id: 'M10', nombre: 'Mesa 10', zona: 'Barra Alta', capacidad: 2, estado: 'LIBRE', mesero: '', abiertaEn: null, items: [] },
  { id: 'M11', nombre: 'Mesa 11', zona: 'Jardín', capacidad: 4, estado: 'LIBRE', mesero: '', abiertaEn: null, items: [] },
  { id: 'M12', nombre: 'Mesa 12', zona: 'Jardín', capacidad: 8, estado: 'LIBRE', mesero: '', abiertaEn: null, items: [] },
];

export const INITIAL_KDS_TICKETS = [
  {
    id: 'TK-101',
    area: 'COCINA',
    mesaId: 'M2',
    mesaNombre: 'Mesa 2',
    mesero: 'Sofía',
    estado: 'EN_PROCESO',
    timestamp: new Date(Date.now() - 17 * 60 * 1000).toISOString(),
    items: [
      {
        lineId: 'seed-l1',
        nombre: 'Enchiladas Aura Pollo',
        cantidad: 1,
        modificadores: [{ id: 'mod-sincebolla', nombre: 'Sin cebolla', precio: 0 }],
      },
    ],
  },
  {
    id: 'TK-102',
    area: 'BARRA',
    mesaId: 'M2',
    mesaNombre: 'Mesa 2',
    mesero: 'Sofía',
    estado: 'PENDIENTE',
    timestamp: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
    items: [
      {
        lineId: 'seed-l2',
        nombre: 'Cappuccino Clásico',
        cantidad: 2,
        modificadores: [{ id: 'mod-almendra', nombre: 'Leche Almendra', precio: 15 }],
      },
    ],
  },
  {
    id: 'TK-103',
    area: 'COCINA',
    mesaId: 'M8',
    mesaNombre: 'Mesa 8',
    mesero: 'Sofía',
    estado: 'PENDIENTE',
    timestamp: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    items: [
      {
        lineId: 'seed-l6',
        nombre: 'Toast Aura',
        cantidad: 1,
        modificadores: [{ id: 'mod-huevo', nombre: 'Extra Huevo', precio: 15 }],
      },
    ],
  },
  {
    id: 'TK-104',
    area: 'BARRA',
    mesaId: 'M8',
    mesaNombre: 'Mesa 8',
    mesero: 'Sofía',
    estado: 'PENDIENTE',
    timestamp: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
    items: [
      {
        lineId: 'seed-l7',
        nombre: 'Matcha Latte',
        cantidad: 1,
        modificadores: [{ id: 'mod-coco', nombre: 'Leche Coco', precio: 15 }],
      },
    ],
  },
];

export const INITIAL_INVENTORY = [
  { id: 'inv-1', insumo: 'Café en Grano de Especialidad', stock: 8.5, unidad: 'Kg', minimo: 5, costoUnitario: 390 },
  { id: 'inv-2', insumo: 'Leche Entera', stock: 14, unidad: 'L', minimo: 18, costoUnitario: 26 },
  { id: 'inv-3', insumo: 'Leche de Almendra', stock: 5, unidad: 'L', minimo: 8, costoUnitario: 48 },
  { id: 'inv-4', insumo: 'Leche Deslactosada', stock: 11, unidad: 'L', minimo: 10, costoUnitario: 29 },
  { id: 'inv-5', insumo: 'Leche de Coco', stock: 6, unidad: 'L', minimo: 6, costoUnitario: 52 },
  { id: 'inv-6', insumo: 'Pechuga de Pollo', stock: 6.2, unidad: 'Kg', minimo: 5, costoUnitario: 145 },
  { id: 'inv-7', insumo: 'Cecina Artesanal', stock: 2.1, unidad: 'Kg', minimo: 4, costoUnitario: 295 },
  { id: 'inv-8', insumo: 'Huevo Blanco', stock: 84, unidad: 'un', minimo: 60, costoUnitario: 3.4 },
  { id: 'inv-9', insumo: 'Pan Masa Madre (Hogaza)', stock: 9, unidad: 'un', minimo: 8, costoUnitario: 58 },
  { id: 'inv-10', insumo: 'Jarabe Vainilla / Caramelo', stock: 3, unidad: 'Botellas', minimo: 4, costoUnitario: 165 },
  { id: 'inv-11', insumo: 'Matcha Ceremonial', stock: 0.9, unidad: 'Kg', minimo: 0.6, costoUnitario: 1180 },
  { id: 'inv-12', insumo: 'Nutella', stock: 4, unidad: 'Botellas', minimo: 3, costoUnitario: 142 },
  { id: 'inv-13', insumo: 'Queso de Cabra', stock: 1.4, unidad: 'Kg', minimo: 2, costoUnitario: 340 },
  { id: 'inv-14', insumo: 'Naranja para Jugo', stock: 16, unidad: 'Kg', minimo: 15, costoUnitario: 22 },
  { id: 'inv-15', insumo: 'Vasos Para Llevar 12oz', stock: 185, unidad: 'un', minimo: 150, costoUnitario: 2.6 },
];

export const INITIAL_DASHBOARD_METRICS = {
  ventasAyer: 18400,
  ventasAntier: 16200,
  ticketsAyer: 46, // Promedio real Casa Aura: ~$400 ($500 AM / $300 PM)
  ticketPromedioAM: 500,
  ticketPromedioPM: 300,
  mermaPesos: 410,
  diferenciaCaja: -85, // negativo = faltante, positivo = sobrante
  horasHombreDia: 38,
  calificacionPromedio: 4.8,
  resenasNuevas: 6,
  // Ventas base por hora (7:00 a 20:00)
  ventasPorHoraBase: [
    { hora: '08:00', ventas: 1150, tickets: 5 },
    { hora: '09:00', ventas: 2680, tickets: 11 },
    { hora: '10:00', ventas: 3420, tickets: 14 },
    { hora: '11:00', ventas: 2940, tickets: 12 },
    { hora: '12:00', ventas: 1860, tickets: 8 },
    { hora: '13:00', ventas: 1320, tickets: 6 },
    { hora: '14:00', ventas: 1090, tickets: 4 },
    { hora: '15:00', ventas: 840, tickets: 3 },
    { hora: '16:00', ventas: 1480, tickets: 6 },
    { hora: '17:00', ventas: 1920, tickets: 8 },
    { hora: '18:00', ventas: 2210, tickets: 9 },
    { hora: '19:00', ventas: 1640, tickets: 7 },
    { hora: '20:00', ventas: 980, tickets: 4 },
  ],
  topProductosBase: [
    { nombre: 'Chilaquiles Verdes', cantidad: 28, monto: 2800 },
    { nombre: 'Cappuccino Clásico', cantidad: 34, monto: 1700 },
    { nombre: 'Latte Clásico', cantidad: 24, monto: 1440 },
    { nombre: 'Enchiladas Aura Cecina', cantidad: 14, monto: 1890 },
    { nombre: 'Desayuno Americano', cantidad: 12, monto: 1860 },
    { nombre: 'Matcha Latte', cantidad: 19, monto: 1330 },
    { nombre: 'Toast Aura', cantidad: 15, monto: 1575 },
    { nombre: 'Crepa Nutella Lovers', cantidad: 16, monto: 1360 },
    { nombre: 'Jugo de Naranja', cantidad: 21, monto: 1155 },
    { nombre: 'Tarta de Fresas', cantidad: 11, monto: 1045 },
  ],
  alertasMargen: [
    {
      id: 'am-1',
      producto: 'Enchiladas Aura Cecina',
      insumo: 'Cecina Artesanal',
      variacionCosto: '+14%',
      margenActual: 56,
      margenObjetivo: 65,
    },
    {
      id: 'am-2',
      producto: 'Ensalada Cabra',
      insumo: 'Queso de Cabra',
      variacionCosto: '+11%',
      margenActual: 56,
      margenObjetivo: 65,
    },
    {
      id: 'am-3',
      producto: 'Torta Cubana',
      insumo: 'Carnes frías y aguacate',
      variacionCosto: '+9%',
      margenActual: 57,
      margenObjetivo: 64,
    },
    {
      id: 'am-4',
      producto: 'Coca Cola',
      insumo: 'Refresco embotellado',
      variacionCosto: '+6%',
      margenActual: 54,
      margenObjetivo: 65,
    },
    {
      id: 'am-5',
      producto: 'Matcha Latte',
      insumo: 'Matcha Ceremonial',
      variacionCosto: '+8%',
      margenActual: 60,
      margenObjetivo: 68,
    },
  ],
};

export function buildInitialState() {
  return {
    menu: INITIAL_MENU,
    modificadores: INITIAL_MODIFIERS,
    usuarios: INITIAL_USERS,
    mesas: INITIAL_TABLES,
    kdsTickets: INITIAL_KDS_TICKETS,
    inventario: INITIAL_INVENTORY,
    ventas: [],
    fondoInicialCaja: 1500,
    movimientosCaja: [],
    cortesCaja: [],
    configImpresoras: {
      modo: 'AUTO',
      bridgeUrl: 'http://localhost:9101',
      autoImprimirTicketCobro: true,
      estaciones: {
        CAJA: { nombre: 'Caja (Cuenta Cliente)', ip: '192.168.1.52', puerto: 9100, habilitada: true, abrirCajon: true },
        COCINA: { nombre: 'Cocina Caliente', ip: '192.168.1.50', puerto: 9100, habilitada: true, abrirCajon: false },
        BARRA: { nombre: 'Barra de Café', ip: '192.168.1.51', puerto: 9100, habilitada: true, abrirCajon: false },
      },
    },
    metrics: INITIAL_DASHBOARD_METRICS,
    ticketCounter: 105,
    horarioActivo: new Date().getHours() < 13 ? 'mañana' : 'tarde',
  };
}
