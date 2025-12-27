import AttachmentPoint from '../../../parsers/m3/attachmentpoint.js';

/**
 * An M3 attachment.
 */
export default class M3Attachment {
  name: string;
  bone: number;

  constructor(attachment: AttachmentPoint) {
    this.name = attachment.name.get() as string;
    this.bone = attachment.bone;
  }
}
