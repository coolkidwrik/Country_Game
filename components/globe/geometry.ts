import * as THREE from "three";
import { GLOBE_RADIUS } from "./constants";
import { latLngToVector3 } from "./geo";
import type { WorldFeature } from "./world";

export type CountryMesh = { id: string; name: string; geometry: THREE.BufferGeometry };

/**
 * Triangulates each country in longitude/latitude space and wraps the vertices onto the sphere.
 * Also collects every outline segment into one line geometry for the borders.
 */
export function buildCountryMeshes(features: readonly WorldFeature[]): {
  meshes: CountryMesh[];
  borders: THREE.BufferGeometry;
} {
  const meshes: CountryMesh[] = [];
  const borderPoints: THREE.Vector3[] = [];

  for (const feature of features) {
    const vertices: number[] = [];
    const indices: number[] = [];
    let offset = 0;

    const polygons =
      feature.geometry.type === "MultiPolygon"
        ? feature.geometry.coordinates
        : [feature.geometry.coordinates];

    for (const polygon of polygons) {
      const [outer, ...holes] = polygon;
      if (!outer) continue;

      const contour = outer.map(([lng, lat]) => new THREE.Vector2(lng, lat));
      const holeContours = holes.map((ring) =>
        ring.map(([lng, lat]) => new THREE.Vector2(lng, lat)),
      );
      const triangles = THREE.ShapeUtils.triangulateShape(contour, holeContours) as [
        number,
        number,
        number,
      ][];

      for (const point of [contour, ...holeContours].flat()) {
        const v = latLngToVector3(point.y, point.x);
        vertices.push(v.x, v.y, v.z);
      }
      for (const [a, b, c] of triangles) indices.push(offset + a, offset + b, offset + c);
      offset += contour.length + holeContours.reduce((sum, h) => sum + h.length, 0);

      for (let i = 0; i < outer.length - 1; i++) {
        const [lng1, lat1] = outer[i] as [number, number];
        const [lng2, lat2] = outer[i + 1] as [number, number];
        borderPoints.push(
          latLngToVector3(lat1, lng1, GLOBE_RADIUS + 0.01),
          latLngToVector3(lat2, lng2, GLOBE_RADIUS + 0.01),
        );
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeBoundingSphere();
    meshes.push({ id: feature.id, name: feature.name, geometry });
  }

  return { meshes, borders: new THREE.BufferGeometry().setFromPoints(borderPoints) };
}
