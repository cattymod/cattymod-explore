export const DEFAULT_WIDTH = 640;
export const DEFAULT_HEIGHT = 480;
export function validateProjectSize(width: number, height: number): void {
  if (![width, height].every(value => Number.isInteger(value) && value >= 1 && value <= 8192)) {
    throw new Error("Width and height must be whole numbers from 1 to 8192.");
  }
}
export function getProjectSize(project: { width?: number; height?: number }): string {
  return `${project.width ?? DEFAULT_WIDTH}x${project.height ?? DEFAULT_HEIGHT}`;
}
