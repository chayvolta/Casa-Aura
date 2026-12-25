# Casa Aura Café — Sistema POS, KDS y Gestión

Aplicación web **touch-first** lista para desplegar en **Vercel**, construida con **React + Vite + Tailwind CSS + Lucide Icons** y preparada para persistencia en **Google Sheets** vía Vercel Serverless Functions (`/api/sheets.js`).

> **Modo Fallback automático:** Si aún no configuras las credenciales de Google Sheets, la aplicación funciona al 100% usando `localStorage` con sincronización instantánea entre pestañas (`BroadcastChannel` + `storage` event).

---

## Accesos por PIN (4 dígitos)

| Rol | PIN | Módulos autorizados |
| --- | --- | --- |
| **Mesero** | `1111` | Mapa de Mesas y Terminal de Pedidos |
| **Gerencia** | `2222` | Dashboard Gerencial, Inventario y Mapa de Mesas |
| **Admin / Master** | `3333` | Acceso total + **Menú y Precios** |
| **Cocina** | `4444` | Monitor KDS exclusivo de Cocina |
| **Barra** | `5555` | Monitor KDS exclusivo de Barra |
| **Caja** | `6666` | Módulo de Caja y Cobro |

---

## Estructura del Proyecto

```text
├── api/
│   └── sheets.js              # Serverless Function Google Sheets (googleapis)
├── src/
│   ├── components/            # PinPad, Layout, Mesas, Terminal, KDS, Caja, Dashboard, Inventario, Menú
│   ├── context/AppContext.jsx # Estado global, roles, sincronización y persistencia
│   ├── data/seedData.js       # Menú real completo de Casa Aura Café (77 productos)
│   ├── services/              # storageService.js (API/fallback) y printService.js (ESC/POS)
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── vercel.json
└── vite.config.js
```

---

## Despliegue en Vercel

1. Sube este proyecto a un repositorio en **GitHub**, **GitLab** o **Bitbucket**.
2. En [Vercel](https://vercel.com), haz clic en **Add New → Project** e importa el repositorio.
3. Vercel detectará automáticamente **Vite** (`npm run build` / salida `dist`) y las funciones de `/api`.
4. Haz clic en **Deploy**. Ya podrás probar todo el sistema en vivo en modo fallback (`localStorage` + sync entre pestañas).

---

## Conectar Google Sheets (Opcional)

1. Crea un proyecto en **Google Cloud Console** y habilita la **Google Sheets API**.
2. Crea una **Service Account** y descarga su llave en formato JSON.
3. Crea una hoja de cálculo en Google Sheets, copia su **ID** (de la URL) y compártela como **Editor** con el correo `client_email` de la Service Account.
4. En Vercel (**Project Settings → Environment Variables**), agrega las variables indicadas en `.env.example`:
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_PRIVATE_KEY` (con `\n` escapados tal como aparecen en el JSON)
   - `GOOGLE_SHEET_ID`
5. Realiza un **Redeploy** en Vercel. La app creará automáticamente la pestaña `CasaAuraState` y cambiará el indicador superior a **Google Sheets**.

---

## Impresoras Térmicas 80mm (Cuenta Física y Cajón RJ11)

El sistema soporta **3 modos** configurables desde **Caja → Impresoras** o **Menú y Precios → Impresoras**:

1. **Automático (`AUTO`, recomendado):** intenta imprimir directo por red LAN ESC/POS (puerto `9100`) y, si el puente local no está encendido, abre automáticamente el ticket físico de **80mm** en el navegador (`window.print`).
2. **Solo LAN (`BRIDGE`):** envía comandos binarios ESC/POS (corte automático + pulso RJ11 para abrir cajón en Caja) mediante el puente local incluido:
   ```bash
   node print-bridge/server.js
   ```
   *(Cero dependencias externas. Compatible con EC Line `EC-PM-80250`, `3nStar RPT006W` y cajón `EC-CD-50M`.)*
3. **Navegador (`BROWSER`):** útil para impresoras conectadas por USB/Bluetooth/Wi-Fi directamente al equipo de Caja.

---

## Notas de Personalización

- **Google Maps / Reputación:** Reemplaza la constante `GOOGLE_MAPS_URL` en `src/components/ManagerDashboard.jsx` con el enlace oficial de Google Business Profile de Casa Aura Café.
- **Impresión Térmica ESC/POS:** La función `imprimirTicket(area, comanda)` en `src/services/printService.js` está lista y comentada para conectarse a impresoras LAN/USB/QZ Tray en Cocina, Barra y Caja.

---

## Desarrollo Local

```bash
npm install
npm run dev      # Servidor de desarrollo en http://localhost:5173
npm run build    # Compilación de producción en /dist
```
