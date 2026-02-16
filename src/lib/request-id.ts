// Use Web Crypto API for Edge runtime compatibility
export function generateRequestId(): string {
  // Use Web Crypto API which works in both Node.js and Edge runtime
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    // Browser/Edge runtime - use Web Crypto API
    const array = new Uint8Array(16)
    crypto.getRandomValues(array)
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
  } else {
    // Node.js runtime fallback
    const crypto = require('crypto')
    return crypto.randomBytes(16).toString('hex')
  }
}
