declare module '*/parsers/blp/jpg.js' {
  export class JpegImage {
    width: number;
    height: number;
    constructor();
    getData(imageData: ImageData): void;
  }
}

// Fix for ArrayBufferLike type issues
declare global {
  type ArrayBufferLike = ArrayBuffer | SharedArrayBuffer;
}