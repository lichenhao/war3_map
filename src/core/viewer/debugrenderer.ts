import { vec3, mat4 } from 'gl-matrix';
import type ModelViewer from './viewer.js';
import Shader from './gl/shader.js';

/**
 * 调试渲染器 - 用于渲染碰撞盒等调试信息
 */
export default class DebugRenderer {
  viewer: ModelViewer;
  shader: Shader;
  lineVertexBuffer: WebGLBuffer | null = null;
  lineElementBuffer: WebGLBuffer | null = null;
  lineCount: number = 0;

  constructor(viewer: ModelViewer) {
    this.viewer = viewer;
    
    // 创建调试渲染着色器
    const vertexShaderSource = `
      attribute vec3 a_position;
      uniform mat4 u_mvp;
      
      void main() {
        gl_Position = u_mvp * vec4(a_position, 1.0);
        gl_PointSize = 2.0;
      }
    `;
    
    const fragmentShaderSource = `
      precision mediump float;
      uniform vec4 u_color;
      
      void main() {
        gl_FragColor = u_color;
      }
    `;
    
    this.shader = viewer.webgl.createShader(vertexShaderSource, fragmentShaderSource);
    
    // 创建线框缓冲区
    this.createLineBuffers();
  }

  /**
   * 创建线框渲染缓冲区
   */
  private createLineBuffers(): void {
    const gl = this.viewer.gl;
    
    // 创建顶点缓冲区
    this.lineVertexBuffer = gl.createBuffer();
    
    // 创建索引缓冲区 (12条线构成一个立方体的边框)
    const indices = new Uint16Array([
      // 前面
      0, 1, 1, 2, 2, 3, 3, 0,
      // 后面
      4, 5, 5, 6, 6, 7, 7, 4,
      // 连接前后
      0, 4, 1, 5, 2, 6, 3, 7
    ]);
    
    this.lineElementBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.lineElementBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    this.lineCount = indices.length;
  }

  /**
   * 渲染AABB碰撞盒
   */
  renderAABB(center: vec3, size: vec3, color: vec3 = vec3.fromValues(1, 1, 1), mvpMatrix: mat4): void {
    const gl = this.viewer.gl;
    const webgl = this.viewer.webgl;
    
    // 计算AABB的8个顶点
    const halfSize = vec3.scale(vec3.create(), size, 0.5);
    const vertices = new Float32Array([
      // 前面四个顶点
      center[0] - halfSize[0], center[1] - halfSize[1], center[2] + halfSize[2], // 0
      center[0] + halfSize[0], center[1] - halfSize[1], center[2] + halfSize[2], // 1
      center[0] + halfSize[0], center[1] + halfSize[1], center[2] + halfSize[2], // 2
      center[0] - halfSize[0], center[1] + halfSize[1], center[2] + halfSize[2], // 3
      // 后面四个顶点
      center[0] - halfSize[0], center[1] - halfSize[1], center[2] - halfSize[2], // 4
      center[0] + halfSize[0], center[1] - halfSize[1], center[2] - halfSize[2], // 5
      center[0] + halfSize[0], center[1] + halfSize[1], center[2] - halfSize[2], // 6
      center[0] - halfSize[0], center[1] + halfSize[1], center[2] - halfSize[2], // 7
    ]);
    
    // 绑定着色器
    webgl.useShader(this.shader);
    
    // 设置MVP矩阵
    const uniforms = this.shader.uniforms;
    gl.uniformMatrix4fv(uniforms['u_mvp'], false, mvpMatrix);
    
    // 设置颜色 (白色默认)
    const colorVec4 = vec3.clone(color);
    gl.uniform4f(uniforms['u_color'], colorVec4[0], colorVec4[1], colorVec4[2], 1.0);
    
    // 绑定顶点缓冲区
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineVertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    
    // 设置顶点属性
    const attribs = this.shader.attribs;
    gl.vertexAttribPointer(attribs['a_position'], 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(attribs['a_position']);
    
    // 绑定索引缓冲区
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.lineElementBuffer);
    
    // 渲染线框
    gl.drawElements(gl.LINES, this.lineCount, gl.UNSIGNED_SHORT, 0);
  }

  /**
   * 渲染球体碰撞盒
   */
  renderSphere(center: vec3, radius: number, color: vec3 = vec3.fromValues(1, 1, 1), mvpMatrix: mat4, segments: number = 16): void {
    const gl = this.viewer.gl;
    const webgl = this.viewer.webgl;
    
    // 生成球体线框顶点
    const vertices: number[] = [];
    
    // 经线 (纵向圆环)
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      for (let j = 0; j <= segments; j++) {
        const vAngle = (j / segments) * Math.PI;
        const x = center[0] + radius * Math.sin(vAngle) * Math.cos(angle);
        const y = center[1] + radius * Math.sin(vAngle) * Math.sin(angle);
        const z = center[2] + radius * Math.cos(vAngle);
        vertices.push(x, y, z);
      }
    }
    
    // 纬线 (横向圆环)
    for (let i = 0; i < segments; i++) {
      const vAngle = (i / segments) * Math.PI;
      for (let j = 0; j <= segments; j++) {
        const angle = (j / segments) * Math.PI * 2;
        const x = center[0] + radius * Math.sin(vAngle) * Math.cos(angle);
        const y = center[1] + radius * Math.sin(vAngle) * Math.sin(angle);
        const z = center[2] + radius * Math.cos(vAngle);
        vertices.push(x, y, z);
      }
    }
    
    const vertexArray = new Float32Array(vertices);
    
    // 绑定着色器
    webgl.useShader(this.shader);
    
    // 设置MVP矩阵
    const uniforms = this.shader.uniforms;
    gl.uniformMatrix4fv(uniforms['u_mvp'], false, mvpMatrix);
    
    // 设置颜色
    gl.uniform4f(uniforms['u_color'], color[0], color[1], color[2], 1.0);
    
    // 绑定顶点缓冲区
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineVertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertexArray, gl.STATIC_DRAW);
    
    // 设置顶点属性
    const attribs = this.shader.attribs;
    gl.vertexAttribPointer(attribs['a_position'], 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(attribs['a_position']);
    
    // 渲染线框
    const vertexCount = vertexArray.length / 3;
    gl.drawArrays(gl.LINE_STRIP, 0, vertexCount);
  }

  /**
   * 清理资源
   */
  destroy(): void {
    const gl = this.viewer.gl;
    
    if (this.lineVertexBuffer) {
      gl.deleteBuffer(this.lineVertexBuffer);
      this.lineVertexBuffer = null;
    }
    
    if (this.lineElementBuffer) {
      gl.deleteBuffer(this.lineElementBuffer);
      this.lineElementBuffer = null;
    }
  }
}