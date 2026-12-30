// Packed binary files. Unpacked by the browser itself; the plain file is the fallback for a browser that cannot.
export async function bin(url) {
  if (typeof DecompressionStream === 'undefined') return (await fetch(url)).arrayBuffer();
  const r = await fetch(url + 'z'); if (!r.ok) return (await fetch(url)).arrayBuffer(); const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2);
  return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b;          // some hosts unpack on the way
}
