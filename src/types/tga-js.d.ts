declare module 'tga-js' {
  export default class TgaLoader {
    header: {
      width: number;
      height: number;
      // Add other header properties as needed
    };
    load(buffer: Uint8Array): void;
    getImageData(imageData: ImageData): void;
  }
}