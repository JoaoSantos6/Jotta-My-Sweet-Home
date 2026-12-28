/**
 * Folha e arco de uma porta, numa parede desenhada na horizontal de x = 0 a `width`.
 * `dir` diz para que lado do eixo y ela abre; `hingeEnd` põe a dobradiça no fim do vão.
 */
export function doorPath(width: number, dir: 1 | -1, hingeEnd: boolean): string {
  const [hinge, free] = hingeEnd ? [width, 0] : [0, width]
  const sweep = (dir > 0) === hingeEnd ? 1 : 0
  return `M${hinge} 0V${width * dir}A${width} ${width} 0 0 ${sweep} ${free} 0`
}
