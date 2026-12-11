// Ikon garis 24x24. Sebagian besar dari Figma JejakTumbuh v2 (lihat aset.js);
// beberapa ikon tambahan di bawah memakai gaya garis yang sama.
// Warna garis memakai currentColor supaya bisa diatur lewat prop color.
import React from 'react';
import { SvgXml } from 'react-native-svg';
import { IKON } from './aset';

const TAMBAHAN = {
  'activity': '<path d="M22 12H18L15 21L9 3L6 12H2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  'bookmark': '<path d="M19 21L12 17L5 21V5C5 4.46957 5.21071 3.96086 5.58579 3.58579C5.96086 3.21071 6.46957 3 7 3H17C17.5304 3 18.0391 3.21071 18.4142 3.58579C18.7893 3.96086 19 4.46957 19 5V21Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  'eye': '<path d="M2 12C2 12 5 5 12 5C19 5 22 12 22 12C22 12 19 19 12 19C5 19 2 12 2 12Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  'wallet': '<path d="M19 7V5C19 4.46957 18.7893 3.96086 18.4142 3.58579C18.0391 3.21071 17.5304 3 17 3H5C4.46957 3 3.96086 3.21071 3.58579 3.58579C3.21071 3.96086 3 4.46957 3 5V19C3 19.5304 3.21071 20.0391 3.58579 20.4142C3.96086 20.7893 4.46957 21 5 21H19C19.5304 21 20.0391 20.7893 20.4142 20.4142C20.7893 20.0391 21 19.5304 21 19V9C21 8.46957 20.7893 7.96086 20.4142 7.58579C20.0391 7.21071 19.5304 7 19 7H5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M16.5 14H16.51" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  'smile': '<path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M8 14C8 14 9.5 16 12 16C14.5 16 16 14 16 14" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M9 9H9.01" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M15 9H15.01" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  'sprout': '<path d="M7 20H17" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M10 20C15.5 17.5 10.8 13.6 13 10" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M9.5 9.4C10.6 10.2 11.3 11.6 11.8 13.1C9.8 13.5 8.3 13.5 7 12.8C5.8 12.2 4.7 10.9 4 8.6C6.8 8.1 8.4 8.6 9.5 9.4Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M14.1 6C13.3376 7.19156 12.9541 8.58615 13 10C14.9 9.9 16.3 9.4 17.3 8.6C18.3 7.6 18.9 6.3 19 4C16.3 4.1 15 5 14.1 6Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>'
};

const ICONS = { ...TAMBAHAN, ...IKON };

export function Icon({ name, size = 24, color = '#2B2A35', strokeWidth }) {
  let body = ICONS[name];
  if (!body) return null;
  if (strokeWidth) body = body.replace(/stroke-width="2"/g, `stroke-width="${strokeWidth}"`);
  const xml = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} color={color} />;
}
