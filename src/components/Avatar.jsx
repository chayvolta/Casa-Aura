import React from 'react';
import { ROLES } from '../data/seedData';

function getInitials(nombre = '') {
  const clean = String(nombre).replace(/\(.*?\)/g, '').trim();
  if (!clean) return '?';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/**
 * Comprime y recorta una imagen en el navegador a 128x128 JPEG (~3-6 KB)
 * para almacenarla sin servidores externos en localStorage / Redis / Google Sheets.
 */
export function compressAvatarFile(file, size = 128, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Selecciona un archivo de imagen válido.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no compatible.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Recorte cuadrado centrado (cover)
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function Avatar({ nombre, foto, rol = 'MESERO', size = 'md', className = '' }) {
  const roleMeta = ROLES[rol] || ROLES.MESERO;
  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 text-[11px]'
      : size === 'lg'
      ? 'w-12 h-12 text-base'
      : 'w-9 h-9 text-xs';

  if (foto) {
    return (
      <img
        src={foto}
        alt={nombre || 'Perfil'}
        className={`${sizeClass} rounded-full object-cover shrink-0 border border-black/10 shadow-xs ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} ${roleMeta.color} text-white rounded-full font-extrabold flex items-center justify-center shrink-0 shadow-xs ${className}`}
    >
      {getInitials(nombre)}
    </div>
  );
}
