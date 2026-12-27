import type { House } from './house'

/** Apartamento de exemplo, mostrado até o usuário desenhar a própria casa. */
export const sampleHouse: House = {
  rooms: [
    { id: 'r1', name: 'Sala', x: 0, y: 0, width: 420, depth: 400 },
    { id: 'r2', name: 'Cozinha', x: 420, y: 0, width: 280, depth: 240 },
    { id: 'r3', name: 'Banheiro', x: 420, y: 240, width: 280, depth: 160 },
    { id: 'r4', name: 'Quarto', x: 0, y: 400, width: 320, depth: 300 },
    { id: 'r5', name: 'Escritório', x: 320, y: 400, width: 380, depth: 300 },
  ],
  openings: [
    { id: 'o1', kind: 'door', roomId: 'r1', side: 'left', offset: 40, width: 80 },
    { id: 'o2', kind: 'door', roomId: 'r2', side: 'left', offset: 80, width: 80 },
    { id: 'o3', kind: 'door', roomId: 'r3', side: 'left', offset: 80, width: 70 },
    { id: 'o4', kind: 'door', roomId: 'r4', side: 'top', offset: 220, width: 80 },
    { id: 'o5', kind: 'door', roomId: 'r5', side: 'top', offset: 10, width: 80 },
    { id: 'o6', kind: 'window', roomId: 'r1', side: 'top', offset: 120, width: 180 },
    { id: 'o7', kind: 'window', roomId: 'r2', side: 'top', offset: 80, width: 120 },
    { id: 'o8', kind: 'window', roomId: 'r3', side: 'right', offset: 60, width: 60 },
    { id: 'o9', kind: 'window', roomId: 'r4', side: 'bottom', offset: 80, width: 160 },
    { id: 'o10', kind: 'window', roomId: 'r5', side: 'right', offset: 90, width: 120 },
  ],
}
