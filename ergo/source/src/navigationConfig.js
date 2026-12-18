import * as THREE from 'three';
import { WORLD } from './world.js';

export function createWalkability(construction, controller) {
  const taskDone = (id) => construction.taskMap.get(id)?.complete;
  const groupDone = (id) => construction.groupComplete(id);
  const inside = (x, z, box) => x >= box[0] && x <= box[1] && z >= box[2] && z <= box[3];

  const regions = [
    { id: 'workshop', box: [-12.5, 4.5, -10.6, 2.6], height: () => WORLD.floorY, active: () => groupDone('floor') },
    { id: 'porch', box: [-4.2, 0.2, 2.6, 5.5], height: () => 0.48, active: () => taskDone('porch') },
    {
      id: 'entrance', box: [6.85, 11.15, -6, 10], active: () => groupDone('entranceFloor'),
      height: (x, z) => THREE.MathUtils.lerp(0, WORLD.undergroundY, (10 - z) / 16)
    },
    { id: 'lower', box: [-5, 9, -10, 2], height: () => WORLD.undergroundY, active: () => ['lower-floor-0', 'lower-floor-1', 'lower-floor-2', 'lower-floor-3'].every(taskDone) },
    { id: 'westTunnel', box: [-11, -5, -5.5, -2.5], height: () => WORLD.undergroundY, active: () => groupDone('westLine') },
    { id: 'westVault', box: [-17, -11, -8, 0], height: () => WORLD.undergroundY, active: () => taskDone('west-vault-floor') },
    { id: 'northTunnel', box: [0.5, 3.5, -15, -10], height: () => WORLD.undergroundY, active: () => groupDone('northLine') },
    { id: 'northVault', box: [-2, 6, -20, -15], height: () => WORLD.undergroundY, active: () => taskDone('north-vault-floor') }
  ];

  const colliders = [];
  const addCollider = (minX, maxX, minZ, maxZ, minY, maxY, active) => colliders.push({ minX, maxX, minZ, maxZ, minY, maxY, active });
  const surfaceWalls = () => groupDone('walls');
  addCollider(-13, -3.1, 2.3, 2.7, WORLD.floorY, 5.4, surfaceWalls);
  addCollider(-0.95, 5, 2.3, 2.7, WORLD.floorY, 5.4, surfaceWalls);
  addCollider(-13, 5, -10.7, -10.3, WORLD.floorY, 5.4, surfaceWalls);
  addCollider(-12.6, -12.2, -10.5, 2.5, WORLD.floorY, 5.4, surfaceWalls);
  addCollider(4.2, 4.6, -10.5, 2.5, WORLD.floorY, 5.4, surfaceWalls);
  const lowerWalls = () => groupDone('lowerLining');
  addCollider(-5.25, -4.75, -10, -5.5, WORLD.undergroundY, -1.4, lowerWalls);
  addCollider(-5.25, -4.75, -2.5, 2, WORLD.undergroundY, -1.4, lowerWalls);
  addCollider(8.75, 9.25, -10, -7, WORLD.undergroundY, -1.4, lowerWalls);
  addCollider(8.75, 9.25, -5, -2, WORLD.undergroundY, -1.4, lowerWalls);
  addCollider(-5, 9, 1.75, 2.25, WORLD.undergroundY, -1.4, lowerWalls);
  addCollider(-5, 0.5, -10.25, -9.75, WORLD.undergroundY, -1.4, lowerWalls);
  addCollider(3.5, 9, -10.25, -9.75, WORLD.undergroundY, -1.4, lowerWalls);
  addCollider(-11, -5, -5.7, -5.35, WORLD.undergroundY, -1.4, () => groupDone('westLine'));
  addCollider(-11, -5, -2.65, -2.3, WORLD.undergroundY, -1.4, () => groupDone('westLine'));
  addCollider(0.3, 0.7, -15, -10, WORLD.undergroundY, -1.4, () => groupDone('northLine'));
  addCollider(3.3, 3.7, -15, -10, WORLD.undergroundY, -1.4, () => groupDone('northLine'));
  addCollider(6.55, 7.05, -6, 10, -4.6, 5.4, () => groupDone('entranceMasonry'));
  addCollider(10.95, 11.45, -6, 10, -4.6, 5.4, () => groupDone('entranceMasonry'));
  addCollider(-11.3, -10.7, -8, -5.2, WORLD.undergroundY, -1.4, () => taskDone('west-vault-door'));
  addCollider(-11.3, -10.7, -2.8, 0, WORLD.undergroundY, -1.4, () => taskDone('west-vault-door'));
  addCollider(-2, 0.9, -15.2, -14.8, WORLD.undergroundY, -1.4, () => taskDone('north-vault-door'));
  addCollider(3.1, 6, -15.2, -14.8, WORLD.undergroundY, -1.4, () => taskDone('north-vault-door'));
  addCollider(-17, -11, -8.2, -7.8, WORLD.undergroundY, -1.2, () => taskDone('west-vault-door'));
  addCollider(-17, -11, 0.2, 0.6, WORLD.undergroundY, -1.2, () => taskDone('west-vault-door'));
  addCollider(-17.2, -16.8, -8, 0, WORLD.undergroundY, -1.2, () => taskDone('west-vault-door'));
  addCollider(-2, 6, -20.2, -19.8, WORLD.undergroundY, -1.2, () => taskDone('north-vault-door'));
  addCollider(-2.2, -1.8, -20, -15, WORLD.undergroundY, -1.2, () => taskDone('north-vault-door'));
  addCollider(5.8, 6.2, -20, -15, WORLD.undergroundY, -1.2, () => taskDone('north-vault-door'));

  const furniture = [
    [-9, -3, 0], [-9, -7, 0], [-4, -8.5, Math.PI / 2], [1, -7, 0], [1, -2.5, 0], [-4, -2, 0]
  ];
  furniture.forEach(([x, z, rotation], index) => {
    const wide = Math.abs(Math.sin(rotation)) < 0.5;
    addCollider(x - (wide ? 1.25 : 0.6), x + (wide ? 1.25 : 0.6), z - (wide ? 0.6 : 1.25), z + (wide ? 0.6 : 1.25),
      WORLD.floorY, WORLD.floorY + 1.2, () => taskDone(`bench-${index}`));
  });
  addCollider(-9.9, -8.1, -7.8, -6.2, WORLD.floorY, WORLD.floorY + 2.7, () => taskDone('stove'));

  function getGroundHeight(x, z, currentGround) {
    if (Math.abs(x) > 57 || Math.abs(z) > 57) return null;
    const current = Number.isFinite(currentGround) ? currentGround : controller?.position?.y ?? 0;
    const candidates = [{ y: 0, rank: 0 }];
    for (const region of regions) {
      if (!region.active() || !inside(x, z, region.box)) continue;
      const y = typeof region.height === 'function' ? region.height(x, z) : region.height;
      candidates.push({ y, rank: region.id === 'workshop' || region.id === 'entrance' ? 2 : 1 });
    }
    let best = null;
    for (const candidate of candidates) {
      if (candidate.y > current + 0.6 || candidate.y < current - 0.9) continue;
      if (!best || candidate.y > best.y + 0.02 || (Math.abs(candidate.y - best.y) <= 0.02 && candidate.rank > best.rank)) best = candidate;
    }
    return best ? best.y : null;
  }

  function intersects(x, z, radius, collider) {
    const nearestX = Math.max(collider.minX, Math.min(x, collider.maxX));
    const nearestZ = Math.max(collider.minZ, Math.min(z, collider.maxZ));
    const dx = x - nearestX;
    const dz = z - nearestZ;
    return dx * dx + dz * dz < radius * radius;
  }

  function canOccupy(x, z, radius) {
    if (Math.abs(x) > 56 || Math.abs(z) > 56) return false;
    const current = controller?.position?.y ?? 0;
    const ground = getGroundHeight(x, z, current);
    if (ground === null) return false;
    for (const collider of colliders) {
      if (collider.active && !collider.active()) continue;
      if (current + 1.65 < collider.minY || current > collider.maxY) continue;
      if (intersects(x, z, radius, collider)) return false;
    }
    return true;
  }

  function locationAt(position) {
    const { x, y, z } = position;
    if (y < -1) {
      if (inside(x, z, [-17, -11, -8, 0])) return 'West toy vault · −4.5 m';
      if (inside(x, z, [-2, 6, -20, -15])) return 'North toy vault · −4.5 m';
      if (inside(x, z, [-5, 9, -10, 2])) return 'Lower assembly hall · −4.5 m';
      if (inside(x, z, [-11, -5, -5.5, -2.5]) || inside(x, z, [0.5, 3.5, -15, -10])) return 'Service tunnel · −4.5 m';
      return 'Entrance ramp · below grade';
    }
    if (inside(x, z, [-12.5, 4.5, -10.6, 2.6]) && groupDone('floor')) return 'Main workshop · ground level';
    if (inside(x, z, [6.7, 11.3, 8, 13])) return 'Entrance court';
    if (x > 14 && z > 4 && z < 17) return 'Frozen river · south dock';
    return 'North Pole · construction yard';
  }

  return { getGroundHeight, canOccupy, locationAt, colliders };
}