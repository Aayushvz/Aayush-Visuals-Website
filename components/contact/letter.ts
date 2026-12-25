export const CONTACT_EMAIL = "aayushvisuals@gmail.com";

export type Letter = { name: string; email: string; about: string; message: string };

/* the postcard, written out as a mail */
export function letter({ name, email, message }: Letter) {
  return `Dear Aayush,\n\n${message.trim()}\n\n${name.trim()}\n${email.trim()}`;
}

export function mailto(l: Letter) {
  const subject = l.about.trim() || `Hello from ${l.name.trim()}`;
  /* mail apps want CRLF between lines */
  const body = letter(l).replace(/\r?\n/g, "\r\n");
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
