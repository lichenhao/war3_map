export class JpegImage {
  width: number;
  height: number;
  constructor();
  parse(data: Uint8Array): void;
  getData(imageData: ImageData): void;
}