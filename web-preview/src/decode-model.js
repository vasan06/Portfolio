// Lossless local decode. Chromium, Firefox and Safari support gzip streams.
export async function decodeModel(encoded) {
 if (typeof DecompressionStream !== 'function') throw new Error('This browser does not support gzip decompression.');
 const packed=Uint8Array.from(atob(encoded), c=>c.charCodeAt(0));
 const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(stream).arrayBuffer();
}
