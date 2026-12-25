/* The first two screens: the valley at sunrise, with the name in the sky.
   All of it is in the picture behind; what is here is what it says. */
export default function Opening({ sectionRef }: { sectionRef?: (el: HTMLElement | null) => void }) {
  return (
    <section className="opening" ref={sectionRef}>
      <h1>About Aayush Raj</h1>
    </section>
  );
}
