import '../../styles/laboratory.css';

// For interactive Preact labs and Astro pages that already provide their own Layout.
// Only the heading uses the lab typography. Keep the experiment's controls isolated.
export default function LabHeading({ title, links = [], family = [], familyNote, note }) {
  return (
    <div class="laboratory lab-heading-block">
      <header class="lab-title">
        <h1 class="brief-name">{title}</h1>
        {links.length > 0 && <nav class="lab-references" aria-label="Laboratory resources">
          {links.map(({ href, label }) => <a key={href + label} href={href}>{label}</a>)}
        </nav>}
      </header>
      {note && <p class="lab-specimen">{note}</p>}
      {family.length > 0 && <nav class="lab-sections-nav" aria-label="Related laboratories">
        {family.map(item => item.current
          ? <span key={item.label} aria-current="page">{item.label}</span>
          : <a key={item.label} href={item.href}>{item.label}</a>)}
        {familyNote && <small>{familyNote}</small>}
      </nav>}
    </div>
  );
}
