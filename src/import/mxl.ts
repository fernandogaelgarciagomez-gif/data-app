// MusicXML comprimido (.mxl): un ZIP con el MusicXML dentro. Se lee sin librerías, con DecompressionStream.
import { UserError } from '../errors';

const textDecoder = new TextDecoder();

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const source = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(data);
      controller.close();
    },
  });
  const stream = source.pipeThrough(new DecompressionStream('deflate-raw') as unknown as TransformStream<Uint8Array, Uint8Array>);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

type Entry = { name: string; method: number; compressedSize: number; offset: number };

/** Lee el directorio central del ZIP. */
function zipEntries(bytes: Uint8Array): Entry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // El final del directorio central (firma 0x06054b50) está en los últimos bytes
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65_557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new UserError('El archivo .mxl está dañado.');
  const count = view.getUint16(end + 10, true);
  let position = view.getUint32(end + 16, true);
  const entries: Entry[] = [];
  for (let i = 0; i < count; i++) {
    if (view.getUint32(position, true) !== 0x02014b50) throw new UserError('El archivo .mxl está dañado.');
    const method = view.getUint16(position + 10, true);
    const compressedSize = view.getUint32(position + 20, true);
    const nameLength = view.getUint16(position + 28, true);
    const extraLength = view.getUint16(position + 30, true);
    const commentLength = view.getUint16(position + 32, true);
    const offset = view.getUint32(position + 42, true);
    const name = textDecoder.decode(bytes.subarray(position + 46, position + 46 + nameLength));
    entries.push({ name, method, compressedSize, offset });
    position += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function readEntry(bytes: Uint8Array, entry: Entry): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const nameLength = view.getUint16(entry.offset + 26, true);
  const extraLength = view.getUint16(entry.offset + 28, true);
  const start = entry.offset + 30 + nameLength + extraLength;
  const data = bytes.subarray(start, start + entry.compressedSize);
  if (entry.method === 0) return textDecoder.decode(data);
  if (entry.method === 8) return textDecoder.decode(await inflateRaw(data));
  throw new UserError('El archivo .mxl usa una compresión que la app no conoce.');
}

/** Saca el MusicXML de un .mxl: el que indica META-INF/container.xml, o el primero que encuentre. */
export async function unzipMxl(data: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(data);
  const entries = zipEntries(bytes);
  const container = entries.find((entry) => entry.name === 'META-INF/container.xml');
  let target: Entry | undefined;
  if (container) {
    const rootfile = /full-path="([^"]+)"/.exec(await readEntry(bytes, container))?.[1];
    target = entries.find((entry) => entry.name === rootfile);
  }
  target ??= entries.find((entry) => !entry.name.startsWith('META-INF/') && /\.(musicxml|xml)$/i.test(entry.name));
  if (!target) throw new UserError('El archivo .mxl no trae una partitura MusicXML.');
  return readEntry(bytes, target);
}
