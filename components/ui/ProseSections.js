/** Headed sections of plain paragraphs (About, Privacy, Terms, Submit). */
export default function ProseSections({ sections }) {
  return (
    <div className="max-w-2xl space-y-10">
      {sections.map((section) => (
        <section key={section.heading} id={section.id} className="scroll-mt-24">
          <h2 className="text-2xl font-semibold">{section.heading}</h2>
          {section.body.map((paragraph, index) => (
            <p key={index} className="mt-3 text-lg leading-relaxed text-ink-muted">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}
